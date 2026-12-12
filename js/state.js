/* OpenRF Planner — project model, sample data and the reactive store. */

import { uid, deepClone, debounce, todayIso } from './util.js';
import { AP_PRESETS, presetById, defaultBandOf, defaultTxPower } from './presets.js';
import { bandOf, channelFrequency } from './channels.js';
import { DEFAULT_FLOOR_LOSS_DB, ENVIRONMENTS } from './propagation.js';

export const SCHEMA = 'openrf-planner/1';
export const AP_COLORS = ['#22d3ee', '#a78bfa', '#f472b6', '#fbbf24', '#34d399',
  '#fb7185', '#60a5fa', '#c084fc', '#4ade80', '#f97316', '#facc15', '#38bdf8'];

export const DEFAULT_SETTINGS = () => ({
  environment: 'office',
  rxHeight: 1.2,
  noiseFigure: 7,
  cableLossDb: 0.5,
  floorLossDb: DEFAULT_FLOOR_LOSS_DB,
  resolution: 0.5,
  maxRangeM: 90,
  thresholdDbm: -67,
  serverThresholdDbm: -75,
  wanMbps: 1000,
  wanRttMs: 20,
  calibrationDb: 0,
  autoCalc: true,
  prediction: 'rssi',
  palette: 'turbo',
  showHeatmap: true,
  showWalls: true,
  showZones: true,
  showLabels: true,
  showGrid: true,
  showRings: false,
  showRefPoints: true,
  showSurvey: true,
  opacity: 0.78,
  lastOpenAt: todayIso(),
});

export function createFloor(index = 0, name = `Этаж ${index + 1}`, elevation = index * 3.2) {
  return {
    id: uid('floor'),
    name,
    elevation,
    bounds: { w: 42, h: 28 },
    plan: { image: null, x: 0, y: 0, w: 42, h: 28, opacity: 0.55 },
    walls: [],
    zones: [],
    aps: [],
    refPoints: [],
    survey: [],
  };
}

export function createProject(name = 'Wi-Fi проект без названия') {
  const floor = createFloor(0, 'Этаж 1', 0);
  return {
    schema: SCHEMA,
    meta: {
      name,
      client: '',
      address: '',
      author: '',
      notes: '',
      createdAt: todayIso(),
      updatedAt: todayIso(),
    },
    settings: DEFAULT_SETTINGS(),
    activeFloorId: floor.id,
    floors: [floor],
  };
}

function makeWall(a, b, materialId = 'brick100', thickness) {
  return { id: uid('wall'), a: { ...a }, b: { ...b }, materialId, thickness };
}

function makeZone(name, points, type = 'open') {
  return { id: uid('zone'), name, points: points.map((p) => ({ x: p[0], y: p[1] })), type };
}

function makeRef(x, y, label) {
  return { id: uid('ref'), x, y, label };
}

export function apFromPreset(preset, x, y, index, overrides = {}) {
  const band = defaultBandOf(preset);
  const bandInfo = bandOf(band);
  const streams = preset.bands[band]?.[0] ?? 2;
  return {
    id: uid('ap'),
    presetId: preset.id,
    name: `AP-${index}`,
    ssid: 'OpenRF',
    x,
    y,
    band,
    channel: bandInfo.defaultChannel,
    width: Math.min(bandInfo.defaultWidth, bandInfo.widths[bandInfo.widths.length - 1]),
    txPower: defaultTxPower(preset, band),
    antennaGain: preset.gainDbi,
    streams,
    portMbps: preset.portMbps,
    standard: preset.standard,
    uplinkMbps: 0,
    antennaPattern: 'omni',
    azimuthDeg: 0,
    beamwidthDeg: 90,
    enabled: true,
    color: AP_COLORS[(index - 1) % AP_COLORS.length],
    heightM: 2.8,
    notes: '',
    ...overrides,
  };
}

/**
 * Heuristic AP layout: invert the ITU path-loss model to get a coverage radius,
 * then tile the floor with a regular grid. Existing APs are preserved.
 */
