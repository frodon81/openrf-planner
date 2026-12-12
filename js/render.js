/* OpenRF Planner — canvas renderer for the plan editor. */

import { colorAt, rgbCss, STEP_COLORS } from './palette.js';
import { predictionOf } from './metrics.js';
import { wallMaterial, zoneType, ENVIRONMENTS, pathLossDb } from './propagation.js';
import { channelFrequency } from './channels.js';
import { bboxPoints } from './geometry.js';

const WIFI_GLYPH = 'M12 18.5a1.6 1.6 0 1 1 0 3.2 1.6 1.6 0 0 1 0-3.2';

const THEMES = {
  dark: {
    canvas: '#070d19',
    planFrame: 'rgba(148,163,184,0.28)',
    grid: 'rgba(148,163,184,0.07)',
    gridMajor: 'rgba(148,163,184,0.13)',
    wallOutline: '#020617',
    wall: '#e2e8f0',
    zoneStroke: 'rgba(226,232,240,0.38)',
    label: '#e8eefc',
    labelMuted: '#93a4bf',
    labelBg: 'rgba(4,10,22,0.82)',
    zoneLabel: 'rgba(226,232,240,0.85)',
    ref: '#f8fafc',
    accent: '#38bdf8',
    scale: '#cbd5e1',
  },
  light: {
    canvas: '#eef2f8',
    planFrame: 'rgba(15,23,42,0.25)',
    grid: 'rgba(15,23,42,0.055)',
    gridMajor: 'rgba(15,23,42,0.10)',
    wallOutline: '#ffffff',
    wall: '#334155',
    zoneStroke: 'rgba(15,23,42,0.32)',
    label: '#0f172a',
    labelMuted: '#475569',
    labelBg: 'rgba(255,255,255,0.9)',
    zoneLabel: 'rgba(15,23,42,0.75)',
    ref: '#0f172a',
    accent: '#0284c7',
    scale: '#334155',
  },
};

