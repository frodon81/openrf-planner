/* OpenRF Planner — all DOM panels, inspector and dialogs. */

import { $, $$, escapeHtml, formatDb, formatMbps, parseSurveyCsv, uid } from './util.js';
import { PREDICTION_LIST, PREDICTIONS, predictionOf, formatMetric } from './metrics.js';
import { BANDS, bandOf, channelFrequency, planChannels } from './channels.js';
import { ENVIRONMENTS, WALL_MATERIALS, ZONE_TYPES, wallMaterial, zoneType, backhaulCapMbps } from './propagation.js';
import { CATEGORIES, VENDORS, AP_PRESETS, presetById, VENDOR_ACCENTS, defaultTxPower } from './presets.js';
import { PALETTES, legendGradient } from './palette.js';
import { AP_COLORS, autoPlaceAps } from './state.js';

const icon = (name, cls = '') => `<svg class="${cls}"><use href="#i-${name}"/></svg>`;

const LAYER_TOGGLES = [
  { key: 'showHeatmap', label: 'Теплокарта' },
  { key: 'showWalls', label: 'Стены' },
  { key: 'showZones', label: 'RF-зоны' },
  { key: 'showLabels', label: 'Подписи' },
  { key: 'showGrid', label: 'Сетка' },
  { key: 'showRings', label: 'Кольца дальности' },
  { key: 'showRefPoints', label: 'Референсы' },
  { key: 'showSurvey', label: 'Точки survey' },
];

const TOOL_HINTS = {
  select: 'Клик — выбрать · перетаскивание — переместить · Space + перетаскивание — панорама',
  pan: 'Перетаскивайте план · колесо — масштаб',
  wall: 'Протяните стену · Shift фиксирует ось',
  zone: 'Кликайте точки · Enter или двойной клик — замкнуть · Esc — отмена',
  ap: 'Кликните по плану, чтобы поставить выбранную точку доступа',
  ref: 'Кликните, чтобы поставить референсную точку',
  measure: 'Кликните две точки, чтобы измерить расстояние',
  erase: 'Кликните объект, чтобы удалить его',
};

export class UI {
  constructor({ store, editor, heatmap, actions }) {
    this.store = store;
    this.editor = editor;
    this.heatmap = heatmap;
    this.actions = actions;
    this.presetFilter = { search: '', vendor: 'All', category: 'all', standard: 'all' };
    this.lastProbe = null;
    this._liveField = null;
    this._hintTimer = null;
    this.init();
  }

  init() {
    this.bindTopbar();
    this.bindTabs();
    this.bindTools();
    this.bindFloors();
    this.bindApList();
    this.bindPresets();
    this.bindInspector();
    this.bindLegend();
    this.bindMisc();

    this.renderPresets();
    this.renderAll();
  }