export function autoPlaceAps(floor, preset, settings = {}, startIndex = 1) {
  const band = defaultBandOf(preset);
  const info = bandOf(band);
  const env = ENVIRONMENTS[settings.environment] ?? ENVIRONMENTS.office;
  const n = env.n[band] ?? 3;
  const power = defaultTxPower(preset, band) + preset.gainDbi - (settings.cableLossDb ?? 0.5);
  const threshold = Number(settings.thresholdDbm) || -67;
  const freq = channelFrequency(band, info.defaultChannel);
  const allowedLoss = Math.max(40, power - threshold);
  const radius = 10 ** ((allowedLoss - 20 * Math.log10(freq) + 28) / (10 * n));
  const spacing = Math.max(6, Math.min(30, radius * 0.55));
  const cols = Math.max(1, Math.ceil(floor.bounds.w / spacing));
  const rows = Math.max(1, Math.ceil(floor.bounds.h / spacing));
  const maxAps = Math.min(48, cols * rows);
  const out = [];
  let k = 0;
  for (let row = 0; row < rows && k < maxAps; row++) {
    for (let col = 0; col < cols && k < maxAps; col++) {
      const x = ((col + 0.5) / cols) * floor.bounds.w;
      const y = ((row + 0.5) / rows) * floor.bounds.h;
      out.push(apFromPreset(preset, x, y, startIndex + k));
      k++;
    }
  }
  return out;
}

