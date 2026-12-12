/* OpenRF Planner — background coverage calculation orchestrator. */

import { computeFloor } from './engine.js';
import { deepClone } from './util.js';

const floorPayload = (floor) => ({
  id: floor.id,
  bounds: { ...floor.bounds },
  walls: floor.walls.map((w) => ({ a: w.a, b: w.b, materialId: w.materialId })),
  zones: floor.zones.map((z) => ({ id: z.id, type: z.type, points: z.points })),
  aps: floor.aps.map((ap) => ({
    id: ap.id, name: ap.name, ssid: ap.ssid, x: ap.x, y: ap.y, enabled: ap.enabled,
    band: ap.band, channel: ap.channel, width: ap.width, txPower: ap.txPower,
    antennaGain: ap.antennaGain, streams: ap.streams, portMbps: ap.portMbps, color: ap.color,
    standard: ap.standard,
    uplinkMbps: ap.uplinkMbps, antennaPattern: ap.antennaPattern,
    azimuthDeg: ap.azimuthDeg, beamwidthDeg: ap.beamwidthDeg,
  })),
});

export class Heatmap {
  constructor({ onResult, onError, onBusy, onStatus } = {}) {
    this.onResult = onResult;
    this.onError = onError;
    this.onBusy = onBusy;
    this.onStatus = onStatus;
    this.result = null;
    this.pending = 0;
    this.requestId = 0;
    this.mode = 'worker';
    this.timer = null;
    try {
      this.worker = new Worker(new URL('./heatmap.worker.js', import.meta.url), { type: 'module' });
      this.worker.onmessage = (event) => this.handleMessage(event.data);
      this.worker.onerror = (event) => {
        console.warn('Coverage worker failed, falling back to main thread', event.message);
        this.mode = 'sync';
        this.worker = null;
      };
    } catch (error) {
      console.warn('Worker unavailable', error);
      this.mode = 'sync';
      this.worker = null;
    }
  }

  schedule(store, delay = 180) {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.compute(store), delay);
  }

  compute(store) {
    const project = store.project;
    const floorIndex = project.floors.findIndex((f) => f.id === project.activeFloorId);
    if (floorIndex < 0) return;
    const payload = {
      floor: floorPayload(project.floors[floorIndex]),
      floors: project.floors.map((f) => floorPayload(f)),
      floorIndex,
      settings: deepClone(project.settings),
    };
    const id = ++this.requestId;
    this.pending++;
    this.onBusy?.(true);
    if (this.mode === 'sync' || !this.worker) {
      try {
        const result = computeFloor(payload);
        result.elapsedMs = 0;
        this.handleMessage({ type: 'result', id, result });
      } catch (error) {
        this.handleMessage({ type: 'error', id, message: error?.message ?? String(error) });
      }
      return;
    }
    this.worker.postMessage({ type: 'compute', id, payload });
  }

  handleMessage(message) {
    if (!message || message.type === undefined) return;
    if (message.type === 'result') {
      this.pending = Math.max(0, this.pending - 1);
      if (message.id !== this.requestId) return;
      this.result = message.result;
      this.onBusy?.(this.pending > 0);
      this.onResult?.(this.result);
      this.onStatus?.(`Покрытие обновлено за ${Math.round(this.result.elapsedMs ?? 0)} мс`);
    } else if (message.type === 'error') {
      this.pending = Math.max(0, this.pending - 1);
      this.onBusy?.(false);
      console.error('Coverage calculation failed', message.message, message.stack);
      this.onError?.(message.message);
    }
  }

  /** Bilinear sample of the active layer at plan coordinates. */
  sample(x, y, layerKey) {
    const r = this.result;
    if (!r) return null;
    const col = Math.floor(x / r.cell);
    const row = Math.floor(y / r.cell);
    if (col < 0 || row < 0 || col >= r.cols || row >= r.rows) return null;
    const idx = row * r.cols + col;
    const value = r.layers[layerKey]?.[idx];
    const best = r.layers.best?.[idx] ?? -1;
    const ap = best >= 0 ? r.aps[best] : null;
    return {
      value: Number.isFinite(value) ? value : null,
      index: idx,
      ap,
      rssi: Number.isFinite(r.layers.rssi?.[idx]) ? r.layers.rssi[idx] : null,
      snr: Number.isFinite(r.layers.snr?.[idx]) ? r.layers.snr[idx] : null,
      cinr: Number.isFinite(r.layers.cinr?.[idx]) ? r.layers.cinr[idx] : null,
      servers: r.layers.servers?.[idx] ?? 0,
      throughput: r.layers.throughput?.[idx] ?? null,
      latency: Number.isFinite(r.layers.latency?.[idx]) ? r.layers.latency[idx] : null,
    };
  }

  clear() {
    this.result = null;
  }
}
