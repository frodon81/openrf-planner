/* OpenRF Planner — coverage calculation worker. */
import { computeFloor } from './engine.js';

self.onmessage = (event) => {
  const { type, id, payload } = event.data ?? {};
  if (type !== 'compute') return;
  const started = performance.now();
  try {
    const result = computeFloor(payload);
    result.elapsedMs = performance.now() - started;
    const transfers = Object.values(result.layers)
      .filter((a) => a && a.buffer)
      .map((a) => a.buffer);
    self.postMessage({ type: 'result', id, result }, transfers);
  } catch (error) {
    self.postMessage({ type: 'error', id, message: error?.message ?? String(error), stack: error?.stack ?? '' });
  }
};