/** Demo project: a two-storey office with walls, rooms and a realistic AP set. */export function sampleProject() {
  const project = createProject('Офис Northwind — демо');

  const floor0 = project.floors[0];
  floor0.name = 'Первый этаж';
  floor0.elevation = 0;
  floor0.bounds = { w: 42, h: 28 };
  floor0.plan = { image: null, x: 0, y: 0, w: 42, h: 28, opacity: 0.55 };
  floor0.walls = [
    // Exterior envelope
    makeWall({ x: 0, y: 0 }, { x: 42, y: 0 }, 'concrete250'),
    makeWall({ x: 42, y: 0 }, { x: 42, y: 28 }, 'concrete250'),
    makeWall({ x: 42, y: 28 }, { x: 0, y: 28 }, 'concrete250'),
    makeWall({ x: 0, y: 28 }, { x: 0, y: 0 }, 'concrete250'),
    // Corridor walls with door openings
    makeWall({ x: 0, y: 9 }, { x: 11, y: 9 }, 'brick100'),
    makeWall({ x: 13, y: 9 }, { x: 26, y: 9 }, 'brick100'),
    makeWall({ x: 28, y: 9 }, { x: 42, y: 9 }, 'brick100'),
    makeWall({ x: 0, y: 19 }, { x: 9, y: 19 }, 'brick100'),
    makeWall({ x: 11, y: 19 }, { x: 31, y: 19 }, 'brick100'),
    makeWall({ x: 33, y: 19 }, { x: 42, y: 19 }, 'brick100'),
    // Top rooms
    makeWall({ x: 13, y: 0 }, { x: 13, y: 3 }, 'drywall'),
    makeWall({ x: 13, y: 5 }, { x: 13, y: 9 }, 'drywall'),
    makeWall({ x: 26, y: 0 }, { x: 26, y: 4 }, 'drywall'),
    makeWall({ x: 26, y: 6 }, { x: 26, y: 9 }, 'drywall'),
    makeWall({ x: 34, y: 0 }, { x: 34, y: 9 }, 'brick100'),
    makeWall({ x: 13, y: 4.5 }, { x: 26, y: 4.5 }, 'glass'),
    // Bottom rooms
    makeWall({ x: 9, y: 19 }, { x: 9, y: 28 }, 'brick100'),
    makeWall({ x: 22, y: 19 }, { x: 22, y: 28 }, 'brick200'),
    makeWall({ x: 31, y: 19 }, { x: 31, y: 23 }, 'brick200'),
    makeWall({ x: 31, y: 25 }, { x: 31, y: 28 }, 'reinforced'),
    makeWall({ x: 22, y: 23 }, { x: 31, y: 23 }, 'concrete150'),
    makeWall({ x: 12, y: 9 }, { x: 12, y: 12 }, 'drywall'),
  ];
  floor0.zones = [
    makeZone('Переговорная', [[13, 0], [26, 0], [26, 4.5], [13, 4.5]], 'meeting'),
    makeZone('Серверная', [[31, 19], [42, 19], [42, 28], [31, 28]], 'server'),
    makeZone('Ресепшен', [[0, 19], [9, 19], [9, 28], [0, 28]], 'open'),
    makeZone('Лифтовой холл', [[22, 23], [31, 23], [31, 28], [22, 28]], 'elevatorZone'),
  ];
  floor0.aps = [
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'UniFi U7 Pro').id), 6, 4.5, 1, { channel: 36, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'UniFi U7 Pro Max').id), 19.5, 4.5, 2, { channel: 100, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'Omada EAP773').id), 37.5, 4.5, 3, { channel: 116, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'Campus AP-635').id), 5, 23.5, 4, { channel: 52, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'Meraki CW9178').id), 16, 23.5, 5, { channel: 36, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'UniFi U6 Enterprise').id), 36, 23.5, 6, { channel: 100, width: 80, ssid: 'NW-Corp' }),
  ];
  floor0.refPoints = [
    makeRef(6, 2.4, 'Стойка ресепшена'),
    makeRef(19.5, 7.2, 'Переговорная'),
    makeRef(36, 21, 'Серверная стойка'),
    makeRef(16, 23.5, 'Опенспейс'),
  ];

  const floor1 = createFloor(1, 'Второй этаж', 3.2);
  floor1.walls = [
    makeWall({ x: 0, y: 0 }, { x: 42, y: 0 }, 'concrete250'),
    makeWall({ x: 42, y: 0 }, { x: 42, y: 28 }, 'concrete250'),
    makeWall({ x: 42, y: 28 }, { x: 0, y: 28 }, 'concrete250'),
    makeWall({ x: 0, y: 28 }, { x: 0, y: 0 }, 'concrete250'),
    makeWall({ x: 0, y: 10 }, { x: 14, y: 10 }, 'brick100'),
    makeWall({ x: 16, y: 10 }, { x: 42, y: 10 }, 'brick100'),
    makeWall({ x: 0, y: 20 }, { x: 12, y: 20 }, 'brick100'),
    makeWall({ x: 14, y: 20 }, { x: 42, y: 20 }, 'brick100'),
    makeWall({ x: 14, y: 0 }, { x: 14, y: 10 }, 'drywall'),
    makeWall({ x: 28, y: 0 }, { x: 28, y: 10 }, 'drywall'),
    makeWall({ x: 12, y: 20 }, { x: 12, y: 28 }, 'drywall'),
    makeWall({ x: 26, y: 20 }, { x: 26, y: 28 }, 'glass'),
    makeWall({ x: 34, y: 10 }, { x: 34, y: 20 }, 'brick200'),
    makeWall({ x: 20, y: 10 }, { x: 20, y: 20 }, 'drywall'),
  ];
  floor1.zones = [
    makeZone('Переговорные', [[28, 0], [42, 0], [42, 10], [28, 10]], 'meeting'),
    makeZone('Лаборатория', [[34, 10], [42, 10], [42, 20], [34, 20]], 'utility'),
    makeZone('Лаунж', [[0, 20], [26, 20], [26, 28], [0, 28]], 'open'),
  ];
  floor1.aps = [
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'Omada EAP783').id), 7, 5, 1, { channel: 36, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'UniFi U7 Pro Wall').id), 21, 5, 2, { channel: 100, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'R770').id), 35, 5, 3, { channel: 116, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'AP47').id), 9, 24, 4, { channel: 52, width: 80, ssid: 'NW-Corp' }),
    apFromPreset(presetById(AP_PRESETS.find((p) => p.model === 'NWA130BE').id), 31, 24, 5, { channel: 36, width: 80, ssid: 'NW-Guest' }),
  ];
  floor1.refPoints = [
    makeRef(7, 5, 'Кластер столов'),
    makeRef(31, 24, 'Лаунж'),
  ];

  project.floors.push(floor1);
  project.activeFloorId = floor0.id;
  return project;
}

const STORAGE_KEY = 'openrf.project.v1';
const UI_KEY = 'openrf.ui.v1';

