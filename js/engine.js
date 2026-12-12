/* OpenRF Planner — coverage prediction engine.
   Pure functions, shared by the Web Worker and by the Node test suite. */

import { channelFrequency, channelOverlap } from './channels.js';
import {
  ENVIRONMENTS, wallLossDb, zoneLossDb, pathLossDb, noiseFloorDbm,
  backhaulCapMbps, antennaPatternLossDb, throughputForLink, latencyForLink,
} from './propagation.js';
import { pointInPolygon, segmentsIntersect, segmentBBox, bboxIntersects } from './geometry.js';
import { dbmToMw, mwToDbm } from './util.js';

export const MAX_GRID_CELLS = 240000;

export function gridFor(bounds, resolution) {
  const cell = Math.max(0.1, resolution || 0.5);
  let cols = Math.max(1, Math.ceil(bounds.w / cell));
  let rows = Math.max(1, Math.ceil(bounds.h / cell));
  if (cols * rows > MAX_GRID_CELLS) {
    const factor = Math.sqrt((cols * rows) / MAX_GRID_CELLS);
    const adapted = cell * factor;
    cols = Math.max(1, Math.ceil(bounds.w / adapted));
    rows = Math.max(1, Math.ceil(bounds.h / adapted));
    return { cols, rows, cell: Math.max(bounds.w / cols, bounds.h / rows) };
  }
  return { cols, rows, cell };
}

function prepareFloor(floor, band) {
  const walls = floor.walls.map((w) => ({
    a: w.a,
    b: w.b,
    bbox: segmentBBox(w.a, w.b),
    loss: wallLossDb(w.materialId, band),
  }));
  const zones = floor.zones.map((z) => ({
    id: z.id,
    loss: zoneLossDb(z.type, band),
    points: z.points,
    bbox: z.points.length ? bboxOf(z.points) : null,
  }));
  return { walls, zones };
}

function bboxOf(points) {
  let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
  for (const p of points) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minY = Math.min(minY, p.y); maxY = Math.max(maxY, p.y);
  }
  return { minX, minY, maxX, maxY };
}

function zoneLossAt(zones, x, y, ap) {
  let loss = 0;
  for (const z of zones) {
    if (!z.loss || !z.bbox) continue;
    if (x < z.bbox.minX || x > z.bbox.maxX || y < z.bbox.minY || y > z.bbox.maxY) continue;
    if (ap.zoneIds.has(z.id)) continue;
    if (pointInPolygon({ x, y }, z.points)) loss += z.loss;
  }
  return loss;
}

function wallsLoss(walls, from, to) {
  const bbox = segmentBBox(from, to);
  let loss = 0;
  for (const w of walls) {
    if (!w.loss) continue;
    if (!bboxIntersects(bbox, w.bbox)) continue;
    if (segmentsIntersect(from, to, w.a, w.b)) loss += w.loss;
  }
  return loss;
}

/**
 * Compute every prediction layer for one floor.
 * @returns {{cols:number, rows:number, cell:number, layers:object, aps:Array, stats:object}}
 */