export class Renderer {
  constructor(canvas, { store, heatmap, editor }) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.store = store;
    this.heatmap = heatmap;
    this.editor = editor;
    this.palette = 'aurora';
    this.theme = 'dark';
    this._heatCache = new WeakMap();
  }

  get themeTokens() {
    return THEMES[this.theme] ?? THEMES.dark;
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const { clientWidth, clientHeight } = this.canvas;
    this.canvas.width = Math.max(1, Math.round(clientWidth * dpr));
    this.canvas.height = Math.max(1, Math.round(clientHeight * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = clientWidth;
    this.height = clientHeight;
  }

  draw() {
    const ctx = this.ctx;
    const { store, editor } = this;
    if (!this.width || !this.height) this.resize();
    const t = this.themeTokens;
    this.palette = store.settings.palette ?? 'aurora';
    this.theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
    const view = editor.view;
    const floor = store.floor;

    ctx.save();
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = t.canvas;
    ctx.fillRect(0, 0, this.width, this.height);

    const w2s = (p) => ({ x: view.ox + p.x * view.scale, y: view.oy + p.y * view.scale });
    const rect = {
      x: view.ox,
      y: view.oy,
      w: floor.bounds.w * view.scale,
      h: floor.bounds.h * view.scale,
    };

    // Plan sheet
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.45)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = this.theme === 'dark' ? '#0b1526' : '#ffffff';
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = t.planFrame;
    ctx.lineWidth = 1;
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.stroke();

    // Floor plan image
    if (floor.plan?.image) {
      ctx.save();
      roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
      ctx.clip();
      ctx.globalAlpha = floor.plan.opacity ?? 0.55;
      const img = this.getPlanImage(floor);
      if (img?.complete && img.naturalWidth) {
        ctx.drawImage(img, view.ox + floor.plan.x * view.scale, view.oy + floor.plan.y * view.scale,
          floor.plan.w * view.scale, floor.plan.h * view.scale);
      }
      ctx.restore();
    }

    // Grid
    if (store.settings.showGrid) this.drawGrid(ctx, view, t, rect);

    // Heat map
    if (store.settings.showHeatmap) this.drawHeatmap(ctx, view, rect, floor);

    // Zones
    if (store.settings.showZones) this.drawZones(ctx, w2s, view);
    // Walls
    if (store.settings.showWalls) this.drawWalls(ctx, w2s, view);

    // Coverage rings
    if (store.settings.showRings) this.drawRings(ctx, w2s, view);

    // Reference points
    if (store.settings.showRefPoints) this.drawRefPoints(ctx, w2s, t);

    // Survey samples
    if (store.settings.showSurvey) this.drawSurvey(ctx, w2s, t);

    // Access points
    this.drawAps(ctx, w2s, t);

    // Draw interactions on top
    this.drawSelection(ctx, w2s, view, t);
    this.drawEphemeral(ctx, w2s, view, t);

    ctx.restore();

    this.drawScaleBar(ctx, view, t);
    this.drawFloorBadge(ctx, t, floor);
  }

  getPlanImage(floor) {
    if (!this._imageCache) this._imageCache = new Map();
    const key = floor.id + (floor.plan.image.length ?? 0) + floor.plan.image.slice(-24);
    if (!this._imageCache.has(key)) {
      const img = new Image();
      img.src = floor.plan.image;
      this._imageCache.set(key, img);
      if (this._imageCache.size > 8) this._imageCache.delete(this._imageCache.keys().next().value);
    }
    return this._imageCache.get(key);
  }

  drawGrid(ctx, view, t, rect) {
    const step = view.scale > 42 ? 1 : view.scale > 16 ? 2 : 5;
    ctx.save();
    ctx.beginPath();
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.clip();
    ctx.strokeStyle = t.grid;
    ctx.lineWidth = 1;
    const maxX = rect.x + rect.w;
    const maxY = rect.y + rect.h;
    for (let x = 0; x <= this.store.floor.bounds.w; x += step) {
      const sx = Math.round(view.ox + x * view.scale) + 0.5;
      ctx.strokeStyle = x % (step * 5) === 0 ? t.gridMajor : t.grid;
      ctx.beginPath();
      ctx.moveTo(sx, rect.y);
      ctx.lineTo(sx, maxY);
      ctx.stroke();
    }
    for (let y = 0; y <= this.store.floor.bounds.h; y += step) {
      const sy = Math.round(view.oy + y * view.scale) + 0.5;
      ctx.strokeStyle = y % (step * 5) === 0 ? t.gridMajor : t.grid;
      ctx.beginPath();
      ctx.moveTo(rect.x, sy);
      ctx.lineTo(maxX, sy);
      ctx.stroke();
    }
    ctx.restore();
  }

  drawHeatmap(ctx, view, rect, floor) {
    const result = this.heatmap?.result;
    if (!result || result.floorId !== floor.id) return;
    const prediction = this.store.settings.prediction;
    const meta = predictionOf(prediction);
    const canvas = this.heatCanvas(result, prediction, this.palette);
    if (!canvas) return;
    ctx.save();
    roundRect(ctx, rect.x, rect.y, rect.w, rect.h, 6);
    ctx.clip();
    ctx.globalAlpha = this.store.settings.opacity ?? 0.78;
    const smooth = !meta.categorical && !meta.discrete;
    ctx.imageSmoothingEnabled = smooth;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(canvas, rect.x, rect.y, rect.w, rect.h);
    ctx.restore();
  }

  heatCanvas(result, prediction, palette) {
    let map = this._heatCache.get(result);
    if (!map) { map = new Map(); this._heatCache.set(result, map); }
    const key = `${prediction}|${palette}`;
    if (map.has(key)) return map.get(key);
    const meta = predictionOf(prediction);
    const { cols, rows } = result;
    const canvas = document.createElement('canvas');
    canvas.width = cols;
    canvas.height = rows;
    const cctx = canvas.getContext('2d');
    const image = cctx.createImageData(cols, rows);
    const data = image.data;
    const layer = result.layers[prediction];

    for (let i = 0; i < cols * rows; i++) {
      const o = i * 4;
      let rgb = null;
      let alpha = 0;
      if (prediction === 'best') {
        const bi = result.layers.best[i];
        if (bi >= 0) {
          const ap = result.aps[bi];
          rgb = hexToRgb(ap?.color ?? '#64748b');
          alpha = 230;
        }
      } else if (layer) {
        const v = layer[i];
        if (Number.isFinite(v) && v > (prediction === 'servers' ? -1 : -119)) {
          if (prediction === 'servers') {
            const step = Math.max(0, Math.min(STEP_COLORS.length - 1, Math.round(v)));
            rgb = STEP_COLORS[step];
          } else {
            const tt = Math.max(0, Math.min(1, (v - meta.min) / (meta.max - meta.min)));
            rgb = colorAt(palette, meta.reverse ? 1 - tt : tt);
          }
          alpha = 235;
        }
      }
      if (rgb) {
        data[o] = rgb[0]; data[o + 1] = rgb[1]; data[o + 2] = rgb[2]; data[o + 3] = alpha;
      }
    }
    cctx.putImageData(image, 0, 0);
    map.set(key, canvas);
    return canvas;
  }

  drawWalls(ctx, w2s, view) {
    const floor = this.store.floor;
    ctx.save();
    ctx.lineCap = 'round';
    const selectedId = this.store.selection?.kind === 'wall' ? this.store.selection.id : null;
    const hoverId = this.editor.hover?.kind === 'wall' ? this.editor.hover.id : null;
    for (const wall of floor.walls) {
      const a = w2s(wall.a);
      const b = w2s(wall.b);
      const mat = wallMaterial(wall.materialId);
      const thickness = Math.max(2, (wall.thickness ?? mat.thickness) * view.scale);
      ctx.strokeStyle = this.themeTokens.wallOutline;
      ctx.lineWidth = thickness + 2.5;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.strokeStyle = wall.id === selectedId ? this.themeTokens.accent : mat.color;
      ctx.globalAlpha = wall.id === selectedId || wall.id === hoverId ? 1 : 0.92;
      ctx.lineWidth = thickness;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.globalAlpha = 1;
      if (wall.id === selectedId) {
        ctx.save();
        ctx.shadowColor = this.themeTokens.accent;
        ctx.shadowBlur = 12;
        ctx.strokeStyle = 'rgba(56,189,248,0.5)';
        ctx.lineWidth = thickness + 6;
        ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
        ctx.restore();
        for (const p of [a, b]) this.handle(ctx, p, this.themeTokens.accent);
      }
    }
    ctx.restore();
  }

  drawZones(ctx, w2s, view) {
    const floor = this.store.floor;
    const selectedId = this.store.selection?.kind === 'zone' ? this.store.selection.id : null;
    for (const zone of floor.zones) {
      if (!zone.points.length) continue;
      const type = zoneType(zone.type);
      ctx.save();
      ctx.beginPath();
      zone.points.forEach((p, i) => {
        const s = w2s(p);
        if (i === 0) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y);
      });
      ctx.closePath();
      const rgb = hexToRgb(type.color);
      ctx.fillStyle = rgbCss(rgb, selectedId === zone.id ? 0.2 : 0.12);
      ctx.fill();
      ctx.setLineDash(selectedId === zone.id ? [] : [6, 5]);
      ctx.strokeStyle = selectedId === zone.id ? this.themeTokens.accent : rgbCss(rgb, 0.6);
      ctx.lineWidth = selectedId === zone.id ? 2 : 1.25;
      ctx.stroke();
      ctx.setLineDash([]);

      const box = bboxPoints(zone.points);
      const labelPos = w2s({ x: box.minX + 0.75, y: box.minY + 0.8 });
      const alignLeft = true;
      const label = zone.name || type.name;
      ctx.font = '600 10.5px Inter, system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = this.themeTokens.labelBg;
      const bx = alignLeft ? labelPos.x - 5 : labelPos.x - tw / 2 - 6;
      roundRect(ctx, bx, labelPos.y - 8, tw + 12, 16, 8);
      ctx.fill();
      ctx.fillStyle = this.themeTokens.zoneLabel;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx + 6, labelPos.y + 0.5);

      if (selectedId === zone.id) {
        for (const p of zone.points) this.handle(ctx, w2s(p), this.themeTokens.accent);
      }
      ctx.restore();
    }
  }

  drawRings(ctx, w2s, view) {
    const { settings } = this.store;
    for (const ap of this.store.floor.aps) {
      if (!ap.enabled) continue;
      const freq = channelFrequency(ap.band, ap.channel);
      const env = ENVIRONMENTS[settings.environment] ?? ENVIRONMENTS.office;
      const n = env.n[ap.band] ?? 3;
      const power = ap.txPower + ap.antennaGain - (settings.cableLossDb ?? 0.5);
      const lossBudget = power - settings.thresholdDbm;
      const d = Math.min(70, 10 ** ((lossBudget - 20 * Math.log10(freq) + 28) / (10 * n)));
      const c = w2s(ap);
      const r = d * view.scale;
      ctx.save();
      ctx.setLineDash([4, 6]);
      ctx.strokeStyle = rgbCss(hexToRgb(ap.color), 0.4);
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(c.x, c.y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  drawAps(ctx, w2s, t) {
    const floor = this.store.floor;
    const selection = this.store.selection;
    for (const ap of floor.aps) {
      if (!ap.enabled) continue;
      const c = w2s(ap);
      const selected = selection?.kind === 'ap' && selection.id === ap.id;
      const hovered = this.editor.hover?.kind === 'ap' && this.editor.hover.id === ap.id;
      ctx.save();
      if (selected || hovered) {
        ctx.shadowColor = ap.color;
        ctx.shadowBlur = selected ? 22 : 12;
        ctx.beginPath();
        ctx.arc(c.x, c.y, 15, 0, Math.PI * 2);
        ctx.fillStyle = rgbCss(hexToRgb(ap.color), 0.22);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      // marker disc
      ctx.beginPath();
      ctx.arc(c.x, c.y, 10.5, 0, Math.PI * 2);
      ctx.fillStyle = ap.color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.theme === 'dark' ? 'rgba(255,255,255,0.92)' : '#ffffff';
      ctx.stroke();

      // wifi glyph
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.strokeStyle = '#0b1220';
      ctx.lineWidth = 1.7;
      ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 4.2, 2.1, 0, Math.PI * 2); ctx.fillStyle = '#0b1220'; ctx.fill();
      ctx.beginPath(); ctx.arc(0, 4.2, 5.2, -2.45, -0.69); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, 4.2, 8.4, -2.35, -0.79); ctx.stroke();
      ctx.restore();

      if (selected) {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 16, 0, Math.PI * 2);
        ctx.strokeStyle = rgbCss(hexToRgb(ap.color), 0.9);
        ctx.lineWidth = 1.5;
        ctx.setLineDash([3, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      if (this.store.settings.showLabels) {
        const line1 = ap.name;
        const line2 = `${ap.band} GHz · ch ${ap.channel}`;
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        const w1 = ctx.measureText(line1).width;
        ctx.font = '500 9.5px Inter, system-ui, sans-serif';
        const w2 = ctx.measureText(line2).width;
        const w = Math.max(w1, w2) + 16;
        const bx = c.x - w / 2;
        const by = c.y + 17;
        ctx.fillStyle = t.labelBg;
        roundRect(ctx, bx, by, w, 28, 8);
        ctx.fill();
        ctx.strokeStyle = rgbCss(hexToRgb(ap.color), 0.5);
        ctx.lineWidth = 1;
        ctx.stroke();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = t.label;
        ctx.font = '600 11px Inter, system-ui, sans-serif';
        ctx.fillText(line1, c.x, by + 10);
        ctx.fillStyle = t.labelMuted;
        ctx.font = '500 9.5px Inter, system-ui, sans-serif';
        ctx.fillText(line2, c.x, by + 21);
      }
      ctx.restore();
    }
  }

  drawRefPoints(ctx, w2s, t) {
    for (const ref of this.store.floor.refPoints) {
      const c = w2s(ref);
      const active = this.editor.hover?.kind === 'ref' && this.editor.hover.id === ref.id;
      ctx.save();
      ctx.translate(c.x, c.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillStyle = active ? t.accent : t.ref;
      ctx.strokeStyle = this.theme === 'dark' ? '#0b1220' : '#ffffff';
      ctx.lineWidth = 2;
      roundRect(ctx, -5, -5, 10, 10, 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
      if (ref.label && this.store.settings.showLabels) {
        ctx.save();
        ctx.font = '500 9.5px Inter, system-ui, sans-serif';
        const tw = ctx.measureText(ref.label).width;
        ctx.fillStyle = t.labelBg;
        roundRect(ctx, c.x + 10, c.y - 8, tw + 10, 16, 6);
        ctx.fill();
        ctx.fillStyle = t.labelMuted;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(ref.label, c.x + 15, c.y + 0.5);
        ctx.restore();
      }
    }
  }

  drawSurvey(ctx, w2s, t) {
    const points = this.store.floor.survey ?? [];
    if (!points.length) return;
    for (const point of points) {
      const c = w2s(point);
      const color = point.rssi >= -50 ? '#34d399'
        : point.rssi >= -60 ? '#a3e635'
          : point.rssi >= -67 ? '#facc15'
            : point.rssi >= -75 ? '#fb923c' : '#f43f5e';
      ctx.save();
      ctx.beginPath();
      ctx.arc(c.x, c.y, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = this.theme === 'dark' ? '#0b1220' : '#ffffff';
      ctx.stroke();
      if (this.store.settings.showLabels) {
        ctx.font = '600 9px ui-monospace, monospace';
        const label = point.label || `${point.rssi} dBm`;
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = t.labelBg;
        roundRect(ctx, c.x + 8, c.y - 7, tw + 8, 14, 5);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, c.x + 12, c.y + 0.5);
      }
      ctx.restore();
    }
  }

  drawSelection(ctx, w2s, view, t) {
    const sel = this.store.selection;
    if (!sel || sel.kind !== 'zone') return;
    // zone body highlight already drawn; nothing extra for now
  }

  drawEphemeral(ctx, w2s, view, t) {
    const eph = this.editor.ephemeral;
    if (!eph) return;
    ctx.save();
    ctx.strokeStyle = t.accent;
    ctx.fillStyle = rgbCss(hexToRgb(t.accent), 0.14);
    ctx.lineWidth = 2;
    if (eph.type === 'wall' && eph.a && eph.b) {
      const a = w2s(eph.a), b = w2s(eph.b);
      ctx.setLineDash([7, 5]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
      const len = Math.hypot(eph.b.x - eph.a.x, eph.b.y - eph.a.y);
      const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
      this.pill(ctx, `${len.toFixed(2)} m`, mid.x, mid.y - 14, t);
    } else if (eph.type === 'zone' && eph.points?.length) {
      const pts = [...eph.points];
      if (eph.cursor) pts.push(eph.cursor);
      ctx.beginPath();
      pts.forEach((p, i) => { const s = w2s(p); if (!i) ctx.moveTo(s.x, s.y); else ctx.lineTo(s.x, s.y); });
      ctx.fill();
      ctx.setLineDash([6, 5]);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const p of eph.points) {
        const s = w2s(p);
        this.handle(ctx, s, t.accent);
      }
      if (eph.points.length >= 2) {
        const last = w2s(eph.points[eph.points.length - 1]);
        const c = w2s(eph.cursor ?? eph.points[eph.points.length - 1]);
        const len = Math.hypot(c.x - last.x, c.y - last.y) / view.scale;
        this.pill(ctx, `${len.toFixed(2)} m`, c.x, c.y - 16, t);
      }
    } else if (eph.type === 'measure' && eph.a && eph.b) {
      const a = w2s(eph.a), b = w2s(eph.b);
      ctx.setLineDash([8, 6]);
      ctx.strokeStyle = '#fbbf24';
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.setLineDash([]);
      for (const p of [a, b]) this.handle(ctx, p, '#fbbf24');
      const dist = Math.hypot(eph.b.x - eph.a.x, eph.b.y - eph.a.y);
      this.pill(ctx, `${dist.toFixed(2)} m`, (a.x + b.x) / 2, (a.y + b.y) / 2 - 16, t, '#fbbf24');
    }
    ctx.restore();
  }

  handle(ctx, p, color) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#0b1220';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
    ctx.restore();
  }

  pill(ctx, text, x, y, t, color) {
    ctx.save();
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    const w = ctx.measureText(text).width + 14;
    ctx.fillStyle = t.labelBg;
    roundRect(ctx, x - w / 2, y - 9, w, 18, 9);
    ctx.fill();
    ctx.fillStyle = color ?? t.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, x, y + 0.5);
    ctx.restore();
  }

  drawScaleBar(ctx, view, t) {
    const candidates = [1, 2, 5, 10, 20, 50, 100];
    let metres = 10;
    for (const c of candidates) {
      if (c * view.scale >= 70 && c * view.scale <= 180) { metres = c; break; }
      if (c * view.scale < 70) metres = c;
    }
    const px = metres * view.scale;
    const x = 22;
    const y = this.height - 24;
    ctx.save();
    ctx.strokeStyle = t.scale;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y - 5); ctx.lineTo(x, y); ctx.lineTo(x + px, y); ctx.lineTo(x + px, y - 5);
    ctx.stroke();
    ctx.fillStyle = t.scale;
    ctx.font = '600 10px Inter, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(`${metres} m`, x + px / 2, y - 7);
    ctx.restore();
  }

  drawFloorBadge(ctx, t, floor) {
    const text = `${floor.name} · ${floor.bounds.w} × ${floor.bounds.h} m`;
    ctx.save();
    ctx.font = '600 10.5px Inter, system-ui, sans-serif';
    const w = ctx.measureText(text).width + 20;
    ctx.fillStyle = t.labelBg;
    roundRect(ctx, 18, 16, w, 24, 12);
    ctx.fill();
    ctx.fillStyle = t.labelMuted;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 28, 28.5);
    ctx.restore();
  }
}

export function roundRect(ctx, x, y, w, h, r) {
  const rr = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rr, y);
  ctx.arcTo(x + w, y, x + w, y + h, rr);
  ctx.arcTo(x + w, y + h, x, y + h, rr);
  ctx.arcTo(x, y + h, x, y, rr);
  ctx.arcTo(x, y, x + w, y, rr);
  ctx.closePath();
}

function hexToRgb(hex) {
  const h = String(hex).replace('#', '');
  const full = h.length === 3 ? h.split('').map((c) => c + c).join('') : h;
  const n = parseInt(full, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
