/* OpenRF Planner — application bootstrap and global wiring. */

import { Store, sampleProject, createProject, normalizeProject } from './state.js';
import { Heatmap } from './heatmap.js';
import { Editor } from './editor.js';
import { UI } from './ui.js';
import { exportPng, exportReport, exportAccessPointCsv } from './export.js';
import { REPO_URL } from './config.js';
import { PREDICTION_LIST } from './metrics.js';
import { downloadFile, slugify } from './util.js';

/* Theme before first paint. */
const THEME_KEY = 'openrf.theme';
try {
  document.documentElement.dataset.theme = localStorage.getItem(THEME_KEY) || 'dark';
} catch { document.documentElement.dataset.theme = 'dark'; }

/* Restore the last session, otherwise open the demo project. */
const restored = Store.loadLocal();
const store = new Store(restored?.project ?? sampleProject(), restored?.ui ?? {});

let ui = null;

const heatmap = new Heatmap({
  onResult: () => {
    ui?.setBusy(false);
    ui?.onCoverageResult();
  },
  onBusy: (busy) => ui?.setBusy(busy),
  onStatus: (text) => ui?.setCalcStatus(text),
  onError: (message) => ui?.toast(`Ошибка расчёта покрытия: ${message}`, 'bad', 5000),
});

const editor = new Editor(document.getElementById('plan'), {
  store,
  heatmap,
  onProbe: (probe) => ui?.renderProbe(probe),
  onStatus: (message) => ui?.setCanvasHint(message),
  onSelect: () => { /* selection is handled by the store */ },
  onView: () => ui?.renderStatus(),
});

const actions = {
  repoUrl: REPO_URL,

  calculate() {
    heatmap.compute(store);
    ui?.setCanvasHint('Расчёт покрытия…');
  },

  recalculateAll() {
    if (store.settings.autoCalc) heatmap.schedule(store, 140);
    else ui?.markStale();
    editor.requestRender();
  },

  recalculateFast() {
    ui?.renderLegend();
    ui?.renderStatus();
    editor.requestRender();
  },

  startNew(kind) {
    store.loadProject(kind === 'demo' ? sampleProject() : createProject('Wi-Fi проект без названия'));
    ui?.toast(kind === 'demo' ? 'Демо-проект загружен' : 'Пустой проект создан', 'good');
  },

  newProject() {
    ui?.newProjectDialog();
  },

  openProject() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,application/json';
    input.addEventListener('change', () => {
      const file = input.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(String(reader.result));
          if (!data || !Array.isArray(data.floors)) throw new Error('это не файл проекта OpenRF');
          store.loadProject(normalizeProject(data));
          ui?.toast(`Открыт проект «${store.project.meta.name}»`, 'good');
        } catch (error) {
          ui?.toast(`Не удалось открыть проект: ${error.message}`, 'bad', 5000);
        }
      };
      reader.readAsText(file);
    });
    input.click();
  },

  saveProject() {
    const name = `${slugify(store.project.meta.name)}.openrf.json`;
    downloadFile(name, JSON.stringify(store.toJSON(), null, 2));
    ui?.toast(`Сохранено: ${name}`, 'good');
    ui?.setSaveState('Сохранено');
  },

  exportPng() {
    try {
      const name = exportPng({ canvas: editor.canvas, editor, store });
      ui?.toast(`Экспортировано: ${name}`, 'good');
    } catch (error) {
      ui?.toast(error.message, 'bad', 5000);
    }
  },

  exportReport() {
    try {
      exportReport({ store, heatmap, canvas: editor.canvas, editor });
    } catch (error) {
      ui?.toast(error.message, 'bad', 5000);
    }
  },

  exportCsv() {
    try {
      const name = exportAccessPointCsv({ store, heatmap });
      ui?.toast(`Экспортировано: ${name}`, 'good');
    } catch (error) {
      ui?.toast(error.message, 'bad', 5000);
    }
  },

  toggleTheme() {
    const next = document.documentElement.dataset.theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try { localStorage.setItem(THEME_KEY, next); } catch { /* ignore */ }
    const btn = document.getElementById('btn-theme');
    btn.innerHTML = `<svg><use href="#i-${next === 'light' ? 'sun' : 'moon'}"/></svg>`;
    editor.requestRender();
  },
};