export function computeFloor(input) {
  const {
    floor, floors, settings, floorIndex, apIndexBase = 0,
  } = input;
  const env = ENVIRONMENTS[settings.environment] ?? ENVIRONMENTS.office;
  const resolution = settings.resolution || 0.5;
  const { cols, rows, cell } = gridFor(floor.bounds, resolution);
  const count = cols * rows;

  // Flatten AP list: current floor plus neighbours for inter-floor interference.
  const apList = [];
  floors.forEach((f, fi) => {
    if (Math.abs(fi - floorIndex) > 2) return;
    f.aps.forEach((ap) => {
      if (!ap.enabled) return;
      apList.push({ ap, floor: f, floorDelta: fi - floorIndex, index: apList.length });
    });
  });

  const prepared = floors.map((f, fi) => {
    // Wall losses are band-specific; prepare lazily per AP band below.
    return { floor: f, fi, cache: new Map() };
  });
  const preparedFor = (fi, band) => {
    const p = prepared[fi];
    if (!p.cache.has(band)) p.cache.set(band, prepareFloor(floors[fi], band));
    return p.cache.get(band);
  };

  const aps = apList.map(({ ap, floor: f, floorDelta, index }) => {
    const band = ap.band;
    const local = preparedFor(floors.indexOf(f), band);
    const zoneIds = new Set();
    for (const z of local.zones) {
      if (z.points.length && pointInPolygon({ x: ap.x, y: ap.y }, z.points)) zoneIds.add(z.id);
    }
    return {
      id: ap.id,
      name: ap.name,
      ssid: ap.ssid,
      color: ap.color,
      x: ap.x,
      y: ap.y,
      band,
      channel: ap.channel,
      width: ap.width,
      freqMHz: channelFrequency(band, ap.channel),
      n: env.n[band] ?? env.n['5'],
      power: ap.txPower + ap.antennaGain - (settings.cableLossDb ?? 0.5),
      streams: ap.streams ?? 2,
      portMbps: ap.portMbps ?? 1000,
      capMbps: backhaulCapMbps(ap.portMbps ?? 1000, settings.wanMbps ?? 1000, ap.uplinkMbps ?? 0),
      standard: ap.standard ?? 'Wi-Fi 6',
      directional: ap.antennaPattern === 'directional',
      azimuthDeg: Number(ap.azimuthDeg) || 0,
      beamwidthDeg: Number(ap.beamwidthDeg) || 90,
      floorDelta,
      zoneIds,
      walls: local.walls,
      zones: local.zones,
      floorLoss: Math.abs(floorDelta) * (settings.floorLossDb ?? 15),
      index,
      floorIndex: floors.indexOf(f),
    };
  });

  const calibrationDb = Number(settings.calibrationDb) || 0;

  const rssi = new Float32Array(count);
  const secondary = new Float32Array(count);
  const snr = new Float32Array(count);
  const cinr = new Float32Array(count);
  const interference = new Float32Array(count);
  const servers = new Uint8Array(count);
  const throughput = new Float32Array(count);
  const latency = new Float32Array(count);
  const best = new Int16Array(count);
  rssi.fill(Number.NEGATIVE_INFINITY);
  secondary.fill(Number.NEGATIVE_INFINITY);
  latency.fill(Number.NaN);
  best.fill(-1);

  const maxRange = settings.maxRangeM ?? 90;
  const rowMax = new Float32Array(aps.length);
  const rowAP = new Int16Array(aps.length);

  for (let row = 0; row < rows; row++) {
    const y = (row + 0.5) * cell;
    for (let col = 0; col < cols; col++) {
      const x = (col + 0.5) * cell;
      const idx = row * cols + col;
      let n = 0;

      for (let a = 0; a < aps.length; a++) {
        const ap = aps[a];
        const dx = x - ap.x;
        const dy = y - ap.y;
        const d = Math.hypot(dx, dy);
        if (d > maxRange) continue;

        let loss = pathLossDb(d, ap.freqMHz, ap.n, 0);
        if (ap.directional) {
          const bearing = (Math.atan2(dy, dx) * 180 / Math.PI + 360) % 360;
          loss += antennaPatternLossDb(bearing - ap.azimuthDeg, ap.beamwidthDeg);
        }
        if (ap.floorDelta === 0) {
          loss += wallsLoss(ap.walls, { x: ap.x, y: ap.y }, { x, y });
          loss += zoneLossAt(ap.zones, x, y, ap);
        } else {
          loss += ap.floorLoss;
        }
        const p = ap.power - loss + calibrationDb;
        if (p < -120) continue;
        rowMax[n] = p;
        rowAP[n] = a;
        n++;
      }

      if (!n) continue;

      // partial selection of two strongest (n is small, 1..40)
      let i1 = 0, i2 = -1;
      for (let i = 1; i < n; i++) {
        if (rowMax[i] > rowMax[i1]) { i2 = i1; i1 = i; }
        else if (i2 < 0 || rowMax[i] > rowMax[i2]) i2 = i;
      }
      const p1 = rowMax[i1];
      const ap1 = aps[rowAP[i1]];
      rssi[idx] = p1;
      best[idx] = rowAP[i1];
      secondary[idx] = i2 >= 0 ? rowMax[i2] : -120;

      let serverCount = 0;
      for (let i = 0; i < n; i++) {
        if (rowMax[i] >= settings.serverThresholdDbm) serverCount++;
      }
      servers[idx] = serverCount;

      let intMw = 0;
      let cochannelWeight = 0;
      for (let i = 0; i < n; i++) {
        if (i === i1) continue;
        const other = aps[rowAP[i]];
        const w = channelOverlap(ap1.band, ap1.channel, ap1.width, other.band, other.channel, other.width);
        if (!w) continue;
        cochannelWeight += w;
        intMw += dbmToMw(rowMax[i]) * w;
      }
      const noiseMw = dbmToMw(noiseFloorDbm(ap1.width, settings.noiseFigure));
      const noiseDb = mwToDbm(noiseMw);
      snr[idx] = p1 - noiseDb;
      cinr[idx] = p1 - mwToDbm(noiseMw + intMw);
      interference[idx] = mwToDbm(intMw);
      const airtimeFactor = 1 / (1 + 0.35 * cochannelWeight);
      throughput[idx] = throughputForLink({
        snrDb: snr[idx],
        cinrDb: cinr[idx],
        standard: ap1.standard,
        widthMHz: ap1.width,
        streams: ap1.streams,
        capMbps: ap1.capMbps,
        airtimeFactor,
      });
      const ping = latencyForLink({
        standard: ap1.standard,
        snrDb: snr[idx],
        cinrDb: cinr[idx],
        throughputMbps: throughput[idx],
        wanRttMs: settings.wanRttMs ?? 20,
        airtimeFactor,
      });
      if (ping != null && Number.isFinite(ping)) latency[idx] = ping;
    }
  }

  return {
    floorId: floor.id,
    cols,
    rows,
    cell,
    count,
    bounds: floor.bounds,
    aps: aps.map((a) => ({
      index: a.index,
      id: a.id,
      name: a.name,
      ssid: a.ssid,
      color: a.color,
      band: a.band,
      channel: a.channel,
      width: a.width,
      streams: a.streams,
      standard: a.standard,
      capMbps: a.capMbps,
      floorDelta: a.floorDelta,
      power: a.power,
    })),
    layers: { rssi, secondary, snr, cinr, interference, servers, throughput, latency, best },
    stats: computeStats({
      cols, rows, cell, rssi, best, layers: { snr, cinr, throughput, latency }, aps,
      threshold: settings.thresholdDbm,
      cellCount: count,
    }),
  };
}

