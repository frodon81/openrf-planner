/* OpenRF Planner — PNG, project file and printable report export. */

import { downloadFile, slugify, escapeHtml, formatMbps } from './util.js';
import { presetById } from './presets.js';
import { predictionOf } from './metrics.js';
import { ENVIRONMENTS } from './propagation.js';

export function cropPlanCanvas(canvas, editor, store, marginPx = 36) {
  const floor = store.floor;
  const view = editor.view;
  const dpr = canvas.width / Math.max(1, canvas.clientWidth);
  const x = Math.max(0, view.ox - marginPx);
  const y = Math.max(0, view.oy - marginPx);
  const w = Math.min(canvas.clientWidth - x, floor.bounds.w * view.scale + marginPx * 2);
  const h = Math.min(canvas.clientHeight - y, floor.bounds.h * view.scale + marginPx * 2);
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(w * dpr));
  out.height = Math.max(1, Math.round(h * dpr));
  const ctx = out.getContext('2d');
  ctx.fillStyle = document.documentElement.dataset.theme === 'light' ? '#eef2f8' : '#070d19';
  ctx.fillRect(0, 0, out.width, out.height);
  ctx.drawImage(canvas, x * dpr, y * dpr, w * dpr, h * dpr, 0, 0, out.width, out.height);
  return out;
}

export function exportPng({ canvas, editor, store }) {
  try {
    const out = cropPlanCanvas(canvas, editor, store);
    const name = `${slugify(store.project.meta.name)}-${slugify(store.floor.name)}-${store.settings.prediction}.png`;
    out.toBlob((blob) => {
      if (!blob) return;
      downloadFile(name, blob, 'image/png');
    }, 'image/png');
    return name;
  } catch (error) {
    console.error(error);
    throw new Error('Не удалось экспортировать изображение. Браузер может блокировать экспорт canvas для этого содержимого.');
  }
}

export function exportAccessPointCsv({ store, heatmap }) {
  const floor = store.floor;
  const result = heatmap?.result?.floorId === floor.id ? heatmap.result : null;
  const q = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
  const rows = [[
    'Этаж', 'Имя', 'SSID', 'Производитель', 'Модель', 'Стандарт', 'Диапазон', 'Канал', 'Ширина, МГц',
    'MIMO', 'TX, dBm', 'EIRP, dBm', 'Backhaul, Мбит/с', 'WAN, Мбит/с', 'Площадь, м²', 'Средний RSSI, dBm', 'Средняя скорость, Мбит/с', 'Средний пинг, мс',
  ]];
  for (const ap of floor.aps) {
    const preset = presetById(ap.presetId);
    const index = result?.aps.findIndex((a) => a.id === ap.id) ?? -1;
    const st = index >= 0 ? result.stats.perAp[index] : null;
    const cap = result?.aps.find((a) => a.id === ap.id)?.capMbps
      ?? Math.min(ap.portMbps ?? 0, store.settings.wanMbps,
        Number(ap.uplinkMbps) > 0 ? Number(ap.uplinkMbps) : Infinity);
    rows.push([
      floor.name, ap.name, ap.ssid, preset?.vendor ?? '', preset?.model ?? '', preset?.standard ?? '',
      ap.band, ap.channel, ap.width, `${ap.streams}x${ap.streams}`,
      ap.txPower, (ap.txPower + ap.antennaGain - 0.5).toFixed(1), cap, store.settings.wanMbps,
      st ? (st.cells * result.cell * result.cell).toFixed(1) : '', st ? st.avgRssi.toFixed(1) : '',
      st?.avgThroughput != null ? st.avgThroughput.toFixed(0) : '',
      st?.avgLatency != null ? st.avgLatency.toFixed(0) : '',
    ]);
  }
  const csv = `\uFEFF${rows.map((row) => row.map(q).join(',')).join('\r\n')}\r\n`;
  const name = `${slugify(store.project.meta.name)}-${slugify(floor.name)}-access-points.csv`;
  downloadFile(name, csv, 'text/csv;charset=utf-8');
  return name;
}

function statsRows(stats) {
  if (!stats) return '';
  return `
    <div class="kpis">
      <div><span>Покрытие ≥ порога</span><b>${stats.coveredPct.toFixed(1)}%</b></div>
      <div><span>Средний RSSI</span><b>${stats.avgRssi?.toFixed(1) ?? '—'} dBm</b></div>
      <div><span>Медианный SNR</span><b>${stats.snrMedian?.toFixed(1) ?? '—'} dB</b></div>
      <div><span>Средняя скорость</span><b>${stats.avgThroughput?.toFixed(0) ?? '—'} Мбит/с</b></div>
      <div><span>Средний пинг</span><b>${stats.avgLatency != null ? `${stats.avgLatency.toFixed(0)} мс` : '—'}</b></div>
      <div><span>Площадь</span><b>${stats.areaM2.toFixed(0)} м²</b></div>
      <div><span>Ячейки</span><b>${stats.cells}</b></div>
    </div>`;
}

