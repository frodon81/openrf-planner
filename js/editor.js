/* OpenRF Planner — plan editor: view transform, tools, hit testing, dragging. */

import { clamp, uid } from './util.js';
import { distancePointToSegment, pointInPolygon, snap as snapValue } from './geometry.js';
import { wallMaterial } from './propagation.js';
import { Renderer } from './render.js';

const SNAP_M = 0.25;

export class Editor {
  constructor(canvas, { store, heatmap, onProbe, onStatus, onSelect, onView }) {
    this.canvas = canvas;
    this.store = store;
    this.heatmap = heatmap;
    this.onProbe = onProbe;
    this.onStatus = onStatus;
    this.onSelect = onSelect;
    this.onView = onView;
    this.renderer = new Renderer(canvas, { store, heatmap, editor: this });
    this.view = { scale: 24, ox: 60, oy: 60 };
    this.pointer = { x: 0, y: 0, inside: false };
    this.hover = null;
    this.ephemeral = null;
    this.drag = null;
    this.pan = null;
    this.spaceDown = false;
    this.measure = null;
    this._raf = 0;
    this._dirty = true;

    this._onPointerDown = (e) => this.pointerDown(e);
    this._onPointerMove = (e) => this.pointerMove(e);
    this._onPointerUp = (e) => this.pointerUp(e);
    this._onWheel = (e) => this.wheel(e);
    this._onDblClick = (e) => this.doubleClick(e);
    this._onContextMenu = (e) => e.preventDefault();
    this._onKeyDown = (e) => this.keyDown(e);
    this._onKeyUp = (e) => this.keyUp(e);

    canvas.addEventListener('pointerdown', this._onPointerDown);
    canvas.addEventListener('pointermove', this._onPointerMove);
    canvas.addEventListener('pointerup', this._onPointerUp);
    canvas.addEventListener('pointercancel', this._onPointerUp);
    canvas.addEventListener('wheel', this._onWheel, { passive: false });
    canvas.addEventListener('dblclick', this._onDblClick);
    canvas.addEventListener('contextmenu', this._onContextMenu);
    canvas.addEventListener('pointerleave', () => { this.pointer.inside = false; this.setProbe(null); });
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
    this._resizeObserver = new ResizeObserver(() => { this.renderer.resize(); this.requestRender(); });
    this._resizeObserver.observe(canvas);
    this.renderer.resize();
  }

  destroy() {
    this.canvas.removeEventListener('pointerdown', this._onPointerDown);
    this.canvas.removeEventListener('pointermove', this._onPointerMove);
    this.canvas.removeEventListener('pointerup', this._onPointerUp);
    this.canvas.removeEventListener('wheel', this._onWheel);
    this.canvas.removeEventListener('dblclick', this._onDblClick);
    this.canvas.removeEventListener('contextmenu', this._onContextMenu);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    this._resizeObserver.disconnect();
    cancelAnimationFrame(this._raf);
  }

  requestRender() {
    if (this._raf) return;
    this._raf = requestAnimationFrame(() => {
      this._raf = 0;
      this.renderer.draw();
    });
  }

  get usableWidth() {
    const w = this.canvas.clientWidth || 900;
    if (!document.body.classList.contains('inspector-hidden')) {
      const inspector = document.getElementById('inspector');
      if (inspector && getComputedStyle(inspector).position === 'absolute') {
        return Math.max(320, w - inspector.getBoundingClientRect().width);
      }
    }
    return w;
  }

  fit() {
    const floor = this.store.floor;
    const pad = 60;
    const w = this.usableWidth;
    const h = this.canvas.clientHeight || 600;
    const scale = clamp(Math.min((w - pad * 2) / floor.bounds.w, (h - pad * 2) / floor.bounds.h), 3, 220);
    this.view.scale = scale;
    this.view.ox = Math.max(pad, (w - floor.bounds.w * scale) / 2);
    this.view.oy = (h - floor.bounds.h * scale) / 2;
    this.requestRender();
    this.onView?.();
  }

  /** Zoom so that a plan point is centred. */
  focusOn(point, scale = this.view.scale) {
    const w = this.usableWidth;
    const h = this.canvas.clientHeight;
    this.view.scale = clamp(scale, 3, 220);
    this.view.ox = w / 2 - point.x * this.view.scale;
    this.view.oy = h / 2 - point.y * this.view.scale;
    this.requestRender();
    this.onView?.();
  }