export class Store {
  constructor(project, ui = {}) {
    this.project = project;
    this.undoStack = [];
    this.redoStack = [];
    this.listeners = new Set();
    this.ui = {
      tool: 'select',
      leftTab: 'layers',
      activePresetId: AP_PRESETS.find((p) => p.model === 'UniFi U7 Pro')?.id ?? AP_PRESETS[0].id,
      selection: null,
      probe: null,
      dirty: false,
      lastSavedAt: null,
      ...ui,
    };
    this.autosave = debounce(() => this.saveLocal(), 800);
    this.handleBeforeUnload = () => this.saveLocal();
  }

  get floor() {
    return this.project.floors.find((f) => f.id === this.project.activeFloorId) ?? this.project.floors[0];
  }

  get floorIndex() {
    return this.project.floors.findIndex((f) => f.id === this.project.activeFloorId);
  }

  get settings() {
    return this.project.settings;
  }

  get selection() {
    return this.ui.selection;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(reason = 'change') {
    this.project.meta.updatedAt = todayIso();
    for (const fn of this.listeners) fn(reason, this);
  }

  pushUndo(label) {
    this.undoStack.push({ label, project: deepClone(this.project) });
    if (this.undoStack.length > 60) this.undoStack.shift();
    this.redoStack = [];
  }

  undo() {
    const entry = this.undoStack.pop();
    if (!entry) return false;
    this.redoStack.push({ label: entry.label, project: deepClone(this.project) });
    this.project = entry.project;
    this.ui.selection = null;
    this.emit('undo');
    this.autosave();
    return true;
  }

  redo() {
    const entry = this.redoStack.pop();
    if (!entry) return false;
    this.undoStack.push({ label: entry.label, project: deepClone(this.project) });
    this.project = entry.project;
    this.ui.selection = null;
    this.emit('redo');
    this.autosave();
    return true;
  }

  /** Apply a change with an undo checkpoint. */
  commit(label, fn) {
    this.pushUndo(label);
    const result = fn();
    this.emit('change');
    this.autosave();
    return result;
  }

  /** Apply a change without a new undo checkpoint (used during drags). */
  touch(reason = 'preview') {
    this.emit(reason);
    this.autosave();
  }

  checkpoint(label) {
    this.pushUndo(label);
  }

  /** Finish an interactive edit: notify listeners and autosave once. */
  endEdit() {
    this.emit('change');
    this.autosave();
  }

  select(kind, id = null, floorId = null) {
    this.ui.selection = kind ? { kind, id, floorId: floorId ?? (kind === 'floor' ? id : this.project.activeFloorId) } : null;
    this.emit('selection');
  }

  setTool(tool) {
    this.ui.tool = tool;
    this.emit('ui');
  }

  setPrediction(id) {
    this.project.settings.prediction = id;
    this.emit('prediction');
    this.autosave();
  }

  setFloor(id) {
    if (!this.project.floors.some((f) => f.id === id)) return;
    this.project.activeFloorId = id;
    const sel = this.ui.selection;
    if (sel && sel.floorId !== id) this.ui.selection = null;
    this.emit('floor');
    this.autosave();
  }

  addFloor() {
    const index = this.project.floors.length;
    const floor = createFloor(index, `Этаж ${index + 1}`, index * 3.2);
    this.commit('Добавить этаж', () => {
      this.project.floors.push(floor);
      this.project.activeFloorId = floor.id;
      this.ui.selection = null;
    });
    return floor;
  }

  removeFloor(id) {
    if (this.project.floors.length <= 1) return false;
    this.commit('Удалить этаж', () => {
      this.project.floors = this.project.floors.filter((f) => f.id !== id);
      if (!this.project.floors.some((f) => f.id === this.project.activeFloorId)) {
        this.project.activeFloorId = this.project.floors[0].id;
      }
      this.ui.selection = null;
    });
    return true;
  }

  addAp(x, y, presetId, overrides = {}) {
    const preset = presetById(presetId ?? this.ui.activePresetId);
    const index = this.floor.aps.length + 1;
    const ap = apFromPreset(preset, x, y, index, overrides);
    // pick a channel that is least occupied on this floor
    this.commit('Разместить точку доступа', () => {
      this.floor.aps.push(ap);
      this.ui.selection = { kind: 'ap', id: ap.id, floorId: this.floor.id };
    });
    return ap;
  }

  removeObject(kind, id) {
    const floor = this.floor;
    const map = { ap: 'aps', wall: 'walls', zone: 'zones', ref: 'refPoints' };
    const key = map[kind];
    if (!key) return;
    const label = { ap: 'Удалить точку доступа', wall: 'Удалить стену', zone: 'Удалить зону', ref: 'Удалить референс' }[kind];
    this.commit(label, () => {
      floor[key] = floor[key].filter((o) => o.id !== id);
      if (this.ui.selection?.id === id) this.ui.selection = null;
    });
  }

  duplicateAp(id) {
    const ap = this.floor.aps.find((a) => a.id === id);
    if (!ap) return;
    const copy = deepClone(ap);
    copy.id = uid('ap');
    copy.name = `${ap.name} копия`;
    copy.x += 1.5;
    copy.y += 1.5;
    copy.color = AP_COLORS[this.floor.aps.length % AP_COLORS.length];
    this.commit('Дублировать точку доступа', () => {
      this.floor.aps.push(copy);
      this.ui.selection = { kind: 'ap', id: copy.id, floorId: this.floor.id };
    });
  }

  toJSON() {
    return deepClone(this.project);
  }

  loadProject(project) {
    this.project = normalizeProject(project);
    this.undoStack = [];
    this.redoStack = [];
    this.ui.selection = null;
    this.emit('load');
    this.autosave();
  }

  saveLocal() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.project));
      localStorage.setItem(UI_KEY, JSON.stringify({ activeFloorId: this.project.activeFloorId, tool: this.ui.tool, leftTab: this.ui.leftTab }));
      this.ui.lastSavedAt = Date.now();
    } catch (err) {
      console.warn('Autosave failed', err);
    }
  }

  clearLocal() {
    try { localStorage.removeItem(STORAGE_KEY); localStorage.removeItem(UI_KEY); } catch { /* ignore */ }
  }

  static loadLocal() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const project = normalizeProject(JSON.parse(raw));
      let ui = {};
      try { ui = JSON.parse(localStorage.getItem(UI_KEY) || '{}'); } catch { ui = {}; }
      return { project, ui };
    } catch (err) {
      console.warn('Restore failed', err);
      return null;
    }
  }
}

