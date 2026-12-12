import test from 'node:test';
import assert from 'node:assert/strict';
import { channelOverlap, channelFrequency, channelRange, bestChannelFor, planChannels, BANDS } from '../js/channels.js';
import {
  pathLossDb, noiseFloorDbm, throughputForSnr, mcsForSnr, wallLossDb,
  ENVIRONMENTS, WALL_MATERIALS, zoneLossDb, backhaulCapMbps, antennaPatternLossDb,
  phyRateMbps, mcsIndexForStandard, macEfficiencyForWidth, throughputForLink, latencyForLink,
} from '../js/propagation.js';
import { formatMbps, parseSurveyCsv } from '../js/util.js';

test('channel frequencies', () => {
  assert.equal(channelFrequency('2.4', 1), 2412);
  assert.equal(channelFrequency('2.4', 6), 2437);
  assert.equal(channelFrequency('5', 36), 5180);
  assert.equal(channelFrequency('6', 1), 5955);
});

test('co-channel overlap is exactly one', () => {
  assert.equal(channelOverlap('5', 36, 80, '5', 36, 80), 1);
});

test('adjacent 40 MHz channels share half of the spectrum', () => {
  assert.equal(channelOverlap('5', 36, 40, '5', 40, 40), 0.5);
});

test('distant channels and bands do not interfere', () => {
  assert.equal(channelOverlap('5', 36, 20, '5', 48, 20), 0);
  assert.equal(channelOverlap('5', 36, 20, '2.4', 36, 20), 0);
});

test('channel range is centred on the channel', () => {
  const r = channelRange('5', 36, 80);
  assert.equal(r.center, 5180);
  assert.equal(r.start, 5140);
  assert.equal(r.end, 5220);
});

test('best channel avoids occupied spectrum', () => {
  const ch = bestChannelFor('5', 80, [{ band: '5', channel: 36, width: 80 }]);
  assert.notEqual(ch, 36);
  assert.ok(BANDS['5'].channels.includes(ch));
});

test('greedy channel planner spreads 5 GHz access points', () => {
  const aps = [0, 1, 2, 3].map((i) => ({
    id: `ap${i}`, x: i, y: 0, enabled: true, band: '5', width: 80, channel: 36,
  }));
  const plan = planChannels(aps);
  assert.equal(plan.size, 4);
  const channels = [...plan.values()].map((v) => v.channel);
  assert.equal(new Set(channels).size, 4);
  for (let i = 0; i < channels.length; i++) {
    for (let j = i + 1; j < channels.length; j++) {
      assert.equal(channelOverlap('5', channels[i], 80, '5', channels[j], 80), 0);
    }
  }
});

test('channel planner uses the classic 1 / 6 / 11 set on 2.4 GHz', () => {
  const aps = [0, 1, 2].map((i) => ({
    id: `ap${i}`, x: i, y: 0, enabled: true, band: '2.4', width: 20, channel: 6,
  }));
  const channels = [...planChannels(aps).values()].map((v) => v.channel).sort((a, b) => a - b);
  assert.deepEqual(channels, [1, 6, 11]);
});

test('backhaul cap honours WAN, port and per-AP uplink', () => {
  assert.equal(backhaulCapMbps(2500, 1000, 0), 1000);
  assert.equal(backhaulCapMbps(2500, 1000, 300), 300);
  assert.equal(backhaulCapMbps(100, 1000, 0), 100);
  assert.equal(backhaulCapMbps(10000, 10000, 2500), 2500);
});

test('directional antenna attenuates the rear sector', () => {
  assert.equal(antennaPatternLossDb(0, 90), 0);
  assert.ok(Math.abs(antennaPatternLossDb(45, 90) - 3) < 1e-9);
  assert.ok(antennaPatternLossDb(180, 90) >= 20);
  assert.ok(antennaPatternLossDb(90, 60) > antennaPatternLossDb(30, 60));
});

test('survey CSV parser accepts comma and semicolon rows', () => {
  const rows = parseSurveyCsv('x,y,rssi,label\n1.5,2;-55;lobby\nbad,row\n4,5,-70\n');
  assert.equal(rows.length, 2);
  assert.deepEqual(rows[0], { x: 1.5, y: 2, rssi: -55, label: 'lobby' });
  assert.equal(rows[1].rssi, -70);
  assert.equal(formatMbps(1000), '1 Гбит/с');
  assert.equal(formatMbps(300), '300 Мбит/с');
});

