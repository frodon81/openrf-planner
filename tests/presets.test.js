import test from 'node:test';
import assert from 'node:assert/strict';
import { AP_PRESETS, VENDORS, presetById, defaultBandOf, defaultTxPower } from '../js/presets.js';
import { sampleProject, createProject, normalizeProject, autoPlaceAps } from '../js/state.js';

test('catalogue is large and well formed', () => {
  assert.ok(AP_PRESETS.length >= 350, `only ${AP_PRESETS.length} presets`);
  const ids = new Set();
  for (const p of AP_PRESETS) {
    assert.ok(!ids.has(p.id), `duplicate id ${p.id}`);
    ids.add(p.id);
    assert.ok(p.vendor && p.model, 'vendor/model present');
    assert.ok(['Wi-Fi 5', 'Wi-Fi 6', 'Wi-Fi 6E', 'Wi-Fi 7'].includes(p.standard), `${p.model} standard`);
    assert.ok(p.gainDbi >= 0 && p.gainDbi <= 15, `${p.model} gain`);
    assert.ok(Object.keys(p.bands).length >= 1, `${p.model} bands`);
    for (const [band, spec] of Object.entries(p.bands)) {
      assert.ok(['2.4', '5', '6'].includes(band));
      assert.ok(spec[0] >= 1 && spec[0] <= 4, `${p.model} streams`);
      assert.ok(spec[1] >= 15 && spec[1] <= 35, `${p.model} eirp`);
    }
    assert.ok(p.portMbps >= 100);
  }
});

test('vendors are aggregated and counted', () => {
  assert.ok(VENDORS.length >= 30);
  const total = VENDORS.reduce((sum, v) => sum + v.count, 0);
  assert.equal(total, AP_PRESETS.length);
  assert.ok(VENDORS.some((v) => v.name === 'Ubiquiti'));
  assert.ok(VENDORS.some((v) => v.name === 'TP-Link'));
});

test('there is a healthy number of Wi-Fi 7 devices', () => {
  const wifi7 = AP_PRESETS.filter((p) => p.standard === 'Wi-Fi 7');
  assert.ok(wifi7.length >= 45, `only ${wifi7.length} Wi-Fi 7 presets`);
});

test('default band and transmit power are consistent', () => {
  for (const p of AP_PRESETS) {
    const band = defaultBandOf(p);
    assert.ok(p.bands[band]);
    const tx = defaultTxPower(p, band);
    const eirp = tx + p.gainDbi + 0.5;
    assert.ok(Math.abs(eirp - p.bands[band][1]) < 0.01, `${p.model} eirp mismatch`);
    assert.ok(tx >= 0 && tx <= 30);
  }
});

test('preset lookup falls back safely', () => {
  assert.equal(presetById('missing-id').id, AP_PRESETS[0].id);
  assert.equal(presetById(AP_PRESETS[3].id).id, AP_PRESETS[3].id);
});

test('demo project has two furnished floors', () => {
  const project = sampleProject();
  assert.equal(project.floors.length, 2);
  assert.ok(project.floors[0].walls.length > 10);
  assert.ok(project.floors[0].aps.length >= 5);
  assert.ok(project.floors[0].zones.length >= 3);
  assert.ok(project.floors[1].aps.length >= 4);
  const ids = new Set();
  for (const floor of project.floors) {
    for (const ap of floor.aps) {
      assert.ok(!ids.has(ap.id), 'AP ids must be unique');
      ids.add(ap.id);
      assert.ok(ap.band && ap.channel && ap.width && ap.txPower, 'AP radio fields present');
    }
  }
});

test('blank project can be normalised and survives a round trip', () => {
  const blank = createProject('Test');
  const norm = normalizeProject(JSON.parse(JSON.stringify(blank)));
  assert.equal(norm.meta.name, 'Test');
  assert.equal(norm.floors.length, 1);
  assert.equal(norm.schema, 'openrf-planner/1');
  assert.ok(norm.settings.resolution > 0);

  const partial = normalizeProject({ floors: [{ name: 'Only floor' }] });
  assert.equal(partial.floors[0].name, 'Only floor');
  assert.ok(partial.floors[0].plan);
  assert.ok(Array.isArray(partial.floors[0].walls));
  assert.equal(partial.settings.wanMbps, 1000);
  assert.equal(partial.floors[0].aps.length, 0);
});

test('auto placement tiles a floor with the selected preset', () => {
  const project = createProject('Auto');
  const floor = project.floors[0];
  floor.bounds = { w: 60, h: 40 };
  const preset = AP_PRESETS.find((p) => p.category === 'ceiling' && p.bands['5']);
  const aps = autoPlaceAps(floor, preset, { environment: 'office', thresholdDbm: -67 }, 1);
  assert.ok(aps.length >= 4 && aps.length <= 48);
  assert.equal(new Set(aps.map((a) => a.id)).size, aps.length);
  for (const ap of aps) {
    assert.ok(ap.x > 0 && ap.x < 60 && ap.y > 0 && ap.y < 40);
    assert.equal(ap.presetId, preset.id);
    assert.equal(ap.enabled, true);
  }
  assert.ok(aps.length > autoPlaceAps({ ...floor, bounds: { w: 20, h: 20 } }, preset, { environment: 'office' }).length);
});