/** Fill missing fields so older project files keep working. */
export function normalizeProject(input) {
  const base = createProject(input?.meta?.name ?? 'Wi-Fi проект без названия');
  const project = {
    ...base,
    ...input,
    meta: { ...base.meta, ...(input?.meta ?? {}) },
    settings: { ...base.settings, ...(input?.settings ?? {}) },
    floors: Array.isArray(input?.floors) && input.floors.length ? input.floors : base.floors,
  };
  project.schema = SCHEMA;
  project.settings = { ...DEFAULT_SETTINGS(), ...project.settings };
  project.floors = project.floors.map((f, i) => ({
    ...createFloor(i, f.name ?? `Этаж ${i + 1}`),
    ...f,
    bounds: { ...{ w: 42, h: 28 }, ...(f.bounds ?? {}) },
    plan: { image: null, x: 0, y: 0, w: f.bounds?.w ?? 42, h: f.bounds?.h ?? 28, opacity: 0.55, ...(f.plan ?? {}) },
    walls: (f.walls ?? []).map((w) => ({ id: w.id ?? uid('wall'), thickness: w.thickness ?? undefined, ...w })),
    zones: (f.zones ?? []).map((z) => ({ id: z.id ?? uid('zone'), points: z.points ?? [], ...z })),
    aps: (f.aps ?? []).map((a) => ({
      id: a.id ?? uid('ap'), enabled: true, uplinkMbps: 0,
      standard: presetById(a.presetId)?.standard ?? 'Wi-Fi 6',
      antennaPattern: 'omni', azimuthDeg: 0, beamwidthDeg: 90, ...a,
    })),
    refPoints: f.refPoints ?? [],
    survey: f.survey ?? [],
  }));
  if (!project.floors.some((f) => f.id === project.activeFloorId)) {
    project.activeFloorId = project.floors[0].id;
  }
  return project;
}