  worldFromEvent(event) {
    const rect = this.canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left - this.view.ox) / this.view.scale,
      y: (event.clientY - rect.top - this.view.oy) / this.view.scale,
      sx: event.clientX - rect.left,
      sy: event.clientY - rect.top,
    };
  }

  worldToScreen(p) {
    return { x: this.view.ox + p.x * this.view.scale, y: this.view.oy + p.y * this.view.scale };
  }

  tolWorld(px = 9) {
    return px / this.view.scale;
  }

  snapPoint(p) {
    let point = { x: snapValue(p.x, SNAP_M), y: snapValue(p.y, SNAP_M) };
    const tol = this.tolWorld(12);
    let best = null;
    let bestD = tol;
    for (const wall of this.store.floor.walls) {
      for (const candidate of [wall.a, wall.b]) {
        const d = Math.hypot(candidate.x - p.x, candidate.y - p.y);
        if (d < bestD) { bestD = d; best = candidate; }
      }
    }
    return best ? { x: best.x, y: best.y } : point;
  }

  hitTest(p) {
    const floor = this.store.floor;
    const tol = this.tolWorld(11);
    // APs
    for (let i = floor.aps.length - 1; i >= 0; i--) {
      const ap = floor.aps[i];
      if (!ap.enabled) continue;
      if (Math.hypot(ap.x - p.x, ap.y - p.y) <= this.tolWorld(14)) return { kind: 'ap', id: ap.id, object: ap };
    }
    // Reference points
    for (let i = floor.refPoints.length - 1; i >= 0; i--) {
      const ref = floor.refPoints[i];
      if (Math.hypot(ref.x - p.x, ref.y - p.y) <= this.tolWorld(12)) return { kind: 'ref', id: ref.id, object: ref };
    }
    // Walls
    for (let i = floor.walls.length - 1; i >= 0; i--) {
      const wall = floor.walls[i];
      if (distancePointToSegment(p, wall.a, wall.b) <= Math.max(tol, this.tolWorld(8))) {
        return { kind: 'wall', id: wall.id, object: wall };
      }
    }
    // Zones (top-most last)
    for (let i = floor.zones.length - 1; i >= 0; i--) {
      const zone = floor.zones[i];
      if (zone.points.length >= 3 && pointInPolygon(p, zone.points)) return { kind: 'zone', id: zone.id, object: zone };
    }
    return null;
  }

  pointerDown(event) {
    if (event.button === 1 || event.button === 2 || this.store.ui.tool === 'pan' || this.spaceDown) {
      this.startPan(event);
      return;
    }
    if (event.button !== 0) return;
    const p = this.worldFromEvent(event);
    const tool = this.store.ui.tool;
    try { this.canvas.setPointerCapture?.(event.pointerId); } catch { /* synthetic events */ }
    if (tool === 'wall') { this.startWall(p); return; }
    if (tool === 'zone') { this.addZonePoint(p); return; }
    if (tool === 'ap') {
      const snapped = clampPoint(p, this.store.floor.bounds);
      this.store.addAp(snapped.x, snapped.y, this.store.ui.activePresetId);
      this.onSelect?.('ap', this.store.ui.selection?.id);
      return;
    }
    if (tool === 'ref') {
      const snapped = clampPoint(p, this.store.floor.bounds);
      this.store.commit('Добавить референсную точку', () => {
        const ref = { id: uid('ref'), x: snapped.x, y: snapped.y, label: 'Референс' };
        this.store.floor.refPoints.push(ref);
        this.store.ui.selection = { kind: 'ref', id: ref.id, floorId: this.store.floor.id };
      });
      return;
    }
    if (tool === 'measure') {
      if (!this.measure) this.measure = { a: p };
      else {
        this.measure.b = p;
        this.ephemeral = { type: 'measure', a: this.measure.a, b: p };
        const d = Math.hypot(p.x - this.measure.a.x, p.y - this.measure.a.y);
        this.onStatus?.(`Расстояние: ${d.toFixed(2)} м`);
        this.measure = null;
        setTimeout(() => { this.ephemeral = null; this.requestRender(); }, 2800);
        this.requestRender();
      }
      return;
    }
    if (tool === 'erase') {
      const hit = this.hitTest(p);
      if (hit) this.store.removeObject(hit.kind, hit.id);
      return;
    }

    // select tool
    const sel = this.store.selection;
    if (sel?.kind === 'wall') {
      const wall = this.store.floor.walls.find((w) => w.id === sel.id);
      if (wall) {
        for (const key of ['a', 'b']) {
          if (Math.hypot(wall[key].x - p.x, wall[key].y - p.y) <= this.tolWorld(12)) {
            this.store.checkpoint('Изменить стену');
            this.drag = { kind: 'wall-endpoint', wall, key };
            return;
          }
        }
      }
    }
    if (sel?.kind === 'zone') {
      const zone = this.store.floor.zones.find((z) => z.id === sel.id);
      if (zone) {
        for (const point of zone.points) {
          if (Math.hypot(point.x - p.x, point.y - p.y) <= this.tolWorld(12)) {
            this.store.checkpoint('Изменить зону');
            this.drag = { kind: 'zone-vertex', zone, point };
            return;
          }
        }
      }
    }

    const hit = this.hitTest(p);
    if (!hit) {
      this.store.select(null);
      this.startPan(event);
      return;
    }
    this.store.select(hit.kind, hit.id);
    this.onSelect?.(hit.kind, hit.id);
    if (hit.kind === 'ap') {
      this.store.checkpoint('Переместить точку доступа');
      this.drag = { kind: 'ap', object: hit.object, start: p, origin: { x: hit.object.x, y: hit.object.y } };
      this.setProbe(null);
    } else if (hit.kind === 'ref') {
      this.store.checkpoint('Переместить референс');
      this.drag = { kind: 'ref', object: hit.object, start: p, origin: { x: hit.object.x, y: hit.object.y } };
    } else if (hit.kind === 'wall') {
      this.store.checkpoint('Переместить стену');
      this.drag = { kind: 'wall', object: hit.object, start: p, originA: { ...hit.object.a }, originB: { ...hit.object.b } };
    } else if (hit.kind === 'zone') {
      this.store.checkpoint('Переместить зону');
      this.drag = { kind: 'zone', object: hit.object, start: p, origin: hit.object.points.map((q) => ({ ...q })) };
    }
  }

  startPan(event) {
    this.pan = { sx: event.clientX, sy: event.clientY, ox: this.view.ox, oy: this.view.oy };
    this.canvas.style.cursor = 'grabbing';
  }

  startWall(p) {
    const snapped = this.snapPoint(p);
    this.ephemeral = { type: 'wall', a: snapped, b: snapped };
    this.drag = { kind: 'wall-draw', shift: false };
    this.requestRender();
  }

  addZonePoint(p) {
    const snapped = this.snapPoint(p);
    if (!this.ephemeral || this.ephemeral.type !== 'zone') {
      this.ephemeral = { type: 'zone', points: [snapped], cursor: snapped };
      this.onStatus?.('Зона: кликайте точки · Enter или двойной клик — завершить · Esc — отмена');
    } else {
      const pts = this.ephemeral.points;
      if (pts.length >= 3 && Math.hypot(pts[0].x - snapped.x, pts[0].y - snapped.y) <= this.tolWorld(12)) {
        this.finishZone();
        return;
      }
      const last = pts[pts.length - 1];
      if (Math.hypot(last.x - snapped.x, last.y - snapped.y) < this.tolWorld(6)) return;
      pts.push(snapped);
    }
    this.requestRender();
  }

  finishZone() {
    const eph = this.ephemeral;
    if (!eph || eph.type !== 'zone' || eph.points.length < 3) return;
    this.store.commit('Нарисовать RF-зону', () => {
      const zone = {
        id: uid('zone'),
        name: `Зона ${this.store.floor.zones.length + 1}`,
        type: this.store.ui.zoneType ?? 'open',
        points: eph.points.map((p) => ({ ...p })),
      };
      this.store.floor.zones.push(zone);
      this.store.ui.selection = { kind: 'zone', id: zone.id, floorId: this.store.floor.id };
    });
    this.ephemeral = null;
    this.requestRender();
    this.onStatus?.('Зона создана');
  }

  pointerMove(event) {
    const p = this.worldFromEvent(event);
    this.pointer = { ...p, inside: true };

    if (this.pan) {
      this.view.ox = this.pan.ox + (event.clientX - this.pan.sx);
      this.view.oy = this.pan.oy + (event.clientY - this.pan.sy);
      this.requestRender();
      return;
    }

    if (this.drag) {
      const drag = this.drag;
      if (drag.kind === 'ap' || drag.kind === 'ref') {
        const obj = drag.object;
        obj.x = clamp(drag.origin.x + (p.x - drag.start.x), 0.2, this.store.floor.bounds.w - 0.2);
        obj.y = clamp(drag.origin.y + (p.y - drag.start.y), 0.2, this.store.floor.bounds.h - 0.2);
      } else if (drag.kind === 'wall') {
        const dx = p.x - drag.start.x;
        const dy = p.y - drag.start.y;
        drag.object.a = { x: drag.originA.x + dx, y: drag.originA.y + dy };
        drag.object.b = { x: drag.originB.x + dx, y: drag.originB.y + dy };
      } else if (drag.kind === 'wall-endpoint') {
        const snapped = this.snapPoint(p);
        drag.wall[drag.key] = snapped;
      } else if (drag.kind === 'zone') {
        const dx = p.x - drag.start.x;
        const dy = p.y - drag.start.y;
        drag.object.points = drag.origin.map((q) => ({ x: q.x + dx, y: q.y + dy }));
      } else if (drag.kind === 'zone-vertex') {
        drag.point.x = snapValue(p.x, SNAP_M);
        drag.point.y = snapValue(p.y, SNAP_M);
      } else if (drag.kind === 'wall-draw') {
        let b = this.snapPoint(p);
        if (event.shiftKey && this.ephemeral?.a) {
          const a = this.ephemeral.a;
          if (Math.abs(b.x - a.x) > Math.abs(b.y - a.y)) b = { x: b.x, y: a.y };
          else b = { x: a.x, y: b.y };
        }
        if (this.ephemeral) this.ephemeral.b = b;
      }
      this.store.touch('preview');
      this.requestRender();
      this.probeAt(p);
      return;
    }

    if (this.ephemeral?.type === 'zone' && this.store.ui.tool === 'zone') {
      this.ephemeral.cursor = this.snapPoint(p);
      this.requestRender();
    }

    const hit = this.hitTest(p);
    const changed = (hit?.kind ?? null) !== (this.hover?.kind ?? null) || (hit?.id ?? null) !== (this.hover?.id ?? null);
    this.hover = hit;
    if (changed) this.requestRender();
    this.canvas.style.cursor = this.cursorFor(hit);
    this.probeAt(p);
  }

  probeAt(p) {
    const inBounds = p.x >= 0 && p.y >= 0 && p.x <= this.store.floor.bounds.w && p.y <= this.store.floor.bounds.h;
    if (!inBounds) { this.setProbe(null); return; }
    const sample = this.heatmap?.sample(p.x, p.y, this.store.settings.prediction);
    this.setProbe({ world: p, sample });
  }

  setProbe(probe) {
    this._probe = probe;
    this.onProbe?.(probe);
  }

  cursorFor(hit) {
    const tool = this.store.ui.tool;
    if (tool === 'pan') return 'grab';
    if (tool === 'ap' || tool === 'ref' || tool === 'zone' || tool === 'measure') return 'crosshair';
    if (tool === 'wall' || tool === 'erase') return 'crosshair';
    if (hit?.kind === 'ap' || hit?.kind === 'ref' || hit?.kind === 'zone') return 'move';
    if (hit?.kind === 'wall') return 'pointer';
    return 'default';
  }

  pointerUp() {    if (this.pan) {
      this.pan = null;
      this.canvas.style.cursor = this.cursorFor(this.hover);
      return;
    }
    if (this.drag) {
      const drag = this.drag;
      if (drag.kind === 'wall-draw') {
        const eph = this.ephemeral;
        if (eph?.a && eph?.b) {
          const len = Math.hypot(eph.b.x - eph.a.x, eph.b.y - eph.a.y);
          if (len >= 0.3) {
            const materialId = this.store.ui.wallMaterial ?? 'brick100';
            this.store.commit('Нарисовать стену', () => {
              const wall = { id: uid('wall'), a: { ...eph.a }, b: { ...eph.b }, materialId };
              this.store.floor.walls.push(wall);
              this.store.ui.selection = { kind: 'wall', id: wall.id, floorId: this.store.floor.id };
            });
          }
        }
        this.ephemeral = null;
      } else {
        this.store.endEdit();
      }
      this.drag = null;
      this.requestRender();
    }
  }

  doubleClick(event) {
    if (this.store.ui.tool === 'zone' && this.ephemeral?.type === 'zone') {
      event.preventDefault();
      this.finishZone();
    }
  }

  wheel(event) {    event.preventDefault();
    const rect = this.canvas.getBoundingClientRect();
    const mx = event.clientX - rect.left;
    const my = event.clientY - rect.top;
    const factor = Math.exp(-event.deltaY * 0.0015);
    const next = clamp(this.view.scale * factor, 3, 260);
    const k = next / this.view.scale;
    this.view.ox = mx - (mx - this.view.ox) * k;
    this.view.oy = my - (my - this.view.oy) * k;
    this.view.scale = next;
    this.requestRender();
    this.onView?.();
  }

  keyDown(event) {
    if (event.code === 'Space' && !isTyping(event.target)) {
      this.spaceDown = true;
      if (!this.pan) this.canvas.style.cursor = 'grab';
    }
    if (event.key === 'Escape') {
      if (this.ephemeral?.type === 'zone') { this.ephemeral = null; this.onStatus?.('Зона отменена'); this.requestRender(); }
      else if (this.store.ui.selection) this.store.select(null);
      else if (this.store.ui.tool !== 'select') this.store.setTool('select');
    }
    if (event.key === 'Enter' && this.ephemeral?.type === 'zone') {
      this.finishZone();
    }
    if (event.key === 'Delete' || event.key === 'Backspace') {
      const sel = this.store.selection;
      if (sel && !isTyping(event.target)) {
        event.preventDefault();
        this.store.removeObject(sel.kind, sel.id);
      }
    }
    if (event.key.startsWith('Arrow') && this.store.selection && !isTyping(event.target)) {
      const step = event.shiftKey ? 1 : 0.1;
      const sel = this.store.selection;
      const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
      const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
      if (dx || dy) {
        event.preventDefault();
        this.nudgeSelection(dx, dy);
      }
    }
  }

  keyUp(event) {
    if (event.code === 'Space') {
      this.spaceDown = false;
      if (!this.pan) this.canvas.style.cursor = this.cursorFor(this.hover);
    }
  }

  nudgeSelection(dx, dy) {
    const sel = this.store.selection;
    const floor = this.store.floor;
    this.store.checkpoint('Сдвинуть объект');
    if (sel.kind === 'ap') {
      const ap = floor.aps.find((a) => a.id === sel.id);
      if (ap) { ap.x = clamp(ap.x + dx, 0, floor.bounds.w); ap.y = clamp(ap.y + dy, 0, floor.bounds.h); }
    } else if (sel.kind === 'ref') {
      const ref = floor.refPoints.find((r) => r.id === sel.id);
      if (ref) { ref.x = clamp(ref.x + dx, 0, floor.bounds.w); ref.y = clamp(ref.y + dy, 0, floor.bounds.h); }
    } else if (sel.kind === 'wall') {
      const wall = floor.walls.find((w) => w.id === sel.id);
      if (wall) {
        wall.a = { x: wall.a.x + dx, y: wall.a.y + dy };
        wall.b = { x: wall.b.x + dx, y: wall.b.y + dy };
      }
    } else if (sel.kind === 'zone') {
      const zone = floor.zones.find((z) => z.id === sel.id);
      if (zone) zone.points = zone.points.map((p) => ({ x: p.x + dx, y: p.y + dy }));
    }
    this.store.endEdit();
    this.requestRender();
  }

  zoneHint() {
    return this.ephemeral?.type === 'zone' ? `${this.ephemeral.points.length} точек` : '';
  }
}

function clampPoint(p, bounds) {
  return {
    x: clamp(p.x, 0.2, bounds.w - 0.2),
    y: clamp(p.y, 0.2, bounds.h - 0.2),
  };
}

function isTyping(target) {
  if (!target) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

export { SNAP_M };