  /* ------------------------------------------------------------------ events */
  bindTopbar() {
    $('#btn-new').addEventListener('click', () => this.actions.newProject());
    $('#btn-open').addEventListener('click', () => this.actions.openProject());
    $('#btn-save').addEventListener('click', () => this.actions.saveProject());
    $('#btn-calc').addEventListener('click', () => this.actions.calculate());
    $('#btn-calc-inline').addEventListener('click', () => this.actions.calculate());
    $('#btn-project-details').addEventListener('click', () => this.openProjectDialog());
    $('#project-name').addEventListener('change', (e) => {
      const value = e.target.value.trim() || 'Новый Wi-Fi проект';
      this.store.commit('Переименовать проект', () => { this.store.project.meta.name = value; });
    });
    $('#btn-theme').addEventListener('click', () => this.actions.toggleTheme());
    $('#btn-help').addEventListener('click', () => $('#help-dialog').showModal());
    $('#btn-inspector').addEventListener('click', () => {
      const opening = document.body.classList.contains('inspector-hidden');
      document.body.classList.toggle('inspector-hidden');
      if (!opening) requestAnimationFrame(() => this.editor.fit());
    });
    $('#btn-inspector-close').addEventListener('click', () => {
      document.body.classList.add('inspector-hidden');
      requestAnimationFrame(() => this.editor.fit());
    });

    $('#btn-export').addEventListener('click', (e) => {
      e.stopPropagation();
      const menu = $('#export-menu');
      menu.hidden = !menu.hidden;
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.menu-wrap')) $('#export-menu').hidden = true;
    });
    $('#export-menu').addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-export]');
      if (!btn) return;
      $('#export-menu').hidden = true;
      const kind = btn.dataset.export;
      if (kind === 'png') this.actions.exportPng();
      if (kind === 'csv') this.actions.exportCsv();
      if (kind === 'project') this.actions.saveProject();
      if (kind === 'report') this.actions.exportReport();
    });

    $('#prediction-select').addEventListener('change', (e) => {
      this.store.setPrediction(e.target.value);
      this.actions.recalculateFast();
    });

    $('#github-link').addEventListener('click', (e) => {
      if (this.actions.repoUrl) return;
      e.preventDefault();
      this.toast('Укажите REPO_URL в js/config.js, чтобы открыть ваш репозиторий.', 'warn', 5000);
    });
  }

  bindTabs() {
    $$('.tab').forEach((tab) => tab.addEventListener('click', () => {
      $$('.tab').forEach((t) => t.classList.toggle('is-active', t === tab));
      const key = tab.dataset.tab;
      $('#panel-layers').hidden = key !== 'layers';
      $('#panel-presets').hidden = key !== 'presets';
      this.store.ui.leftTab = key;
    }));
  }

  bindTools() {
    $$('.tool[data-tool]').forEach((btn) => btn.addEventListener('click', () => {
      this.store.setTool(btn.dataset.tool);
    }));
    $('#btn-undo').addEventListener('click', () => { this.store.undo(); this.actions.recalculateAll(); });
    $('#btn-redo').addEventListener('click', () => { this.store.redo(); this.actions.recalculateAll(); });
  }

  bindFloors() {
    $('#btn-add-floor').addEventListener('click', () => {
      const floor = this.store.addFloor();
      this.store.setFloor(floor.id);
      this.editor.fit();
      this.actions.recalculateAll();
      this.toast(`Этаж «${floor.name}» добавлен`, 'good');
    });
    $('#floor-list').addEventListener('click', (e) => {
      const del = e.target.closest('[data-floor-del]');
      if (del) {
        e.stopPropagation();
        if (this.store.project.floors.length <= 1) return this.toast('В проекте должен остаться хотя бы один этаж.', 'warn');
        if (confirm(`Удалить «${this.store.project.floors.find((f) => f.id === del.dataset.floorDel)?.name}» и всё на этом этаже?`)) {
          this.store.removeFloor(del.dataset.floorDel);
          this.actions.recalculateAll();
        }
        return;
      }
      const row = e.target.closest('[data-floor-id]');
      if (!row) return;
      this.store.setFloor(row.dataset.floorId);
      this.editor.fit();
      this.actions.recalculateAll();
    });
  }

  bindApList() {
    $('#btn-add-ap').addEventListener('click', () => {
      const floor = this.store.floor;
      const ap = this.store.addAp(floor.bounds.w / 2, floor.bounds.h / 2, this.store.ui.activePresetId);
      this.store.setTool('select');
      this.editor.focusOn(ap, Math.max(this.editor.view.scale, 34));
      this.actions.recalculateAll();
    });
    $('#ap-list').addEventListener('click', (e) => {
      const toggle = e.target.closest('[data-ap-toggle]');
      if (toggle) {
        e.stopPropagation();
        const ap = this.store.floor.aps.find((a) => a.id === toggle.dataset.apToggle);
        if (!ap) return;
        this.store.commit('Переключить AP', () => { ap.enabled = !ap.enabled; });
        this.actions.recalculateAll();
        return;
      }
      const row = e.target.closest('[data-ap-id]');
      if (!row) return;
      const ap = this.store.floor.aps.find((a) => a.id === row.dataset.apId);
      if (!ap) return;
      this.store.setTool('select');
      this.store.select('ap', ap.id);
      this.editor.focusOn(ap, Math.max(this.editor.view.scale, 34));
    });
  }

  bindPresets() {
    $('#preset-search').addEventListener('input', (e) => {
      this.presetFilter.search = e.target.value.trim().toLowerCase();
      this.renderPresets();
    });
    $('#vendor-chips').addEventListener('click', (e) => {
      const chip = e.target.closest('[data-vendor]');
      if (!chip) return;
      this.presetFilter.vendor = chip.dataset.vendor;
      this.renderPresets();
    });
    $('#preset-category').addEventListener('change', (e) => {
      this.presetFilter.category = e.target.value;
      this.renderPresets();
    });
    const standardSelect = $('#preset-standard');
    standardSelect?.addEventListener('change', (e) => {
      this.presetFilter.standard = e.target.value;
      this.renderPresets();
    });
    $('#preset-list').addEventListener('click', (e) => {
      const add = e.target.closest('[data-preset-add]');
      const card = e.target.closest('[data-preset-id]');
      if (!card) return;
      const preset = presetById(card.dataset.presetId);
      this.store.ui.activePresetId = preset.id;
      this.store.setTool('ap');
      if (add) {
        const center = {
          x: -this.editor.view.ox / this.editor.view.scale + this.editor.canvas.clientWidth / 2 / this.editor.view.scale,
          y: -this.editor.view.oy / this.editor.view.scale + this.editor.canvas.clientHeight / 2 / this.editor.view.scale,
        };
        const floor = this.store.floor;
        const ap = this.store.addAp(
          Math.min(Math.max(center.x, 1), floor.bounds.w - 1),
          Math.min(Math.max(center.y, 1), floor.bounds.h - 1),
          preset.id,
        );
        this.store.select('ap', ap.id);
        this.actions.recalculateAll();
        this.toast(`${preset.vendor} ${preset.model} установлена`, 'good');
      }
      document.querySelectorAll('.preset-card').forEach((node) => {
        node.classList.toggle('is-active', node.dataset.presetId === preset.id);
      });
      this.updateHints();
      this.actions.recalculateFast();
    });
  }

  bindMisc() {
    $('#zoom-in').addEventListener('click', () => this.zoomBy(1.25));
    $('#zoom-out').addEventListener('click', () => this.zoomBy(0.8));
    $('#zoom-fit').addEventListener('click', () => this.editor.fit());
    $('#btn-legend-collapse').addEventListener('click', () => {
      $('#legend').classList.toggle('is-collapsed');
    });
    window.addEventListener('resize', () => this.updateProbePosition());
  }

  zoomBy(factor) {
    const v = this.editor.view;
    const cx = this.editor.usableWidth / 2;
    const cy = this.editor.canvas.clientHeight / 2;
    const next = Math.min(260, Math.max(3, v.scale * factor));
    const k = next / v.scale;
    v.ox = cx - (cx - v.ox) * k;
    v.oy = cy - (cy - v.oy) * k;
    v.scale = next;
    this.editor.requestRender();
    this.renderStatus();
  }

  bindLegend() {
    // nothing dynamic here yet
  }

  /* ---------------------------------------------------------------- render */
  renderAll() {
    this.renderProjectHeader();
    this.renderPredictionSelect();
    this.renderTools();
    this.renderFloors();
    this.renderLayerToggles();
    this.renderApList();
    this.renderPresets();
    this.renderInspector();
    this.renderLegend();
    this.renderStatus();
    this.updateHints();
    this.renderStageBadge();
    this.editor.requestRender();
  }

  renderProjectHeader() {
    const name = this.store.project.meta.name;
    const input = $('#project-name');
    if (document.activeElement !== input) input.value = name;
    document.title = `${name} · OpenRF Planner`;
  }

  renderPredictionSelect() {
    const current = this.store.settings.prediction;
    const select = $('#prediction-select');
    select.innerHTML = PREDICTION_LIST.map((p) => `<option value="${p.id}" ${p.id === current ? 'selected' : ''}>${escapeHtml(p.label)}</option>`).join('');
  }

  renderTools() {
    const tool = this.store.ui.tool;
    $$('.tool[data-tool]').forEach((btn) => btn.classList.toggle('is-active', btn.dataset.tool === tool));
  }

  renderFloors() {
    const { floors, activeFloorId } = this.store.project;
    $('#floor-list').innerHTML = floors.map((floor, i) => `
      <div class="floor-row ${floor.id === activeFloorId ? 'is-active' : ''}" data-floor-id="${floor.id}">
        <div class="floor-icon">${i + 1}</div>
        <div class="floor-info">
          <div class="floor-name">${escapeHtml(floor.name)}</div>
          <div class="floor-meta">${floor.aps.length} AP · ${(floor.elevation ?? 0).toFixed(1)} м</div>
        </div>
        <button class="icon-btn tiny floor-del" data-floor-del="${floor.id}" title="Удалить этаж">${icon('trash')}</button>
      </div>`).join('');
  }

  renderLayerToggles() {
    const s = this.store.settings;
    $('#layer-toggles').innerHTML = LAYER_TOGGLES.map((layer) => `
      <label class="toggle">
        <input type="checkbox" data-layer="${layer.key}" ${s[layer.key] ? 'checked' : ''}>
        <i class="switch"></i>
        <span>${layer.label}</span>
      </label>`).join('');
    $$('#layer-toggles input').forEach((input) => input.addEventListener('change', () => {
      this.store.commit('Переключить слой', () => {
        this.store.settings[input.dataset.layer] = input.checked;
      });
      this.editor.requestRender();
    }));
  }

  apStats(apId) {
    const result = this.heatmap?.result;
    if (!result || result.floorId !== this.store.floor.id) return null;
    const index = result.aps.findIndex((a) => a.id === apId);
    if (index < 0) return null;
    return result.stats.perAp[index] ?? null;
  }

  renderApList() {
    const aps = this.store.floor.aps;
    $('#ap-count').textContent = aps.length;
    const selection = this.store.selection;
    if (!aps.length) {
      $('#ap-list').innerHTML = `<div class="empty-state">Точек доступа пока нет.<br><span class="small">Выберите устройство в каталоге AP и кликните по плану.</span></div>`;
      return;
    }
    $('#ap-list').innerHTML = aps.map((ap) => {
      const preset = presetById(ap.presetId);
      const stats = this.apStats(ap.id);
      const signal = stats ? `${formatDb(stats.avgRssi, 0)} dBm` : '—';
      return `
        <div class="ap-row ${selection?.kind === 'ap' && selection.id === ap.id ? 'is-selected' : ''} ${ap.enabled ? '' : 'is-off'}" data-ap-id="${ap.id}">
          <i class="ap-dot" style="background:${ap.color}"></i>
          <div class="ap-main">
            <div class="ap-name">${escapeHtml(ap.name)} <span class="tag">${escapeHtml(preset?.standard ?? '')}</span></div>
            <div class="ap-model">${escapeHtml(preset?.vendor ?? '')} ${escapeHtml(preset?.model ?? '')}</div>
          </div>
          <div class="ap-meta">
            <span class="ap-ch">${ap.band} · кан. ${ap.channel}</span>
            <span class="ap-signal">${signal}</span>
          </div>
          <button class="icon-btn tiny" data-ap-toggle="${ap.id}" title="${ap.enabled ? 'Отключить' : 'Включить'}">${icon(ap.enabled ? 'eye' : 'eye-off')}</button>
        </div>`;
    }).join('');
  }

  renderPresets() {
    $('#preset-count-badge').textContent = AP_PRESETS.length;
    const listEl = $('#preset-list');
    const keepScroll = listEl.scrollTop;
    const chipsEl = $('#vendor-chips');
    const keepChipsScroll = chipsEl.scrollLeft;
    const search = this.presetFilter.search;
    const vendors = ['All', ...VENDORS.map((v) => v.name)];
    const vendorChips = $('#vendor-chips');
    if (!vendorChips.dataset.ready) {
      vendorChips.dataset.ready = '1';
      $('#preset-category').innerHTML = `<option value="all">Все типы</option>` +
        Object.entries(CATEGORIES).map(([id, c]) => `<option value="${id}">${c.label}</option>`).join('');
      const toolbar = document.querySelector('.preset-meta-row');
      if (toolbar && !$('#preset-standard')) {
        const select = document.createElement('select');
        select.id = 'preset-standard';
        select.innerHTML = ['all', 'Wi-Fi 7', 'Wi-Fi 6E', 'Wi-Fi 6', 'Wi-Fi 5']
          .map((s) => `<option value="${s}">${s === 'all' ? 'Все стандарты' : s}</option>`).join('');
        toolbar.append(select);
        select.addEventListener('change', (e) => {
          this.presetFilter.standard = e.target.value;
          this.renderPresets();
        });
      }
    }
    vendorChips.innerHTML = vendors.map((v) => `
      <button class="chip ${this.presetFilter.vendor === v ? 'is-active' : ''}" data-vendor="${escapeHtml(v)}">
        ${v === 'All' ? 'Все производители' : escapeHtml(v)}
      </button>`).join('');

    const activeId = this.store.ui.activePresetId;
    const list = AP_PRESETS.filter((p) => {
      if (this.presetFilter.vendor !== 'All' && p.vendor !== this.presetFilter.vendor) return false;
      if (this.presetFilter.category !== 'all' && p.category !== this.presetFilter.category) return false;
      if (this.presetFilter.standard !== 'all' && p.standard !== this.presetFilter.standard) return false;
      if (search) {
        const norm = (value) => String(value).toLowerCase().replace(/[^a-z0-9]+/g, '');
        const hay = `${p.vendor} ${p.model} ${p.standard} ${Object.keys(p.bands).join(' ')} ${p.category}`;
        if (!norm(hay).includes(norm(search))) return false;
      }
      return true;
    });
    $('#preset-result-count').textContent = `${list.length} из ${AP_PRESETS.length} устройств`;
    if (!list.length) {
      listEl.innerHTML = `<div class="preset-empty">Ничего не найдено. Попробуйте «Wi-Fi 7», производителя или «уличная».</div>`;
      listEl.scrollTop = keepScroll;
      return;
    }
    listEl.innerHTML = list.map((p) => {
      const accent = VENDOR_ACCENTS[p.vendor] ?? '#64748b';
      const bands = Object.keys(p.bands).sort().join(' · ') + ' ГГц';
      const maxStreams = Math.max(...Object.values(p.bands).map((b) => b[0]));
      const maxEirp = Math.max(...Object.values(p.bands).map((b) => b[1]));
      return `
        <div class="preset-card ${p.id === activeId ? 'is-active' : ''}" data-preset-id="${p.id}" style="--vendor:${accent}">
          <div class="preset-body">
            <div class="preset-vendor">${escapeHtml(p.vendor)}</div>
            <div class="preset-model">${escapeHtml(p.model)}</div>
            <div class="preset-specs">
              <span class="std">${p.standard}</span>
              <span>${bands}</span>
              <span>${maxStreams}×${maxStreams}</span>
              <span>EIRP ${maxEirp}</span>
            </div>
          </div>
          <button class="preset-add" data-preset-add="${p.id}" title="Добавить в центр экрана">${icon('plus')}</button>
        </div>`;
    }).join('');
    listEl.scrollTop = keepScroll;
    chipsEl.scrollLeft = keepChipsScroll;
  }

  /* -------------------------------------------------------------- inspector */
  bindInspector() {
    const body = $('#inspector-body');
    body.addEventListener('input', (e) => this.inspectorInput(e, true));
    body.addEventListener('change', (e) => this.inspectorInput(e, false));
    body.addEventListener('change', (e) => {
      const input = e.target.closest('[data-survey-upload]');
      if (input) this.importSurveyFile(input);
    });
    body.addEventListener('click', (e) => {
      const action = e.target.closest('[data-action]');
      if (action) { this.inspectorAction(action.dataset.action, action); return; }
      const upload = e.target.closest('[data-plan-upload]');
      if (upload) {
        const input = document.createElement('input');
        input.type = 'file';
        input.accept = 'image/*';
        input.addEventListener('change', () => {
          const file = input.files?.[0];
          if (!file) return;
          const reader = new FileReader();
          reader.onload = () => {
            this.store.commit('Загрузить план этажа', () => {
              const floor = this.store.floor;
              floor.plan = { ...floor.plan, image: reader.result, x: 0, y: 0, w: floor.bounds.w, h: floor.bounds.h };
            });
            this.toast('Изображение плана этажа загружено', 'good');
            this.renderInspector();
            this.editor.requestRender();
          };
          reader.readAsDataURL(file);
        });
        input.click();
      }
    });
  }

  inspectorInput(event, isLive) {
    const field = event.target.closest('[data-field]');
    if (!field) return;
    this.applyInspectorField(field, isLive);
  }

  applyInspectorField(field, isLive) {
    const kind = field.dataset.kind;
    const id = field.dataset.id;
    const name = field.dataset.field;
    const type = field.dataset.type ?? field.type;
    let value;
    if (type === 'checkbox') value = field.checked;
    else if (type === 'number' || type === 'range') value = parseFloat(field.value);
    else value = field.value;

    if (Number.isNaN(value)) return;
    const key = `${kind}:${id}:${name}`;
    if (this._liveField !== key) {
      this.store.checkpoint(`Изменить ${name}`);
      this._liveField = isLive ? key : null;
    }

    const prev = this.getFieldTarget(kind, id);
    if (!prev) return;

    if (kind === 'ap' && name === 'band') {
      const preset = presetById(prev.presetId);
      const band = bandOf(value);
      prev.band = value;
      prev.channel = band.defaultChannel;
      prev.width = band.defaultWidth;
      prev.streams = preset.bands[value]?.[0] ?? prev.streams;
      prev.txPower = defaultTxPower(preset, value);
    } else if (kind === 'ap' && name === 'preset') {
      // not exposed in UI, kept for completeness
    } else {
      prev[name] = value;
    }

    if (name === 'w' || name === 'h') {
      const floor = this.store.floor;
      const b = floor.bounds;
      floor.bounds = { w: Math.max(4, Math.min(400, Number(name === 'w' ? value : b.w))), h: Math.max(4, Math.min(400, Number(name === 'h' ? value : b.h))) };
      if (!floor.plan.image) floor.plan = { ...floor.plan, w: floor.bounds.w, h: floor.bounds.h };
    }
    if (kind === 'settings' && (name === 'autoCalc' || name === 'palette' || name === 'opacity' || name === 'resolution')) {
      // handled by main through change events
    }
    if (name === 'planOpacity') {
      this.store.floor.plan.opacity = value;
    }

    if (isLive) {
      this.store.touch('preview');
      const label = field.closest('.field')?.querySelector('.value');
      if (label) label.textContent = this.describeFieldValue(kind, name, value);
      this.editor.requestRender();
    } else {
      this._liveField = null;
      this.store.endEdit();
      this.afterFieldChange(kind, name);
    }
  }

  getFieldTarget(kind, id) {
    if (kind === 'ap') return this.store.floor.aps.find((a) => a.id === id);
    if (kind === 'wall') return this.store.floor.walls.find((w) => w.id === id);
    if (kind === 'zone') return this.store.floor.zones.find((z) => z.id === id);
    if (kind === 'ref') return this.store.floor.refPoints.find((r) => r.id === id);
    if (kind === 'floor') return this.store.floor;
    if (kind === 'settings') return this.store.settings;
    if (kind === 'project') return this.store.project.meta;
    return null;
  }

  describeFieldValue(kind, name, value) {
    if (name === 'opacity' || name === 'planOpacity') return `${Math.round(value * 100)}%`;
    if (name === 'txPower' || name === 'antennaGain' || name === 'noiseFigure' || name === 'floorLossDb' || name === 'cableLossDb') return `${value} dB`;
    if (name === 'resolution') return `${value} м`;
    if (name === 'thresholdDbm' || name === 'serverThresholdDbm') return `${value} dBm`;
    if (name === 'azimuthDeg') return `${Math.round(value)}°`;
    if (name === 'wanMbps' || name === 'uplinkMbps') return formatMbps(value);
    if (name === 'calibrationDb') return `${value > 0 ? '+' : ''}${value} dB`;
    if (name === 'maxRangeM') return `${value} м`;
    return String(value);
  }

  afterFieldChange(kind, name) {
    if (kind === 'ap' && ['band', 'channel', 'width', 'txPower', 'streams', 'antennaGain', 'enabled', 'uplinkMbps', 'antennaPattern', 'azimuthDeg', 'beamwidthDeg', 'standard'].includes(name)) {
      this.actions.recalculateAll();
      this.renderApList();
    }
    if (kind === 'wall' || kind === 'zone') this.actions.recalculateAll();
    if (kind === 'floor' && ['w', 'h'].includes(name)) this.actions.recalculateAll();
    if (kind === 'settings') {
      const heavy = ['environment', 'floorLossDb', 'noiseFigure', 'resolution', 'maxRangeM', 'serverThresholdDbm', 'thresholdDbm', 'cableLossDb', 'wanMbps', 'wanRttMs', 'calibrationDb'];
      if (heavy.includes(name)) this.actions.recalculateAll();
      else if (name === 'palette') this.actions.recalculateFast();
    }
    this.renderInspector();
    this.renderLegend();
    this.renderStatus();
    this.editor.requestRender();
  }

  inspectorAction(action, node) {
    const sel = this.store.selection;
    if (action === 'set-color') {
      const ap = sel?.kind === 'ap' ? this.store.floor.aps.find((a) => a.id === sel.id) : null;
      if (!ap) return;
      const color = node.dataset.color;
      this.store.commit('Изменить цвет AP', () => { ap.color = color; });
      this.renderApList();
      this.renderInspector();
      this.renderLegend();
      this.editor.requestRender();
      return;
    }
    if (action === 'delete' && sel) {
      this.store.removeObject(sel.kind, sel.id);
      this.actions.recalculateAll();
      this.toast('Объект удалён');
    } else if (action === 'duplicate' && sel?.kind === 'ap') {
      this.store.duplicateAp(sel.id);
      this.actions.recalculateAll();
    } else if (action === 'fit-plan') {
      this.store.commit('Вписать план', () => {
        const floor = this.store.floor;
        floor.plan = { ...floor.plan, x: 0, y: 0, w: floor.bounds.w, h: floor.bounds.h };
      });
      this.renderInspector();
      this.editor.requestRender();
    } else if (action === 'clear-plan') {
      this.store.commit('Удалить изображение плана', () => {
        this.store.floor.plan = { ...this.store.floor.plan, image: null };
      });
      this.renderInspector();
      this.editor.requestRender();
    } else if (action === 'select-floor-tool') {
      this.store.setTool('select');
    } else if (action === 'add-floor') {
      const floor = this.store.addFloor();
      this.store.setFloor(floor.id);
      this.editor.fit();
      this.actions.recalculateAll();
    } else if (action === 'auto-channels') {
      this.autoAssignChannels();
    } else if (action === 'auto-place') {
      this.autoPlaceAccessPoints();
    } else if (action === 'calibrate-survey') {
      this.calibrateFromSurvey();
    } else if (action === 'clear-survey') {
      this.store.commit('Очистить точки survey', () => { this.store.floor.survey = []; });
      this.renderInspector();
      this.editor.requestRender();
      this.toast('Точки survey удалены');
    } else if (action === 'reset-calibration') {
      this.store.commit('Сбросить калибровку', () => { this.store.settings.calibrationDb = 0; });
      this.actions.recalculateAll();
      this.renderInspector();
      this.toast('Калибровка модели сброшена');
    } else if (action === 'close-inspector') {
      document.body.classList.add('inspector-hidden');
    } else if (action === 'project-details') {
      this.openProjectDialog();
    }
  }

  renderInspector() {
    const sel = this.store.selection;
    const titleEl = $('#inspector-title');
    const eyebrowEl = $('#inspector-eyebrow');
    let title = 'Настройки этажа';
    let eyebrow = 'Проект';
    let html = '';

    if (sel?.kind === 'ap') {
      const ap = this.store.floor.aps.find((a) => a.id === sel.id);
      if (ap) {
        const preset = presetById(ap.presetId);
        title = ap.name;
        eyebrow = 'Точка доступа';
        html = this.apInspector(ap, preset);
      }
    } else if (sel?.kind === 'wall') {
      const wall = this.store.floor.walls.find((w) => w.id === sel.id);
      if (wall) {
        title = 'Стена';
        eyebrow = 'RF-конструкция';
        html = this.wallInspector(wall);
      }
    } else if (sel?.kind === 'zone') {
      const zone = this.store.floor.zones.find((z) => z.id === sel.id);
      if (zone) {
        title = zone.name || 'RF-зона';
        eyebrow = 'RF-зона';
        html = this.zoneInspector(zone);
      }
    } else if (sel?.kind === 'ref') {
      const ref = this.store.floor.refPoints.find((r) => r.id === sel.id);
      if (ref) {
        title = ref.label || 'Референсная точка';
        eyebrow = 'Референс';
        html = this.refInspector(ref);
      }
    }
    if (!html) html = this.floorInspector();

    titleEl.textContent = title;
    eyebrowEl.textContent = eyebrow;
    $('#inspector-body').innerHTML = html;
    this.refreshRanges();
  }

  apInspector(ap, preset) {
    const stats = this.apStats(ap.id);
    const band = bandOf(ap.band);
    const result = this.heatmap?.result;
    const cellArea = result ? result.cell * result.cell : 0.25;
    const accent = VENDOR_ACCENTS[preset?.vendor] ?? '#64748b';
    const channels = band.channels;
    const widths = band.widths;
    const eirp = (ap.txPower + ap.antennaGain - 0.5).toFixed(1);
    const cap = backhaulCapMbps(ap.portMbps ?? 1000, this.store.settings.wanMbps, ap.uplinkMbps ?? 0);
    return `
      <div class="device-hero">
        <div class="device-mark" style="background:${accent}">${escapeHtml((preset?.vendor ?? 'AP').slice(0, 2).toUpperCase())}</div>
        <div>
          <b>${escapeHtml(preset?.model ?? 'Своя AP')}</b>
          <span>${escapeHtml(preset?.vendor ?? '')} · ${escapeHtml(preset?.standard ?? '')} · ${escapeHtml(CATEGORIES[preset?.category]?.label ?? '')}</span>
          <div class="pill-row">
            <span class="tag accent">${ap.band} ГГц</span>
            <span class="tag">${ap.streams}×${ap.streams}</span>
            <span class="tag">${preset?.portMbps >= 1000 ? `${preset.portMbps / 1000} GbE` : `${preset?.portMbps} MbE`}</span>
            <span class="tag">${ap.antennaPattern === 'directional' ? `Сектор ${ap.beamwidthDeg}°` : 'Всенаправл.'}</span>
            <span class="tag">${formatMbps(cap)} backhaul</span>
          </div>
        </div>
      </div>

      <div class="stat-grid" style="margin-bottom:14px">
        <div class="stat"><span>Площадь покрытия</span><b>${stats ? (stats.cells * cellArea).toFixed(1) : '—'} м²</b></div>
        <div class="stat"><span>Средний RSSI</span><b>${stats ? `${stats.avgRssi.toFixed(1)} dBm` : '—'}</b></div>
        <div class="stat"><span>EIRP</span><b>${eirp} dBm</b></div>
        <div class="stat"><span>Лимит backhaul</span><b>${formatMbps(cap)}</b></div>
      </div>

      <div class="form-section">
        <h3>Идентификация</h3>
        <div class="field"><label>Имя</label>
          <input class="input" data-kind="ap" data-id="${ap.id}" data-field="name" value="${escapeHtml(ap.name)}">
        </div>
        <div class="field"><label>SSID</label>
          <input class="input" data-kind="ap" data-id="${ap.id}" data-field="ssid" value="${escapeHtml(ap.ssid)}">
        </div>
        <label class="toggle" style="margin-top:4px">
          <input type="checkbox" data-kind="ap" data-id="${ap.id}" data-field="enabled" data-type="checkbox" ${ap.enabled ? 'checked' : ''}>
          <i class="switch"></i><span>Участвует в расчёте</span>
        </label>
      </div>

      <div class="form-section">
        <h3>Радио</h3>
        <div class="row2">
          <div class="field"><label>Диапазон</label>
            <select class="select" data-kind="ap" data-id="${ap.id}" data-field="band">
              ${Object.keys(BANDS).map((b) => `<option value="${b}" ${ap.band === b ? 'selected' : ''}>${BANDS[b].label}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Канал</label>
            <select class="select" data-kind="ap" data-id="${ap.id}" data-field="channel">
              ${channels.map((ch) => `<option value="${ch}" ${Number(ap.channel) === ch ? 'selected' : ''}>${ch} · ${channelFrequency(ap.band, ch)} МГц</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field"><label>Ширина канала <span class="value">${ap.width} МГц</span></label>
          <select class="select" data-kind="ap" data-id="${ap.id}" data-field="width">
            ${widths.map((w) => `<option value="${w}" ${Number(ap.width) === w ? 'selected' : ''}>${w} МГц</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>Стандарт Wi-Fi</label>
          <select class="select" data-kind="ap" data-id="${ap.id}" data-field="standard">
            ${['Wi-Fi 5', 'Wi-Fi 6', 'Wi-Fi 6E', 'Wi-Fi 7'].map((std) => `<option value="${std}" ${ap.standard === std ? 'selected' : ''}>${std}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Мощность TX <span class="value">${Number(ap.txPower).toFixed(1)} dBm</span></label>
          <div class="range-row">
            <input type="range" min="0" max="30" step="0.5" value="${ap.txPower}" data-kind="ap" data-id="${ap.id}" data-field="txPower" data-type="range" data-live="1">
          </div>
        </div>
        <div class="field">
          <label>Усиление антенны <span class="value">${Number(ap.antennaGain).toFixed(1)} dBi</span></label>
          <div class="range-row">
            <input type="range" min="0" max="15" step="0.5" value="${ap.antennaGain}" data-kind="ap" data-id="${ap.id}" data-field="antennaGain" data-type="range" data-live="1">
          </div>
        </div>
        <div class="row2">
          <div class="field"><label>Потоки MIMO</label>
            <select class="select" data-kind="ap" data-id="${ap.id}" data-field="streams">
              ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${Number(ap.streams) === n ? 'selected' : ''}>${n}×${n}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Высота монтажа</label>
            <input class="input" type="number" min="0" max="30" step="0.1" value="${ap.heightM ?? 2.8}" data-kind="ap" data-id="${ap.id}" data-field="heightM" data-type="number">
          </div>
        </div>
        <div class="row2">
          <div class="field"><label>Диаграмма антенны</label>
            <select class="select" data-kind="ap" data-id="${ap.id}" data-field="antennaPattern">
              <option value="omni" ${ap.antennaPattern !== 'directional' ? 'selected' : ''}>Всенаправленная</option>
              <option value="directional" ${ap.antennaPattern === 'directional' ? 'selected' : ''}>Направленная / сектор</option>
            </select>
          </div>
          <div class="field"><label>Backhaul до шлюза</label>
            <select class="select" data-kind="ap" data-id="${ap.id}" data-field="uplinkMbps">
              <option value="0" ${!Number(ap.uplinkMbps) ? 'selected' : ''}>Авто — WAN ${formatMbps(this.store.settings.wanMbps)}</option>
              ${[100, 300, 500, 1000, 2500, 5000, 10000].map((m) => `<option value="${m}" ${Number(ap.uplinkMbps) === m ? 'selected' : ''}>${formatMbps(m)}</option>`).join('')}
            </select>
          </div>
        </div>
        ${ap.antennaPattern === 'directional' ? `
        <div class="row2">
          <div class="field"><label>Азимут <span class="value">${Math.round(ap.azimuthDeg ?? 0)}°</span></label>
            <input type="range" min="0" max="359" step="1" value="${ap.azimuthDeg ?? 0}" data-kind="ap" data-id="${ap.id}" data-field="azimuthDeg" data-type="range" data-live="1">
          </div>
          <div class="field"><label>Ширина луча</label>
            <select class="select" data-kind="ap" data-id="${ap.id}" data-field="beamwidthDeg">
              ${[30, 45, 60, 90, 120].map((b) => `<option value="${b}" ${Number(ap.beamwidthDeg) === b ? 'selected' : ''}>${b}°</option>`).join('')}
            </select>
          </div>
        </div>
        <p class="hint-text">Сектор: 0 дБ по оси, −3 дБ на краю луча и до −22 дБ сзади. Азимут 0° направлен на восток, по часовой стрелке.</p>` : ''}
        <p class="hint-text">Итоговая скорость ограничена радиолинком, портом AP, WAN проекта и дополнительным backhaul.</p>
        <div class="field"><label>Цвет маркера</label>
          <div class="inline-actions">
            ${AP_COLORS.map((c) => `<button class="mini-btn" style="background:${c};border-color:${ap.color === c ? '#fff' : 'transparent'}" data-action="set-color" data-color="${c}" title="${c}"></button>`).join('')}
          </div>
        </div>
        <p class="hint-text">EIRP = мощность TX + усиление антенны − 0.5 дБ кабельных потерь. Не превышайте регуляторный лимит (20 dBm в ЕС, 30 dBm по FCC).</p>
      </div>

      <div class="form-section">
        <div class="inline-actions">
          <button class="btn-sm primary" data-action="duplicate">${icon('copy')}Дублировать</button>
          <button class="btn-sm danger" data-action="delete">${icon('trash')}Удалить</button>
        </div>
      </div>`;
  }

  wallInspector(wall) {
    const mat = wallMaterial(wall.materialId);
    const length = Math.hypot(wall.b.x - wall.a.x, wall.b.y - wall.a.y);
    const band = this.store.settings.prediction === 'secondary' ? '5' : '5';
    return `
      <div class="form-section">
        <h3>Стена</h3>
        <div class="field"><label>Материал</label>
          <select class="select" data-kind="wall" data-id="${wall.id}" data-field="materialId">
            ${WALL_MATERIALS.map((m) => `<option value="${m.id}" ${wall.materialId === m.id ? 'selected' : ''}>${m.name}</option>`).join('')}
          </select>
        </div>
        <div class="row2">
          <div class="field"><label>Толщина, м</label>
            <input class="input" type="number" min="0.01" max="2" step="0.01" value="${wall.thickness ?? mat.thickness}" data-kind="wall" data-id="${wall.id}" data-field="thickness" data-type="number">
          </div>
          <div class="field"><label>Длина</label>
            <input class="input" value="${length.toFixed(2)} м" disabled>
          </div>
        </div>
        <div class="stat-grid">
          <div class="stat"><span>Потери 2,4 ГГц</span><b>${mat.loss['2.4']} dB</b></div>
          <div class="stat"><span>Потери 5 ГГц</span><b>${mat.loss['5']} dB</b></div>
          <div class="stat"><span>Потери 6 ГГц</span><b>${mat.loss['6']} dB</b></div>
          <div class="stat"><span>Тип</span><b class="small">${mat.name.split(' ')[0]}</b></div>
        </div>
        <p class="hint-text">При каждом пересечении стены сигнал теряет затухание материала. Укоротите стены или используйте деревянные двери, чтобы смоделировать проёмы.</p>
      </div>
      <div class="form-section">
        <button class="btn-sm danger" data-action="delete">${icon('trash')}Удалить стену</button>
      </div>`;
  }

  zoneInspector(zone) {
    const type = zoneType(zone.type);
    return `
      <div class="form-section">
        <h3>RF-зона</h3>
        <div class="field"><label>Название</label>
          <input class="input" data-kind="zone" data-id="${zone.id}" data-field="name" value="${escapeHtml(zone.name)}">
        </div>
        <div class="field"><label>Тип зоны</label>
          <select class="select" data-kind="zone" data-id="${zone.id}" data-field="type">
            ${ZONE_TYPES.map((z) => `<option value="${z.id}" ${zone.type === z.id ? 'selected' : ''}>${z.name}</option>`).join('')}
          </select>
        </div>
        <div class="stat-grid">
          <div class="stat"><span>Потери 2,4 ГГц</span><b>${type.loss['2.4']} dB</b></div>
          <div class="stat"><span>Потери 5 ГГц</span><b>${type.loss['5']} dB</b></div>
          <div class="stat"><span>Потери 6 ГГц</span><b>${type.loss['6']} dB</b></div>
          <div class="stat"><span>Вершины</span><b>${zone.points.length}</b></div>
        </div>
        <p class="hint-text">Потери зоны применяются при входе сигнала в зону снаружи, поверх затухания стен.</p>
      </div>
      <div class="form-section">
        <button class="btn-sm danger" data-action="delete">${icon('trash')}Удалить зону</button>
      </div>`;
  }

  refInspector(ref) {
    return `
      <div class="form-section">
        <h3>Референсная точка</h3>
        <div class="field"><label>Подпись</label>
          <input class="input" data-kind="ref" data-id="${ref.id}" data-field="label" value="${escapeHtml(ref.label)}">
        </div>
        <div class="row2">
          <div class="field"><label>X, м</label>
            <input class="input" type="number" step="0.1" value="${ref.x.toFixed(2)}" data-kind="ref" data-id="${ref.id}" data-field="x" data-type="number">
          </div>
          <div class="field"><label>Y, м</label>
            <input class="input" type="number" step="0.1" value="${ref.y.toFixed(2)}" data-kind="ref" data-id="${ref.id}" data-field="y" data-type="number">
          </div>
        </div>
        <p class="hint-text">Референсные точки удобны для рабочих мест, столов, камер и принтеров.</p>
      </div>
      <div class="form-section">
        <button class="btn-sm danger" data-action="delete">${icon('trash')}Удалить точку</button>
      </div>`;
  }

  floorInspector() {
    const floor = this.store.floor;
    const s = this.store.settings;
    const band = '5';
    return `
      <div class="form-section">
        <h3>Этаж</h3>
        <div class="field"><label>Название</label>
          <input class="input" data-kind="floor" data-field="name" value="${escapeHtml(floor.name)}">
        </div>
        <div class="row2">
          <div class="field"><label>Высота, м</label>
            <input class="input" type="number" step="0.1" value="${floor.elevation ?? 0}" data-kind="floor" data-field="elevation" data-type="number">
          </div>
          <div class="field"><label>Площадь</label>
            <input class="input" value="${(floor.bounds.w * floor.bounds.h).toFixed(0)} м²" disabled>
          </div>
        </div>
        <div class="row2">
          <div class="field"><label>Ширина, м</label>
            <input class="input" type="number" min="4" max="400" step="0.5" value="${floor.bounds.w}" data-kind="floor" data-field="w" data-type="number">
          </div>
          <div class="field"><label>Глубина, м</label>
            <input class="input" type="number" min="4" max="400" step="0.5" value="${floor.bounds.h}" data-kind="floor" data-field="h" data-type="number">
          </div>
        </div>
      </div>

      <div class="form-section">
        <h3>План-основа</h3>
        ${floor.plan.image ? `
          <img class="plan-preview" src="${floor.plan.image}" alt="План этажа">
          <div class="field">
            <label>Прозрачность изображения <span class="value">${Math.round((floor.plan.opacity ?? 0.55) * 100)}%</span></label>
            <input type="range" min="0.1" max="1" step="0.05" value="${floor.plan.opacity ?? 0.55}" data-kind="floor" data-field="planOpacity" data-type="range" data-live="1">
          </div>
          <div class="inline-actions">
            <button class="btn-sm" data-action="fit-plan">${icon('fit')}Вписать в этаж</button>
            <button class="btn-sm danger" data-action="clear-plan">${icon('trash')}Удалить</button>
          </div>` : `
          <div class="plan-drop" data-plan-upload>
            ${icon('image')}
            <div><b>Загрузить план этажа</b></div>
            <div>Чертёж PNG / JPG, подложка под вашими стенами</div>
          </div>`}
      </div>

      <div class="form-section">
        <h3>Модель распространения</h3>
        <div class="field"><label>Среда</label>
          <select class="select" data-kind="settings" data-field="environment">
            ${Object.values(ENVIRONMENTS).map((e) => `<option value="${e.id}" ${s.environment === e.id ? 'selected' : ''}>${e.label} — n=${e.n[band]}</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Потери между этажами <span class="value">${s.floorLossDb} dB</span></label>
          <input type="range" min="5" max="35" step="1" value="${s.floorLossDb}" data-kind="settings" data-field="floorLossDb" data-type="range" data-live="1">
        </div>
        <div class="row2">
          <div class="field"><label>Коэффициент шума</label>
            <input class="input" type="number" min="0" max="20" step="0.5" value="${s.noiseFigure}" data-kind="settings" data-field="noiseFigure" data-type="number">
          </div>
          <div class="field"><label>Потери в кабеле</label>
            <input class="input" type="number" min="0" max="5" step="0.1" value="${s.cableLossDb}" data-kind="settings" data-field="cableLossDb" data-type="number">
          </div>
        </div>
        <p class="hint-text">ITU-R P.1238: 20·log₁₀f + 10·n·log₁₀d + Lf − 28, плюс затухание стен, зон и перекрытий.</p>
      </div>

      <div class="form-section">
        <h3>Survey и калибровка</h3>
        <p class="hint-text">${floor.survey.length
          ? `${floor.survey.length} измеренн${floor.survey.length === 1 ? 'ая точка' : 'ых точек'} на этом этаже. ${this.surveySummary(floor)}`
          : 'Импортируйте RSSI-замеры walk-test, чтобы сравнить модель с реальностью.'}</p>
        <div class="inline-actions">
          <label class="btn-sm file-btn">${icon('folder')}Импорт CSV
            <input type="file" accept=".csv,.txt" data-survey-upload hidden>
          </label>
          ${floor.survey.length ? `
            <button class="btn-sm primary" data-action="calibrate-survey">${icon('fit')}Калибровать модель</button>
            <button class="btn-sm danger" data-action="clear-survey">${icon('trash')}Очистить</button>` : ''}
          ${Number(s.calibrationDb) ? `<button class="btn-sm" data-action="reset-calibration">Сбросить ${s.calibrationDb > 0 ? '+' : ''}${s.calibrationDb} dB</button>` : ''}
        </div>
        <p class="hint-text">Колонки CSV: <b>x,y,rssi</b> (метры, dBm), необязательная подпись. Строки заголовка игнорируются. Калибровка сдвигает прогноз на среднюю невязку измерений.</p>
      </div>

      <div class="form-section">
        <h3>Сеть</h3>
        <div class="field"><label>Скорость интернета / WAN</label>
          <select class="select" data-kind="settings" data-field="wanMbps">
            ${[50, 100, 200, 300, 500, 1000, 2500, 5000, 10000].map((m) => `<option value="${m}" ${Number(s.wanMbps) === m ? 'selected' : ''}>${formatMbps(m)}</option>`).join('')}
          </select>
        </div>
        <div class="field"><label>RTT интернета</label>
          <select class="select" data-kind="settings" data-field="wanRttMs">
            ${[5, 10, 20, 30, 40, 60, 80, 100].map((ms) => `<option value="${ms}" ${Number(s.wanRttMs) === ms ? 'selected' : ''}>${ms} мс</option>`).join('')}
          </select>
        </div>
        <div class="field">
          <label>Калибровка модели <span class="value">${s.calibrationDb > 0 ? '+' : ''}${s.calibrationDb} dB</span></label>
          <input type="range" min="-20" max="20" step="0.5" value="${s.calibrationDb ?? 0}" data-kind="settings" data-field="calibrationDb" data-type="range" data-live="1">
        </div>
        <p class="hint-text">Скорость WAN ограничивает расчётную пропускную способность каждой AP с автоматическим backhaul. Укажите backhaul для отдельной AP, чтобы смоделировать медленный mesh или проводной аплинк.</p>
      </div>

      <div class="form-section">
        <h3>Прогноз</h3>
        <div class="row2">
          <div class="field"><label>Сетка, м</label>
            <select class="select" data-kind="settings" data-field="resolution">
              ${[0.25, 0.5, 1, 2].map((r) => `<option value="${r}" ${Number(s.resolution) === r ? 'selected' : ''}>${r} м</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Макс. дальность</label>
            <select class="select" data-kind="settings" data-field="maxRangeM">
              ${[50, 70, 90, 120, 160].map((r) => `<option value="${r}" ${Number(s.maxRangeM) === r ? 'selected' : ''}>${r} м</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="field">
          <label>Порог покрытия <span class="value">${s.thresholdDbm} dBm</span></label>
          <input type="range" min="-90" max="-50" step="1" value="${s.thresholdDbm}" data-kind="settings" data-field="thresholdDbm" data-type="range" data-live="1">
        </div>
        <div class="field">
          <label>Порог роуминга <span class="value">${s.serverThresholdDbm} dBm</span></label>
          <input type="range" min="-90" max="-55" step="1" value="${s.serverThresholdDbm}" data-kind="settings" data-field="serverThresholdDbm" data-type="range" data-live="1">
        </div>
        <label class="toggle">
          <input type="checkbox" data-kind="settings" data-field="autoCalc" data-type="checkbox" ${s.autoCalc ? 'checked' : ''}>
          <i class="switch"></i><span>Пересчитывать автоматически</span>
        </label>
      </div>

      <div class="form-section">
        <h3>Оформление</h3>
        <div class="row2">
          <div class="field"><label>Палитра</label>
            <select class="select" data-kind="settings" data-field="palette">
              ${Object.entries(PALETTES).map(([id, p]) => `<option value="${id}" ${s.palette === id ? 'selected' : ''}>${p.label}</option>`).join('')}
            </select>
          </div>
          <div class="field"><label>Прозрачность теплокарты</label>
            <input class="input" type="number" min="0.2" max="1" step="0.05" value="${s.opacity}" data-kind="settings" data-field="opacity" data-type="number">
          </div>
        </div>
        <div class="inline-actions">
          <button class="btn-sm" data-action="auto-channels">${icon('refresh')}Авто-каналы</button>
          <button class="btn-sm" data-action="auto-place">${icon('plus')}Авто-размещение AP</button>
          <button class="btn-sm" data-action="project-details">${icon('settings')}О проекте</button>
          <button class="btn-sm" data-action="add-floor">${icon('plus')}Добавить этаж</button>
        </div>
      </div>
      <p class="hint-text">Совет: загрузите план этажа, нарисуйте стены, затем расставьте AP из каталога. Все прогнозы обновляются сразу после каждого изменения.</p>`;
  }

  surveySummary(floor) {
    const result = this.heatmap?.result;
    if (!result || result.floorId !== floor.id) return 'Запустите расчёт, чтобы увидеть ошибку модели.';
    const deltas = [];
    for (const point of floor.survey) {
      const sample = this.heatmap.sample(point.x, point.y, 'rssi');
      if (sample?.rssi != null) deltas.push(point.rssi - sample.rssi);
    }
    if (!deltas.length) return 'Ни одна ячейка прогноза не пересекается с точками survey.';
    const mean = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    const mae = deltas.reduce((a, b) => a + Math.abs(b), 0) / deltas.length;
    const rms = Math.sqrt(deltas.reduce((a, b) => a + b * b, 0) / deltas.length);
    return `Средняя ошибка ${mean > 0 ? '+' : ''}${mean.toFixed(1)} dB, MAE ${mae.toFixed(1)} dB, RMS ${rms.toFixed(1)} dB (${deltas.length} точек).`;
  }

  calibrateFromSurvey() {
    const floor = this.store.floor;
    const result = this.heatmap?.result;
    if (!result || result.floorId !== floor.id) {
      this.toast('Сначала рассчитайте покрытие, затем калибруйте.', 'warn');
      return;
    }
    const deltas = [];
    for (const point of floor.survey) {
      const sample = this.heatmap.sample(point.x, point.y, 'rssi');
      if (sample?.rssi != null) deltas.push(point.rssi - sample.rssi);
    }
    if (!deltas.length) {
      this.toast('Точки survey не попадают в зону прогноза.', 'warn');
      return;
    }
    const residual = deltas.reduce((a, b) => a + b, 0) / deltas.length;
    const current = Number(this.store.settings.calibrationDb) || 0;
    const next = Math.max(-20, Math.min(20, Math.round((current + residual) * 2) / 2));
    this.store.commit('Калибровать модель распространения', () => {
      this.store.settings.calibrationDb = next;
    });
    this.actions.recalculateAll();
    this.renderInspector();
    this.toast(`Калибровка модели: ${next > 0 ? '+' : ''}${next} dB`, 'good');
  }

  async importSurveyFile(input) {
    const file = input.files?.[0];
    if (!file) return;
    try {
      const rows = parseSurveyCsv(await file.text());
      if (!rows.length) {
        this.toast('В CSV не найдено корректных строк x,y,rssi.', 'warn');
        return;
      }
      const floor = this.store.floor;
      this.store.commit('Импорт survey CSV', () => {
        floor.survey.push(...rows.map((row) => ({ id: uid('survey'), ...row })));
      });
      this.actions.recalculateAll();
      this.renderInspector();
      this.editor.requestRender();
      this.toast(`Импортировано точек survey: ${rows.length}`, 'good');
    } catch (error) {
      console.error(error);
      this.toast('Не удалось прочитать survey CSV.', 'bad');
    } finally {
      input.value = '';
    }
  }

  autoPlaceAccessPoints() {
    const floor = this.store.floor;
    const preset = presetById(this.store.ui.activePresetId) ?? AP_PRESETS[0];
    const generated = autoPlaceAps(floor, preset, this.store.settings, floor.aps.length + 1);
    if (!generated.length) {
      this.toast('На этом этаже не удалось разместить точки доступа.', 'warn');
      return;
    }
    this.store.commit('Авто-размещение точек доступа', () => {
      floor.aps.push(...generated);
    });
    this.actions.recalculateAll();
    this.renderInspector();
    this.toast(`Размещено ${generated.length} × ${preset.model}. Отмените, чтобы вернуть.`, 'good');
  }

  autoAssignChannels() {    const aps = this.store.floor.aps.filter((ap) => ap.enabled);
    if (!aps.length) {
      this.toast('Сначала разместите хотя бы одну включённую точку доступа.', 'warn');
      return;
    }
    this.store.commit('Авто-назначение каналов', () => {
      const plan = planChannels(this.store.floor.aps);
      for (const ap of this.store.floor.aps) {
        const next = plan.get(ap.id);
        if (next) {
          ap.channel = next.channel;
          ap.width = next.width;
        }
      }
    });
    this.renderApList();
    this.renderInspector();
    this.toast('Каналы перепланированы для текущего этажа', 'good');
  }

  refreshRanges() {
    $$('#inspector-body input[type="range"]').forEach((range) => {
      const min = Number(range.min || 0);
      const max = Number(range.max || 100);
      const val = Number(range.value);
      const pct = ((val - min) / (max - min)) * 100;
      range.style.setProperty('--fill', `${Math.max(0, Math.min(100, pct))}%`);
    });
  }

  /* --------------------------------------------------------------- legend */
  renderLegend() {
    const s = this.store.settings;
    const meta = predictionOf(s.prediction);
    const result = this.heatmap?.result;
    const stats = result?.floorId === this.store.floor.id ? result.stats : null;
    $('#legend-title').textContent = meta.label;
    $('#legend-sub').textContent = meta.categorical ? 'по точке доступа' : `${meta.unit}${meta.unit ? ' · ' : ''}${meta.description}`;
    if (meta.categorical) {
      $('#legend-gradient').style.background = 'linear-gradient(90deg,#38bdf8,#a78bfa,#f472b6,#fbbf24,#34d399,#fb7185)';
      $('#legend-scale').innerHTML = '<span>обслуживающая AP</span><span>цвет = AP</span>';
    } else if (s.prediction === 'servers') {
      $('#legend-gradient').style.background = 'linear-gradient(90deg,#64748b,#38bdf8,#34d399,#facc15,#fb923c,#f43f5e)';
      $('#legend-scale').innerHTML = [0, 1, 2, 3, 4, 5].map((n) => `<span>${n}</span>`).join('');
    } else {
      $('#legend-gradient').style.background = legendGradient(s.palette, meta.reverse);
      $('#legend-scale').innerHTML = `<span>${meta.min}</span><span>${Math.round((meta.min + meta.max) / 2)}</span><span>${meta.max}</span>`;
    }
    if (stats) {
      const coverage = stats.coveredPct;
      $('#legend-stats').innerHTML = `
        <div><span>Покрытие</span><b style="color:${coverage >= 90 ? 'var(--good)' : coverage >= 70 ? 'var(--warn)' : 'var(--bad)'}">${coverage.toFixed(0)}%</b></div>
        <div><span>Средний RSSI</span><b>${stats.avgRssi ? stats.avgRssi.toFixed(0) : '—'}</b></div>
        <div><span>SNR P10</span><b>${stats.snrP10 != null ? stats.snrP10.toFixed(0) : '—'}</b></div>
        <div><span>Средняя скорость</span><b>${stats.avgThroughput ? `${stats.avgThroughput.toFixed(0)}` : '—'}</b></div>
        <div><span>Средний пинг</span><b>${stats.avgLatency != null ? `${stats.avgLatency.toFixed(0)}` : '—'}</b></div>`;
    } else {
      $('#legend-stats').innerHTML = '<div><span>Покрытие</span><b>—</b></div><div><span>Средний RSSI</span><b>—</b></div>';
    }
    const apList = $('#legend-aps');
    if (result && result.floorId === this.store.floor.id) {
      const totalCells = Math.max(1, result.stats.cells);
      const rows = result.aps
        .map((ap) => {
          const st = result.stats.perAp[ap.index];
          return { ...ap, cells: st?.cells ?? 0 };
        })
        .filter((ap) => ap.cells > 0)
        .sort((a, b) => b.cells - a.cells)
        .slice(0, 8)
        .map((ap) => `
          <div class="legend-ap">
            <i style="background:${ap.color}"></i>
            <span>${escapeHtml(ap.name)} · ${ap.band}G/${ap.channel}</span>
            <span>${((ap.cells / totalCells) * 100).toFixed(0)}%</span>
          </div>`).join('');
      apList.innerHTML = rows;
    } else {
      apList.innerHTML = '';
    }
    $('#legend').classList.toggle('is-collapsed', !s.showHeatmap);
  }

  renderStatus() {
    const result = this.heatmap?.result;
    const stats = result?.floorId === this.store.floor.id ? result.stats : null;
    $('#status-coverage').textContent = stats ? `Покрытие ${stats.coveredPct.toFixed(0)}%` : 'Покрытие —';
    $('#status-ap').textContent = `${this.store.floor.aps.length} AP`;
    $('#status-zoom').textContent = `${Math.round((this.editor.view.scale / 24) * 100)}%`;
    if (result) $('#status-calc').textContent = `Сетка ${result.cell.toFixed(2)} м · ${Math.round(result.elapsedMs ?? 0)} мс`;
    $('#calc-label').textContent = stats ? `Покрытие ${stats.coveredPct.toFixed(0)}%` : 'Покрытие готово';
    $('#calc-dot').parentElement.classList.remove('is-stale');
  }

  renderStageBadge() {
    const floor = this.store.floor;
    $('#stage-badge').textContent = `${floor.name} · ${floor.bounds.w} × ${floor.bounds.h} м`;
  }

  updateHints() {
    const tool = this.store.ui.tool;
    let hint = TOOL_HINTS[tool] ?? TOOL_HINTS.select;
    if (tool === 'ap') {
      const preset = presetById(this.store.ui.activePresetId);
      hint = `Кликните по плану, чтобы поставить ${preset.vendor} ${preset.model}`;
    }
    const selection = this.store.selection;
    if (selection?.kind === 'ap') {
      const ap = this.store.floor.aps.find((a) => a.id === selection.id);
      if (ap) hint = `${ap.name} · ${ap.band} ГГц, канал ${ap.channel} · перетащите или двигайте стрелками`;
    }
    $('#status-hint').textContent = hint;
    this.setCanvasHint(hint);
  }

  setCanvasHint(text) {
    const el = $('#canvas-hint');
    if (!text) { el.classList.remove('is-visible'); return; }
    el.textContent = text;
    el.classList.add('is-visible');
    clearTimeout(this._hintTimer);
    this._hintTimer = setTimeout(() => el.classList.remove('is-visible'), 4200);
  }

  setBusy(busy) {
    $('#calc-spinner').hidden = !busy;
    $('#btn-calc').classList.toggle('is-busy', busy);
    $('#btn-calc-inline').classList.toggle('is-busy', busy);
    if (busy) $('#calc-label').textContent = 'Расчёт…';
  }

  setCalcStatus(text) {
    $('#status-calc').textContent = text;
  }

  markStale() {
    $('#calc-dot').parentElement.classList.add('is-stale');
    $('#calc-label').textContent = 'Пересчитать';
  }

  onCoverageResult() {
    this.renderLegend();
    this.renderStatus();
    this.renderApList();
    this.renderInspector();
    this.editor.requestRender();
  }

  onSelectionChange() {
    this.renderApList();
    this.renderInspector();
    this.updateHints();
  }

  /* ----------------------------------------------------------------- probe */
  renderProbe(probe) {
    this.lastProbe = probe;
    const el = $('#probe');
    if (!probe?.sample) { el.hidden = true; return; }
    const { sample, world } = probe;
    const meta = predictionOf(this.store.settings.prediction);
    el.hidden = false;
    $('#probe-ap').textContent = sample.ap ? `${sample.ap.name} · ${sample.ap.band}G/${sample.ap.channel}` : 'Нет сервера';
    $('#probe-pos').textContent = `${world.x.toFixed(1)}, ${world.y.toFixed(1)} м`;
    $('#probe-rssi').textContent = sample.rssi != null ? `${sample.rssi.toFixed(0)} dBm` : '—';
    $('#probe-snr').textContent = sample.snr != null ? `${sample.snr.toFixed(0)} dB` : '—';
    $('#probe-servers').textContent = sample.servers ?? '0';
    $('#probe-rate').textContent = sample.throughput ? `${sample.throughput.toFixed(0)}` : '—';
    $('#probe-ping').textContent = sample.latency != null ? `${sample.latency.toFixed(0)}` : '—';
    const value = formatMetric(meta.id, sample.value, sample.ap?.name);
    el.dataset.value = value;
    this.updateProbePosition();
  }

  updateProbePosition() {
    const probe = this.lastProbe;
    const el = $('#probe');
    if (!probe || el.hidden) return;
    const stage = $('#stage');
    const rect = stage.getBoundingClientRect();
    const px = this.editor.pointer.sx ?? 0;
    const py = this.editor.pointer.sy ?? 0;
    const w = 216;
    const h = el.offsetHeight || 96;
    let left = px + 18;
    let top = py + 18;
    if (left + w > rect.width - 10) left = px - w - 18;
    if (top + h > rect.height - 10) top = py - h - 18;
    const legend = document.getElementById('legend');
    if (legend && !legend.classList.contains('is-collapsed')) {
      const lr = legend.getBoundingClientRect();
      const candidate = { left: rect.left + Math.max(8, left), top: rect.top + Math.max(8, top) };
      const overlaps = candidate.left < lr.right && candidate.left + w > lr.left &&
        candidate.top < lr.bottom && candidate.top + h > lr.top;
      if (overlaps) left = Math.max(8, lr.left - rect.left - w - 12);
    }
    el.style.left = `${Math.max(8, left)}px`;
    el.style.top = `${Math.max(8, top)}px`;
  }

  /* ---------------------------------------------------------------- modals */
  openProjectDialog() {
    const meta = this.store.project.meta;
    const body = `
      <div class="field"><label>Название проекта</label><input class="input" id="meta-name" value="${escapeHtml(meta.name)}"></div>
      <div class="row2">
        <div class="field"><label>Клиент</label><input class="input" id="meta-client" value="${escapeHtml(meta.client)}"></div>
        <div class="field"><label>Автор</label><input class="input" id="meta-author" value="${escapeHtml(meta.author)}"></div>
      </div>
      <div class="field"><label>Адрес / объект</label><input class="input" id="meta-address" value="${escapeHtml(meta.address)}"></div>
      <div class="field"><label>Заметки</label><textarea class="textarea" id="meta-notes" rows="4">${escapeHtml(meta.notes)}</textarea></div>
      <div class="field"><label>Создан</label><input class="input" value="${new Date(meta.createdAt).toLocaleString('ru-RU')}" disabled></div>
      <p class="hint-text">Всё хранится локально в браузере и в экспортированном файле проекта. У OpenRF Planner нет сервера и телеметрии.</p>`;
    this.modal({
      eyebrow: 'Проект',
      title: 'О проекте',
      body,
      actions: [
        { label: 'Отмена', value: 'cancel' },
        {
          label: 'Сохранить',
          primary: true,
          onClick: () => {
            const read = (id) => document.getElementById(id)?.value ?? '';
            this.store.commit('Изменить данные проекта', () => {
              Object.assign(this.store.project.meta, {
                name: read('meta-name').trim() || 'Wi-Fi проект без названия',
                client: read('meta-client').trim(),
                author: read('meta-author').trim(),
                address: read('meta-address').trim(),
                notes: read('meta-notes'),
              });
            });
            this.renderProjectHeader();
            this.toast('Данные проекта сохранены', 'good');
          },
        },
      ],
    });
  }

  newProjectDialog() {
    this.modal({
      eyebrow: 'Новый проект',
      title: 'Начните с нуля или откройте демо',
      body: `
        <div class="choice-grid">
          <button class="choice" data-new="blank">
            ${icon('file')}
            <b>Пустой проект</b>
            <span>Один пустой этаж. Нарисуйте стены и расставьте свои точки доступа.</span>
          </button>
          <button class="choice" data-new="demo">
            ${icon('layers')}
            <b>Демо на два этажа</b>
            <span>Офис 42 × 28 м со стенами, RF-зонами и 11 точками доступа на двух этажах.</span>
          </button>
        </div>
        <p class="hint-text">Открытие проекта заменит текущий. Сначала экспортируйте или сохраните его, если хотите сохранить.</p>`,
      actions: [{ label: 'Отмена', value: 'cancel' }],
      onOpen: (dialog) => {
        dialog.querySelectorAll('[data-new]').forEach((btn) => btn.addEventListener('click', () => {
          dialog.close();
          this.actions.startNew(btn.dataset.new);
        }));
      },
    });
  }

  confirmDialog({ title, body, confirmLabel = 'Подтвердить', danger = false, onConfirm }) {
    this.modal({
      eyebrow: 'Подтверждение',
      title,
      body: `<p class="muted">${escapeHtml(body)}</p>`,
      actions: [
        { label: 'Отмена', value: 'cancel' },
        { label: confirmLabel, primary: !danger, danger, onClick: onConfirm },
      ],
    });
  }

  modal({ eyebrow = '', title = '', body = '', actions = [], onOpen }) {
    const dialog = $('#modal');
    $('#modal-eyebrow').textContent = eyebrow;
    $('#modal-title').textContent = title;
    $('#modal-body').innerHTML = body;
    const wrap = $('#modal-actions');
    wrap.innerHTML = '';
    actions.forEach((action) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = action.primary ? 'btn btn-primary' : 'btn btn-ghost';
      btn.textContent = action.label;
      if (action.danger) btn.style.color = 'var(--bad)';
      btn.addEventListener('click', () => {
        if (action.onClick) {
          const result = action.onClick();
          if (result === false) return;
        }
        dialog.close();
      });
      wrap.append(btn);
    });
    dialog.showModal();
    onOpen?.(dialog);
  }

  /* ----------------------------------------------------------------- misc */
  toast(message, kind = 'info', timeout = 3200) {
    const stack = $('#toast-stack');
    const el = document.createElement('div');
    const icons = { info: 'info', good: 'check', warn: 'info', bad: 'info' };
    el.className = `toast ${kind}`;
    el.innerHTML = `${icon(icons[kind] ?? 'info')}<span>${escapeHtml(message)}</span>`;
    stack.append(el);
    setTimeout(() => {
      el.classList.add('is-out');
      setTimeout(() => el.remove(), 200);
    }, timeout);
  }

  setSaveState(text, saving = false) {
    const el = $('#save-state');
    el.textContent = text;
    el.classList.toggle('is-saving', saving);
  }

  closeAllOverlays() {
    $('#export-menu').hidden = true;
  }
}