ui = new UI({ store, editor, heatmap, actions });

/* On narrow screens the inspector becomes an overlay; keep it closed initially. */
if (window.innerWidth < 1240) document.body.classList.add('inspector-hidden');

/* Theme button state */
document.getElementById('btn-theme').innerHTML =
  `<svg><use href="#i-${document.documentElement.dataset.theme === 'light' ? 'sun' : 'moon'}"/></svg>`;

/* GitHub link */
if (REPO_URL) {
  const link = document.getElementById('github-link');
  link.href = REPO_URL;
  link.title = 'Исходный код на GitHub';
}

/* ------------------------------------------------------------------ wiring */
store.subscribe((reason) => {
  editor.requestRender();
  if (reason === 'preview') {
    ui?.renderStatus();
    return;
  }
  if (reason === 'selection') {
    ui?.onSelectionChange();
    return;
  }
  if (reason === 'prediction') {
    ui?.renderPredictionSelect();
    ui?.renderLegend();
    ui?.renderStatus();
    return;
  }
  if (reason === 'ui') {
    ui?.renderTools();
    ui?.updateHints();
    return;
  }
  if (['change', 'undo', 'redo', 'floor', 'load'].includes(reason)) {
    ui?.renderAll();
    ui?.setSaveState('Сохранено');
    if (reason === 'floor' || reason === 'load') {
      requestAnimationFrame(() => { editor.fit(); heatmap.compute(store); });
    } else if (store.settings.autoCalc) {
      heatmap.schedule(store, 180);
    } else {
      ui?.markStale();
    }
  }
});

/* Initial layout + first calculation. */
requestAnimationFrame(() => {
  requestAnimationFrame(() => {
    editor.fit();
    heatmap.compute(store);
    if (restored) ui.toast('Сессия восстановлена', 'info', 2400);
    else ui.toast('Демо-проект готов — нажмите «Рассчитать» или измените план', 'info', 4200);
  });
});

/* Autosave safety net */
window.addEventListener('beforeunload', () => store.saveLocal());

/* --------------------------------------------------------------- shortcuts */
const isTyping = (target) => {
  if (!target) return false;
  return ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName) || target.isContentEditable;
};

const TOOL_KEYS = { v: 'select', h: 'pan', w: 'wall', z: 'zone', a: 'ap', r: 'ref', m: 'measure', e: 'erase' };

window.addEventListener('keydown', (event) => {
  const mod = event.ctrlKey || event.metaKey;
  const key = event.key.toLowerCase();
  if (mod && key === 's') { event.preventDefault(); actions.saveProject(); return; }
  if (mod && key === 'o') { event.preventDefault(); actions.openProject(); return; }
  if (mod && key === 'n') { event.preventDefault(); actions.newProject(); return; }
  if (mod && event.key === 'Enter') { event.preventDefault(); actions.calculate(); return; }
  if (mod && key === 'z') {
    event.preventDefault();
    if (event.shiftKey) store.redo(); else store.undo();
    return;
  }
  if (mod && key === 'y') { event.preventDefault(); store.redo(); return; }
  if (isTyping(event.target)) return;

  if (event.key === '?') { event.preventDefault(); document.getElementById('help-dialog').showModal(); return; }
  if (TOOL_KEYS[key] && !event.altKey) { store.setTool(TOOL_KEYS[key]); return; }
  if (key === 'f') { editor.fit(); return; }
  if (key === 'escape') { document.getElementById('export-menu').hidden = true; return; }
  if (/^[1-8]$/.test(event.key)) {
    const prediction = PREDICTION_LIST[Number(event.key) - 1];
    if (prediction) {
      store.setPrediction(prediction.id);
      actions.recalculateFast();
    }
  }
});

/* Expose a tiny debugging surface (used by the smoke test and console). */
window.OpenRF = { store, editor, heatmap, actions, ui };
