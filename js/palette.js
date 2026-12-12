/* OpenRF Planner — colour ramps used by the heat map and the legend. */

const STOPS = {
  aurora: [
    [0.00, '#1e1b4b'],
    [0.18, '#1d4ed8'],
    [0.38, '#0891b2'],
    [0.58, '#059669'],
    [0.78, '#84cc16'],
    [1.00, '#fde047'],
  ],
  turbo: [
    [0.00, '#30123b'],
    [0.14, '#4145ab'],
    [0.29, '#4675ed'],
    [0.43, '#39a2fc'],
    [0.57, '#1bcfd4'],
    [0.71, '#61fc6c'],
    [0.86, '#d1e834'],
    [1.00, '#f36315'],
  ],
  rf: [
    [0.00, '#dc2626'],
    [0.28, '#f97316'],
    [0.52, '#facc15'],
    [0.74, '#84cc16'],
    [1.00, '#059669'],
  ],
  spectrum: [
    [0.00, '#1e293b'],
    [0.20, '#7c3aed'],
    [0.40, '#db2777'],
    [0.60, '#f97316'],
    [0.80, '#facc15'],
    [1.00, '#f8fafc'],
  ],
  mono: [
    [0.00, '#111827'],
    [0.50, '#64748b'],
    [1.00, '#f8fafc'],
  ],
};

export const PALETTES = {
  aurora: { label: 'Аврора', stops: STOPS.aurora },
  turbo: { label: 'Турбо', stops: STOPS.turbo },
  rf: { label: 'RF-классика', stops: STOPS.rf },
  spectrum: { label: 'Спектр', stops: STOPS.spectrum },
  mono: { label: 'Монохром', stops: STOPS.mono },
};

const cache = new Map();

function parseHex(hex) {
  const h = hex.replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function buildRamp(name) {
  const palette = PALETTES[name] ?? PALETTES.aurora;
  const stops = palette.stops.map(([t, hex]) => ({ t, rgb: parseHex(hex) }));
  const lookup = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const t = i / 255;
    let a = stops[0], b = stops[stops.length - 1];
    for (let s = 0; s < stops.length - 1; s++) {
      if (t >= stops[s].t && t <= stops[s + 1].t) { a = stops[s]; b = stops[s + 1]; break; }
    }
    const span = b.t - a.t || 1;
    const k = (t - a.t) / span;
    lookup[i * 3] = Math.round(a.rgb[0] + (b.rgb[0] - a.rgb[0]) * k);
    lookup[i * 3 + 1] = Math.round(a.rgb[1] + (b.rgb[1] - a.rgb[1]) * k);
    lookup[i * 3 + 2] = Math.round(a.rgb[2] + (b.rgb[2] - a.rgb[2]) * k);
  }
  return lookup;
}

export function rampOf(name) {
  if (!cache.has(name)) cache.set(name, buildRamp(name));
  return cache.get(name);
}

/** t in 0..1 -> [r, g, b]. */
export function colorAt(name, t) {
  const ramp = rampOf(name);
  const idx = Math.max(0, Math.min(255, Math.round(t * 255))) * 3;
  return [ramp[idx], ramp[idx + 1], ramp[idx + 2]];
}

export function rgbCss(rgb, alpha = 1) {
  return `rgba(${rgb[0]},${rgb[1]},${rgb[2]},${alpha})`;
}

export function legendGradient(name, reverse = false) {
  const palette = PALETTES[name] ?? PALETTES.aurora;
  const stops = reverse ? [...palette.stops].reverse().map(([t, hex]) => [1 - t, hex]) : palette.stops;
  const parts = stops.map(([t, hex]) => `${hex} ${(t * 100).toFixed(1)}%`);
  return `linear-gradient(90deg, ${parts.join(', ')})`;
}

/** Discrete colours for the "Number of servers" layer. */
export const STEP_COLORS = [
  [100, 116, 139],
  [56, 189, 248],
  [52, 211, 153],
  [250, 204, 21],
  [251, 146, 60],
  [244, 63, 94],
  [192, 132, 252],
];