test('path loss grows with distance and frequency', () => {
  const near = pathLossDb(2, 5180, 3);
  const far = pathLossDb(20, 5180, 3);
  const low = pathLossDb(20, 2437, 3);
  assert.ok(far > near);
  assert.ok(pathLossDb(20, 5180, 3) > low);
});

test('PHY rate matches the 802.11ax 2x2 80 MHz MCS11 reference', () => {
  const rate = phyRateMbps({ standard: 'Wi-Fi 6', widthMHz: 80, streams: 2, mcs: 11 });
  assert.ok(Math.abs(rate - 1201) < 5, `expected ~1201 Mbps, got ${rate}`);
  assert.ok(phyRateMbps({ standard: 'Wi-Fi 7', widthMHz: 320, streams: 2, mcs: 13 }) > rate);
});

test('standard MCS ladders stop at the right index', () => {
  assert.equal(mcsIndexForStandard(2, 'Wi-Fi 6'), 0);
  assert.equal(mcsIndexForStandard(33, 'Wi-Fi 6'), 11);
  assert.equal(mcsIndexForStandard(32.9, 'Wi-Fi 6'), 10);
  assert.equal(mcsIndexForStandard(39, 'Wi-Fi 7'), 13);
  assert.ok(macEfficiencyForWidth(160) > macEfficiencyForWidth(20));
});

test('link throughput respects CINR, airtime and the backhaul cap', () => {
  const base = { standard: 'Wi-Fi 6', widthMHz: 80, streams: 2, capMbps: 10000 };
  const clean = throughputForLink({ ...base, snrDb: 45 });
  const interfered = throughputForLink({ ...base, snrDb: 45, cinrDb: 18 });
  const shared = throughputForLink({ ...base, snrDb: 45, airtimeFactor: 0.5 });
  assert.ok(interfered < clean);
  assert.ok(shared < clean);
  assert.equal(throughputForLink({ ...base, snrDb: 45, capMbps: 500 }), 500);
  assert.equal(throughputForLink({ ...base, snrDb: 2 }), 0);
});

test('latency grows with WAN RTT and weak signal', () => {
  const common = { standard: 'Wi-Fi 6', snrDb: 45, cinrDb: 45, throughputMbps: 600, wanRttMs: 10 };
  const local = latencyForLink(common);
  const wan = latencyForLink({ ...common, wanRttMs: 100 });
  const weak = latencyForLink({ ...common, snrDb: 11, cinrDb: 11, throughputMbps: 40 });
  assert.ok(Math.abs(wan - local - 90) < 1e-9);
  assert.ok(weak > local);
  assert.equal(latencyForLink({ ...common, throughputMbps: 0 }), null);
  assert.equal(latencyForLink({ ...common, snrDb: 0, cinrDb: 0 }), null);
});

test('noise floor for a 20 MHz channel with 7 dB NF', () => {
  assert.ok(Math.abs(noiseFloorDbm(20, 7) - (-94)) < 0.1);
});

test('throughput rises with SNR and respects the port cap', () => {
  assert.equal(throughputForSnr(0, 80, 2, 1000), 0);
  const low = throughputForSnr(12, 80, 2, 2500);
  const high = throughputForSnr(35, 80, 2, 2500);
  assert.ok(high > low);
  const capped = throughputForSnr(45, 160, 4, 1000);
  assert.ok(capped <= 1000);
});

test('MCS ladder picks increasing rates', () => {
  assert.equal(mcsForSnr(0).mcs, 0);
  assert.equal(mcsForSnr(40).mcs, 13);
  assert.ok(mcsForSnr(40).eff > mcsForSnr(10).eff);
});

test('wall materials are band-aware and positive', () => {
  assert.ok(WALL_MATERIALS.length >= 10);
  for (const m of WALL_MATERIALS) {
    assert.ok(m.loss['2.4'] > 0);
    assert.ok(m.loss['6'] >= m.loss['2.4']);
    assert.ok(wallLossDb(m.id, '5') > 0);
  }
  assert.ok(zoneLossDb('server', '5') >= 0);
});

test('environment attenuation coefficients exist for every band', () => {
  for (const env of Object.values(ENVIRONMENTS)) {
    for (const band of ['2.4', '5', '6']) assert.ok(env.n[band] > 0);
  }
});
