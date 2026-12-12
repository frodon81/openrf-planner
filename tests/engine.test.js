import test from 'node:test';
import assert from 'node:assert/strict';
import { computeFloor, gridFor } from '../js/engine.js';

const settings = {
  environment: 'office',
  resolution: 1,
  maxRangeM: 90,
  thresholdDbm: -67,
  serverThresholdDbm: -75,
  noiseFigure: 7,
  floorLossDb: 15,
  cableLossDb: 0.5,
};

function makeFloor(overrides = {}) {
  return {
    id: 'floor-1',
    bounds: { w: 20, h: 20 },
    walls: [],
    zones: [],
    aps: [{
      id: 'ap-1', name: 'AP-1', ssid: 'test', x: 10, y: 10, enabled: true,
      band: '5', channel: 36, width: 80, txPower: 20, antennaGain: 5,
      streams: 2, portMbps: 1000, color: '#22d3ee',
    }],
    ...overrides,
  };
}

const run = (floor, overrides = {}) => computeFloor({
  floor,
  floors: [floor],
  floorIndex: 0,
  settings: { ...settings, ...overrides },
});

test('grid adapts resolution to a cell budget', () => {
  const g = gridFor({ w: 42, h: 28 }, 0.5);
  assert.equal(g.cols, 84);
  assert.equal(g.rows, 56);
  const big = gridFor({ w: 3000, h: 3000 }, 0.25);
  assert.ok(big.cols * big.rows <= 250000);
});

test('single AP produces a sane coverage grid', () => {
  const r = run(makeFloor());
  assert.equal(r.floorId, 'floor-1');
  assert.equal(r.layers.rssi.length, 400);
  const centre = r.layers.rssi[(10 * r.cols + 10)];
  assert.ok(centre > -45 && centre < -15, `centre rssi ${centre}`);
  const corner = r.layers.rssi[0];
  assert.ok(corner < centre);
  assert.equal(r.layers.best[200], 0);
  assert.ok(r.stats.coveredPct > 40 && r.stats.coveredPct <= 100);
  assert.ok(r.stats.avgThroughput > 0);
  assert.ok(r.layers.snr[210] > 40);
});

test('two APs create a correct best-server split', () => {
  const floor = makeFloor({
    aps: [
      { id: 'a', name: 'A', ssid: 'x', x: 3, y: 10, enabled: true, band: '5', channel: 36, width: 80, txPower: 20, antennaGain: 5, streams: 2, portMbps: 1000, color: '#f00' },
      { id: 'b', name: 'B', ssid: 'x', x: 17, y: 10, enabled: true, band: '5', channel: 36, width: 80, txPower: 20, antennaGain: 5, streams: 2, portMbps: 1000, color: '#0f0' },
    ],
  });
  const r = run(floor);
  const left = r.layers.best[10 * r.cols + 1];
  const right = r.layers.best[10 * r.cols + 18];
  assert.equal(r.aps[left].name, 'A');
  assert.equal(r.aps[right].name, 'B');
  // Co-channel interference must reduce C/(I+N)
  const middle = 10 * r.cols + 10;
  assert.ok(r.layers.cinr[middle] < r.layers.snr[middle]);
  assert.ok(r.layers.interference[middle] > -90);
});

test('a concrete wall attenuates the signal', () => {
  const open = run(makeFloor());
  const walled = run(makeFloor({
    walls: [{ a: { x: 7.5, y: 0 }, b: { x: 7.5, y: 20 }, materialId: 'concrete150' }],
  }));
  const idx = 10 * open.cols + 4;
  const delta = open.layers.rssi[idx] - walled.layers.rssi[idx];
  assert.ok(delta > 7 && delta < 25, `wall attenuation was ${delta} dB`);
});

test('RF zones add attenuation at the receiver', () => {
  const open = run(makeFloor());
  const zoned = run(makeFloor({
    zones: [{
      id: 'z1', type: 'server', points: [
        { x: 12, y: 8 }, { x: 18, y: 8 }, { x: 18, y: 12 }, { x: 12, y: 12 },
      ],
    }],
  }));
  const idx = 10 * open.cols + 15;
  assert.ok(open.layers.rssi[idx] > zoned.layers.rssi[idx]);
});

test('floor loss reduces inter-floor signal', () => {
  const ground = makeFloor();
  const upper = makeFloor({
    id: 'floor-2',
    aps: [{
      id: 'ap-2', name: 'AP-2', ssid: 'test', x: 10, y: 10, enabled: true,
      band: '5', channel: 36, width: 80, txPower: 20, antennaGain: 5, streams: 2, portMbps: 1000, color: '#f00',
    }],
  });
  const r = computeFloor({
    floor: ground, floors: [ground, upper], floorIndex: 0, settings,
  });
  const idx = 10 * r.cols + 10;
  assert.ok(Number.isFinite(r.layers.rssi[idx]));
  // own floor AP dominates; the upper-floor AP only adds interference
  assert.equal(r.aps[r.layers.best[idx]].name, 'AP-1');
  assert.ok(r.layers.interference[idx] > -90);
});

test('disabled APs are excluded', () => {
  const floor = makeFloor();
  floor.aps[0].enabled = false;
  const r = run(floor);
  assert.equal(r.layers.best[200], -1);
  assert.equal(r.stats.coveredPct, 0);
});

test('six GHz channel allocation stays inside the band', () => {
  const floor = makeFloor();
  floor.aps[0].band = '6';
  floor.aps[0].channel = 37;
  floor.aps[0].width = 160;
  const r = run(floor);
  assert.ok(Number.isFinite(r.layers.rssi[200]));
  assert.ok(r.layers.rssi[200] > -60);
});

test('throughput is capped by project WAN speed', () => {
  const r = run(makeFloor(), { wanMbps: 100 });
  assert.equal(r.aps[0].capMbps, 100);
  const values = [...r.layers.throughput].filter((v) => Number.isFinite(v));
  assert.ok(values.length > 0);
  assert.ok(Math.max(...values) <= 100.001);
});

test('per-AP backhaul can lower the WAN cap', () => {
  const floor = makeFloor();
  floor.aps[0].uplinkMbps = 300;
  const r = run(floor, { wanMbps: 1000 });
  assert.equal(r.aps[0].capMbps, 300);
  assert.ok(Math.max(...r.layers.throughput) <= 300.001);
});

test('latency layer follows WAN RTT and signal quality', () => {
  const fast = run(makeFloor(), { wanRttMs: 5 });
  const slow = run(makeFloor(), { wanRttMs: 95 });
  const idx = 10 * fast.cols + 10;
  assert.ok(Number.isFinite(fast.layers.latency[idx]));
  assert.ok(fast.layers.latency[idx] > 5);
  assert.ok(slow.layers.latency[idx] - fast.layers.latency[idx] > 80);
  assert.ok(fast.stats.avgLatency > 0);
  assert.ok(fast.stats.latencyP95 >= fast.stats.avgLatency);
  assert.ok(fast.stats.perAp[fast.aps[0].index].avgLatency > 0);
});

test('directional AP reduces signal behind the antenna', () => {
  const omni = run(makeFloor());
  const directional = makeFloor();
  directional.aps[0].antennaPattern = 'directional';
  directional.aps[0].azimuthDeg = 0;
  directional.aps[0].beamwidthDeg = 90;
  const sector = run(directional);
  const east = 10 * omni.cols + 18;
  const west = 10 * omni.cols + 2;
  assert.ok(Math.abs((omni.layers.rssi[east] - sector.layers.rssi[east])) < 2);
  assert.ok(omni.layers.rssi[west] - sector.layers.rssi[west] > 10);
});