export function computeStats({ cols, rows, cell, rssi, best, layers, aps, threshold, cellCount }) {
  let covered = 0, strong = 0, sum = 0, min = Infinity, max = -Infinity;
  const perAp = new Map();
  const snrValues = [];
  const latencyValues = [];
  let sumThroughput = 0;
  let sumLatency = 0;
  let latencyCount = 0;
  for (let i = 0; i < rssi.length; i++) {
    const v = rssi[i];
    if (!Number.isFinite(v) || v < -119) continue;
    sum += v;
    if (v < min) min = v;
    if (v > max) max = v;
    if (v >= threshold) covered++;
    if (v >= -60) strong++;
    const bi = best[i];
    if (bi >= 0) {
      const ap = aps[bi];
      if (ap) {
        if (!perAp.has(ap.index)) perAp.set(ap.index, { count: 0, sum: 0, throughput: 0, latency: 0, latencyCount: 0 });
        const entry = perAp.get(ap.index);
        entry.count++;
        entry.sum += v;
        entry.throughput += Number(layers.throughput[i]) || 0;
        if (Number.isFinite(layers.latency[i])) {
          entry.latency += layers.latency[i];
          entry.latencyCount++;
        }
      }
    }
    if (Number.isFinite(layers.snr[i])) snrValues.push(layers.snr[i]);
    if (Number.isFinite(layers.throughput[i])) sumThroughput += layers.throughput[i];
    if (Number.isFinite(layers.latency[i])) {
      sumLatency += layers.latency[i];
      latencyCount++;
      latencyValues.push(layers.latency[i]);
    }
  }
  snrValues.sort((a, b) => a - b);
  latencyValues.sort((a, b) => a - b);
  const percentile = (p) => (snrValues.length ? snrValues[Math.floor((snrValues.length - 1) * p)] : null);
  const latencyPercentile = (p) => (latencyValues.length ? latencyValues[Math.floor((latencyValues.length - 1) * p)] : null);
  const areaM2 = cellCount * cell * cell;
  return {
    cells: cellCount,
    areaM2,
    coveredCells: covered,
    coveredPct: cellCount ? (covered / cellCount) * 100 : 0,
    strongPct: cellCount ? (strong / cellCount) * 100 : 0,
    avgRssi: covered ? sum / covered : null,
    minRssi: Number.isFinite(min) ? min : null,
    maxRssi: Number.isFinite(max) ? max : null,
    snrMedian: percentile(0.5),
    snrP10: percentile(0.1),
    avgThroughput: covered ? sumThroughput / covered : 0,
    avgLatency: latencyCount ? sumLatency / latencyCount : null,
    latencyP95: latencyPercentile(0.95),
    perAp: Object.fromEntries([...perAp].map(([idx, v]) => [idx, {
      cells: v.count,
      avgRssi: v.sum / v.count,
      avgThroughput: v.throughput / v.count,
      avgLatency: v.latencyCount ? v.latency / v.latencyCount : null,
    }])),
  };
}
