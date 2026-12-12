import test from 'node:test';
import assert from 'node:assert/strict';
import { buildReportHtml } from '../js/export.js';
import { sampleProject } from '../js/state.js';

test('printable report is localized and includes latency KPIs', () => {
  const project = sampleProject();
  const html = buildReportHtml({
    store: { project, floor: project.floors[0], settings: project.settings },
    heatmap: null,
    canvas: null,
    editor: null,
  });
  assert.match(html, /<html lang="ru">/);
  assert.match(html, /Точки доступа/);
  assert.match(html, /Средний пинг/);
  assert.match(html, /Печать \/ сохранить PDF/);
  assert.match(html, /OpenRF Planner/);
});