export function buildReportHtml({ store, heatmap, canvas, editor }) {
  const project = store.project;
  const floor = store.floor;
  const result = heatmap?.result?.floorId === floor.id ? heatmap.result : null;
  const stats = result?.stats;
  const settings = store.settings;
  const meta = predictionOf(settings.prediction);
  const env = ENVIRONMENTS[settings.environment]?.label ?? settings.environment;
  let map = '';
  try { map = cropPlanCanvas(canvas, editor, store, 24).toDataURL('image/png'); } catch { /* ignore */ }

  const apRows = floor.aps.map((ap) => {
    const preset = presetById(ap.presetId);
    const index = result?.aps.findIndex((a) => a.id === ap.id) ?? -1;
    const st = index >= 0 ? result.stats.perAp[index] : null;
    const servedArea = st ? (st.cells * result.cell * result.cell).toFixed(1) : '—';
    const avg = st ? `${st.avgRssi.toFixed(1)} dBm` : '—';
    const cap = result?.aps.find((a) => a.id === ap.id)?.capMbps
      ?? Math.min(ap.portMbps ?? 0, store.settings.wanMbps, Number(ap.uplinkMbps) > 0 ? Number(ap.uplinkMbps) : Infinity);
    return `<tr>
      <td><i class="dot" style="background:${ap.color}"></i>${escapeHtml(ap.name)}</td>
      <td>${escapeHtml(preset?.vendor ?? '')} ${escapeHtml(preset?.model ?? '')}</td>
      <td>${ap.band} ГГц / ${ap.channel}</td>
      <td>${ap.width} МГц</td>
      <td>${ap.streams}×${ap.streams}</td>
      <td>${(ap.txPower + ap.antennaGain - 0.5).toFixed(1)} dBm</td>
      <td>${formatMbps(cap)}</td>
      <td>${servedArea} м²</td>
      <td>${avg}</td>
      <td>${st?.avgThroughput != null ? `${st.avgThroughput.toFixed(0)} Мбит/с` : '—'}</td>
      <td>${st?.avgLatency != null ? `${st.avgLatency.toFixed(0)} мс` : '—'}</td>
    </tr>`;
  }).join('');

  return `<!doctype html>
<html lang="ru"><head><meta charset="utf-8">
<title>${escapeHtml(project.meta.name)} — отчёт о покрытии</title>
<style>
  :root { color-scheme: light; }
  * { box-sizing: border-box; }
  body { margin: 0; padding: 34px; font-family: "Segoe UI", Arial, sans-serif; color: #0f172a; background: #fff; }
  header { display:flex; justify-content:space-between; align-items:flex-start; border-bottom: 3px solid #0ea5e9; padding-bottom: 14px; margin-bottom: 20px; }
  h1 { margin: 0 0 4px; font-size: 24px; letter-spacing: -0.02em; }
  h2 { font-size: 14px; text-transform: uppercase; letter-spacing: .09em; color: #0284c7; margin: 24px 0 8px; }
  .muted { color: #64748b; font-size: 12px; }
  .meta { text-align:right; font-size: 11px; color:#475569; line-height:1.6; }
  .kpis { display:grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 12px 0 4px; }
  .kpis div { border: 1px solid #e2e8f0; border-radius: 8px; padding: 9px 11px; background: #f8fafc; }
  .kpis span { display:block; font-size:9px; text-transform:uppercase; letter-spacing:.07em; color:#64748b; }
  .kpis b { font-size: 15px; }
  .map { width: 100%; border: 1px solid #e2e8f0; border-radius: 8px; margin-top: 8px; }
  table { width: 100%; border-collapse: collapse; font-size: 10.5px; }
  th { text-align:left; background:#f1f5f9; color:#334155; font-size:9px; text-transform:uppercase; letter-spacing:.05em; padding: 7px 6px; border-bottom:1px solid #e2e8f0; }
  td { padding: 6px; border-bottom: 1px solid #eef2f7; vertical-align: middle; }
  .dot { display:inline-block; width:8px; height:8px; border-radius:50%; margin-right:5px; }
  .grid { display:grid; grid-template-columns: 1fr 1fr; gap: 0 24px; font-size: 11px; color:#334155; }
  .grid b { color:#0f172a; }
  .legend { display:flex; align-items:center; gap:10px; margin-top:10px; font-size:10px; color:#64748b; }
  .bar { flex:1; height:8px; border-radius:5px; background: linear-gradient(90deg,#1e1b4b,#1d4ed8,#0891b2,#059669,#84cc16,#fde047); }
  footer { margin-top: 26px; border-top: 1px solid #e2e8f0; padding-top: 10px; font-size: 9.5px; color: #94a3b8; line-height:1.5; }
  .print-btn { position:fixed; right:22px; top:22px; border:0; background:#0ea5e9; color:#fff; padding:9px 14px; border-radius:8px; font-size:12px; cursor:pointer; }
  @media print { body { padding: 12mm; } .print-btn { display:none; } .page-break { page-break-before: always; } }
</style></head>
<body>
<button class="print-btn" onclick="window.print()">Печать / сохранить PDF</button>
<header>
  <div>
    <h1>${escapeHtml(project.meta.name)}</h1>
    <div class="muted">${escapeHtml(project.meta.client || 'План Wi-Fi покрытия')}${project.meta.address ? ` · ${escapeHtml(project.meta.address)}` : ''}</div>
  </div>
  <div class="meta">
    Подготовил: ${escapeHtml(project.meta.author || '—')}<br>
    ${new Date().toLocaleDateString('ru-RU')}<br>
    ${escapeHtml(floor.name)} · ${floor.bounds.w} × ${floor.bounds.h} м
  </div>
</header>

<h2>Прогноз — ${escapeHtml(meta.label)}</h2>
${statsRows(stats)}
${map ? `<img class="map" src="${map}" alt="Карта покрытия">` : '<p class="muted">Карта покрытия недоступна — сначала выполните расчёт.</p>'}
<div class="legend"><span>${meta.min} ${meta.unit}</span><div class="bar"></div><span>${meta.max} ${meta.unit}</span></div>

<h2>Точки доступа</h2>
<table>
  <thead><tr><th>Имя</th><th>Устройство</th><th>Диапазон / канал</th><th>Ширина</th><th>MIMO</th><th>EIRP</th><th>Backhaul</th><th>Площадь</th><th>Средний RSSI</th><th>Средняя скорость</th><th>Средний пинг</th></tr></thead>
  <tbody>${apRows || '<tr><td colspan="11">Точки доступа не размещены.</td></tr>'}</tbody>
</table>

<h2>Модель и настройки</h2>
<div class="grid">
  <div><b>Распространение:</b> ITU-R P.1238-11 (внутри помещений)</div>
  <div><b>Среда:</b> ${escapeHtml(env)}</div>
  <div><b>Потери между этажами:</b> ${settings.floorLossDb} dB</div>
  <div><b>Коэффициент шума:</b> ${settings.noiseFigure} dB</div>
  <div><b>Порог покрытия:</b> ${settings.thresholdDbm} dBm</div>
  <div><b>Порог сервера:</b> ${settings.serverThresholdDbm} dBm</div>
  <div><b>Сетка:</b> ${settings.resolution} м</div>
  <div><b>Интернет / WAN:</b> ${formatMbps(settings.wanMbps)}</div>
  <div><b>WAN RTT:</b> ${settings.wanRttMs ?? 20} мс</div>
  <div><b>Калибровка модели:</b> ${Number(settings.calibrationDb) > 0 ? '+' : ''}${settings.calibrationDb ?? 0} dB</div>
  <div><b>Замеры survey:</b> ${floor.survey?.length ?? 0}</div>
  <div><b>Прогнозы рассчитаны:</b> ${result ? 'да' : 'нет'}</div>
</div>

<h2>Заметки</h2>
<p class="muted">${escapeHtml(project.meta.notes || '—').replace(/\n/g, '<br>')}</p>

<footer>
  Создано в OpenRF Planner — открытом инструменте планирования Wi-Fi. Прогнозы являются оценкой модели
  ITU-R P.1238 с затуханием материалов, RF-зон и перекрытий; они не заменяют натурный survey.
  Значения EIRP точек доступа — типовые для класса устройств; сверяйтесь с datasheet и местными нормами.
</footer>
<script>setTimeout(() => { if (!location.hash.includes('noprint')) window.print(); }, 600);</script>
</body></html>`;
}

export function exportReport(options) {
  const html = buildReportHtml(options);
  const w = window.open('', '_blank');
  if (!w) throw new Error('Окно отчёта заблокировано. Разрешите всплывающие окна для этой страницы и повторите.');
  w.document.open();
  w.document.write(html);
  w.document.close();
}
