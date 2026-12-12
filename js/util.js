/* OpenRF Planner — small shared helpers. */

export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const round = (v, digits = 2) => {
  const p = 10 ** digits;
  return Math.round(v * p) / p;
};

export const dbmToMw = (dbm) => 10 ** (dbm / 10);
export const mwToDbm = (mw) => 10 * Math.log10(Math.max(mw, 1e-12));
export const dbToRatio = (db) => 10 ** (db / 10);

export function uid(prefix = 'id') {
  const bytes = new Uint8Array(8);
  if (globalThis.crypto?.getRandomValues) globalThis.crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return `${prefix}_${Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')}`;
}

export function deepClone(value) {
  if (typeof structuredClone === 'function') return structuredClone(value);
  return JSON.parse(JSON.stringify(value));
}

export function debounce(fn, wait = 200) {
  let t;
  const wrapped = (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), wait);
  };
  wrapped.cancel = () => clearTimeout(t);
  return wrapped;
}

export function escapeHtml(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

export function formatDb(value, digits = 1) {
  if (value === null || value === undefined || Number.isNaN(value)) return '—';
  return `${value > 0 ? '+' : ''}${value.toFixed(digits)}`;
}

export function downloadFile(filename, content, mime = 'application/json') {
  const blob = content instanceof Blob ? content : new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

export function slugify(str) {
  return String(str)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60) || 'project';
}

export function formatMbps(value) {
  const n = Number(value);
  if (!Number.isFinite(n) || n <= 0) return '—';
  if (n >= 1000) {
    const g = n / 1000;
    return `${Number.isInteger(g) ? g : g.toFixed(1)} Гбит/с`;
  }
  return `${Math.round(n)} Мбит/с`;
}

/** Parse a survey CSV: x,y,rssi[,label] with comma or semicolon separators. */
export function parseSurveyCsv(text) {
  const rows = [];
  for (const raw of String(text ?? '').split(/\r?\n/)) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const cells = line.split(/[;,]/).map((c) => c.trim());
    if (cells.length < 3) continue;
    const x = Number(cells[0]);
    const y = Number(cells[1]);
    const rssi = Number(cells[2]);
    if (![x, y, rssi].every(Number.isFinite)) continue;
    if (rssi < -120 || rssi > 0) continue;
    rows.push({
      x: Math.max(0, x),
      y: Math.max(0, y),
      rssi,
      label: cells.slice(3).join(' ').slice(0, 60),
    });
  }
  return rows;
}

export function formatBytes(bytes) {  if (!bytes) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const i = Math.min(units.length - 1, Math.floor(Math.log(bytes) / Math.log(1024)));
  return `${(bytes / 1024 ** i).toFixed(i ? 1 : 0)} ${units[i]}`;
}

export function todayIso() {
  return new Date().toISOString();
}

export function pct(part, total) {
  if (!total) return 0;
  return (part / total) * 100;
}

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
