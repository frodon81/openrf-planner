/* OpenRF Planner — RF materials and the ITU-R P.1238 indoor propagation model.
   The implementation is intentionally transparent: every constant below is
   editable in the UI and documented in docs/PROPAGATION.md. */

export const ENVIRONMENTS = {
  office: {
    id: 'office',
    label: 'Офис',
    description: 'Open-space и кабинеты, типичный корпоративный Wi-Fi.',
    n: { '2.4': 3.0, '5': 3.0, '6': 3.1 },
  },
  commercial: {
    id: 'commercial',
    label: 'Коммерция',
    description: 'Ритейл, ТЦ, залы и высокие общественные пространства.',
    n: { '2.4': 3.3, '5': 3.3, '6': 3.4 },
  },
  residential: {
    id: 'residential',
    label: 'Жильё',
    description: 'Квартиры и дома с большим числом небольших комнат.',
    n: { '2.4': 2.8, '5': 2.9, '6': 3.0 },
  },
};

export const WALL_MATERIALS = [
  { id: 'drywall', name: 'Гипсокартон', color: '#94a3b8', thickness: 0.12, loss: { '2.4': 3, '5': 4, '6': 4 } },
  { id: 'brick100', name: 'Кирпич 100 мм', color: '#b45309', thickness: 0.10, loss: { '2.4': 5, '5': 7, '6': 8 } },
  { id: 'brick200', name: 'Кирпич 200 мм', color: '#92400e', thickness: 0.20, loss: { '2.4': 9, '5': 12, '6': 13 } },
  { id: 'concrete150', name: 'Бетон 150 мм', color: '#64748b', thickness: 0.15, loss: { '2.4': 12, '5': 16, '6': 17 } },
  { id: 'concrete250', name: 'Бетон 250 мм', color: '#475569', thickness: 0.25, loss: { '2.4': 18, '5': 22, '6': 24 } },
  { id: 'concrete300', name: 'Бетон 300 мм', color: '#334155', thickness: 0.30, loss: { '2.4': 22, '5': 27, '6': 29 } },
  { id: 'reinforced', name: 'Железобетон', color: '#1e293b', thickness: 0.25, loss: { '2.4': 26, '5': 30, '6': 32 } },
  { id: 'glass', name: 'Оконное стекло', color: '#7dd3fc', thickness: 0.04, loss: { '2.4': 2, '5': 3, '6': 4 } },
  { id: 'glassLowE', name: 'Low-E стекло', color: '#38bdf8', thickness: 0.06, loss: { '2.4': 8, '5': 12, '6': 14 } },
  { id: 'wood', name: 'Деревянная дверь', color: '#d97706', thickness: 0.05, loss: { '2.4': 2, '5': 3, '6': 4 } },
  { id: 'metal', name: 'Металл / сетка', color: '#cbd5e1', thickness: 0.02, loss: { '2.4': 24, '5': 28, '6': 30 } },
  { id: 'elevator', name: 'Лифтовая шахта', color: '#a1a1aa', thickness: 0.20, loss: { '2.4': 28, '5': 32, '6': 34 } },
  { id: 'cubicle', name: 'Перегородка офиса', color: '#a3e635', thickness: 0.06, loss: { '2.4': 2, '5': 3, '6': 3 } },
];

export const ZONE_TYPES = [
  { id: 'open', name: 'Открытое пространство', color: '#22c55e', loss: { '2.4': 0, '5': 0, '6': 0 } },
  { id: 'workspace', name: 'Рабочая зона', color: '#38bdf8', loss: { '2.4': 2, '5': 2, '6': 2 } },
  { id: 'meeting', name: 'Переговорная', color: '#f59e0b', loss: { '2.4': 4, '5': 4, '6': 5 } },
  { id: 'server', name: 'Серверная', color: '#f43f5e', loss: { '2.4': 8, '5': 9, '6': 10 } },
  { id: 'utility', name: 'Техпомещение', color: '#a78bfa', loss: { '2.4': 6, '5': 7, '6': 8 } },
  { id: 'stairwell', name: 'Лестница', color: '#fb923c', loss: { '2.4': 10, '5': 12, '6': 13 } },
  { id: 'elevatorZone', name: 'Лифтовой холл', color: '#94a3b8', loss: { '2.4': 20, '5': 24, '6': 26 } },
  { id: 'outdoor', name: 'Улица / терраса', color: '#4ade80', loss: { '2.4': 0, '5': 0, '6': 0 } },
];

export const wallMaterial = (id) => WALL_MATERIALS.find((m) => m.id === id) ?? WALL_MATERIALS[0];
export const zoneType = (id) => ZONE_TYPES.find((z) => z.id === id) ?? ZONE_TYPES[0];

export function wallLossDb(materialId, bandId) {
  const m = wallMaterial(materialId);
  return m.loss[bandId] ?? m.loss['5'];
}

export function zoneLossDb(zoneId, bandId) {
  const z = zoneType(zoneId);
  return z.loss[bandId] ?? z.loss['5'];
}

/** ITU-R P.1238-11 indoor path loss, distance in metres, frequency in MHz. */
export function pathLossDb(distanceM, frequencyMHz, n, floorLossDb = 0) {
  const d = Math.max(distanceM, 1);
  return 20 * Math.log10(frequencyMHz) + 10 * n * Math.log10(d) + floorLossDb - 28;
}

export function noiseFloorDbm(channelWidthMHz, noiseFigureDb = 7) {
  return -174 + 10 * Math.log10(channelWidthMHz * 1e6) + noiseFigureDb;
}

/** MCS ladder: required SNR (dB) and spectral efficiency (bit/s/Hz, incl. GI). */
export const MCS_LADDER = [
  { mcs: 0, snr: 3, eff: 0.38 },
  { mcs: 1, snr: 5, eff: 0.72 },
  { mcs: 2, snr: 7, eff: 1.05 },
  { mcs: 3, snr: 9, eff: 1.55 },
  { mcs: 4, snr: 12, eff: 2.10 },
  { mcs: 5, snr: 15, eff: 2.45 },
  { mcs: 6, snr: 18, eff: 2.75 },
  { mcs: 7, snr: 21, eff: 3.20 },
  { mcs: 8, snr: 24, eff: 3.45 },
  { mcs: 9, snr: 27, eff: 3.75 },
  { mcs: 10, snr: 30, eff: 4.30 },
  { mcs: 11, snr: 33, eff: 4.80 },
  { mcs: 12, snr: 36, eff: 4.90 },
  { mcs: 13, snr: 39, eff: 5.20 },
];

export function mcsForSnr(snrDb) {
  let selected = MCS_LADDER[0];
  for (const row of MCS_LADDER) if (snrDb >= row.snr) selected = row;
  return selected;
}

/**
 * Estimated application throughput for a link, Mbps.
 * Shannon-free pragmatic model: MCS efficiency x width x streams x MAC efficiency,
 * capped by the wired port of the access point.
 */
export function throughputForSnr(snrDb, channelWidthMHz, streams = 2, portMbps = 1000, macEfficiency = 0.82) {
  if (snrDb < 3) return 0;
  const mcs = mcsForSnr(snrDb);
  const phy = mcs.eff * channelWidthMHz * Math.max(1, streams);
  const app = phy * macEfficiency;
  return Math.max(0, Math.min(app, portMbps));
}

/* ---------------------------------------------------------------------------
 * Standards-aware PHY and application-rate model.
 * Effective bits per subcarrier already include modulation and coding.
 * ------------------------------------------------------------------------- */
const STANDARD_PROFILES = {
  'Wi-Fi 5': {
    maxMcs: 9,
    thresholds: [3, 5, 7, 9, 12, 15, 18, 21, 24, 27],
    subcarriers: { 20: 52, 40: 108, 80: 234, 160: 468 },
    symbolUs: 3.6,
  },
  'Wi-Fi 6': {
    maxMcs: 11,
    thresholds: [3, 5, 7, 9, 12, 15, 18, 21, 24, 27, 30, 33],
    subcarriers: { 20: 234, 40: 468, 80: 980, 160: 1960 },
    symbolUs: 13.6,
  },
  'Wi-Fi 6E': {
    maxMcs: 11,
    thresholds: [3, 5, 7, 9, 12, 15, 18, 21, 24, 27, 30, 33],
    subcarriers: { 20: 234, 40: 468, 80: 980, 160: 1960 },
    symbolUs: 13.6,
  },
  'Wi-Fi 7': {
    maxMcs: 13,
    thresholds: [3, 5, 7, 9, 12, 15, 18, 21, 24, 27, 30, 33, 36, 39],
    subcarriers: { 20: 234, 40: 468, 80: 980, 160: 1960 },
    symbolUs: 13.6,
  },
};

const EFFECTIVE_BITS_PER_SUBCARRIER = [
  0.5, 1, 1.5, 2, 3, 4, 4.5, 5, 6, 20 / 3, 7.5, 25 / 3, 9, 10,
];

export function standardProfile(standard = 'Wi-Fi 6') {
  return STANDARD_PROFILES[standard] ?? STANDARD_PROFILES['Wi-Fi 6'];
}

/** Highest MCS index sustainable at the given SNR for a PHY standard. */
export function mcsIndexForStandard(snrDb, standard = 'Wi-Fi 6') {
  const profile = standardProfile(standard);
  let selected = 0;
  for (let i = 0; i <= profile.maxMcs; i++) {
    if (snrDb >= profile.thresholds[i]) selected = i;
  }
  return selected;
}

/** Theoretical PHY rate in Mbps for one link (before MAC efficiency and contention). */
export function phyRateMbps({ standard = 'Wi-Fi 6', widthMHz = 80, streams = 2, mcs = 11 } = {}) {
  const profile = standardProfile(standard);
  const width = profile.subcarriers[widthMHz] ? widthMHz : (widthMHz >= 160 ? 160 : widthMHz >= 80 ? 80 : widthMHz >= 40 ? 40 : 20);
  const subcarriers = profile.subcarriers[width];
  const bits = EFFECTIVE_BITS_PER_SUBCARRIER[Math.max(0, Math.min(profile.maxMcs, mcs))];
  return (subcarriers * bits * Math.max(1, streams)) / profile.symbolUs;
}

/** Aggregation / MAC efficiency grows with channel width. */
export function macEfficiencyForWidth(widthMHz = 80) {
  return Math.min(0.84, 0.74 + 0.025 * Math.log2(Math.max(20, widthMHz) / 20));
}

/**
 * Standards-aware application throughput. Interference is applied through CINR
 * and an optional airtime-sharing factor (0..1) for co-channel neighbours.
 */
export function throughputForLink({
  snrDb,
  cinrDb = snrDb,
  standard = 'Wi-Fi 6',
  widthMHz = 80,
  streams = 2,
  capMbps = 1000,
  airtimeFactor = 1,
} = {}) {
  const quality = Math.min(Number(snrDb), Number(cinrDb));
  if (!Number.isFinite(quality) || quality < 3) return 0;
  const mcs = mcsIndexForStandard(quality, standard);
  const phy = phyRateMbps({ standard, widthMHz, streams, mcs });
  const app = phy * macEfficiencyForWidth(widthMHz) * Math.max(0.1, Math.min(1, airtimeFactor));
  return Math.max(0, Math.min(app, Number(capMbps) || 0));
}

/**
 * Estimated internet RTT (ms): WAN RTT + Wi-Fi access/queueing + retries.
 * This is a planning estimate, not a measurement of a specific client.
 */
export function latencyForLink({
  standard = 'Wi-Fi 6',
  snrDb,
  cinrDb = snrDb,
  throughputMbps = 0,
  wanRttMs = 20,
  airtimeFactor = 1,
} = {}) {
  const quality = Math.min(Number(snrDb), Number(cinrDb));
  if (!Number.isFinite(quality) || quality <= 0 || !(throughputMbps > 0)) return null;
  const base = standard === 'Wi-Fi 7' ? 3 : standard === 'Wi-Fi 5' ? 5 : 4;
  const load = Math.max(0, Math.min(0.9, 1 - airtimeFactor));
  const retry = quality >= 35 ? 1 : quality >= 27 ? 1.15 : quality >= 18 ? 1.45 : quality >= 10 ? 2.2 : 4.5;
  const serializationMs = 12 / Math.max(1, throughputMbps); // 1500-byte packet
  const wan = Math.max(0, Number(wanRttMs) || 0);
  return wan + base * (1 + load * 6) * retry + serializationMs;
}

/**
 * Effective wired/backhaul ceiling for one AP. The internet (WAN) speed is
 * always a bottleneck; a per-AP backhaul can only lower it further.
 */
export function backhaulCapMbps(portMbps = 1000, wanMbps = 1000, uplinkMbps = 0) {
  const caps = [portMbps, wanMbps]
    .map(Number)
    .filter((v) => Number.isFinite(v) && v > 0);
  const uplink = Number(uplinkMbps);
  if (Number.isFinite(uplink) && uplink > 0) caps.push(uplink);
  return caps.length ? Math.min(...caps) : 0;
}

/**
 * Simplified directional-antenna discrimination (dB) for a sector pattern.
 * 0 dB at boresight, 3 dB at the -3 dB beam edge, up to front-to-back at the rear.
 */
export function antennaPatternLossDb(angleDiffDeg, beamwidthDeg = 90, frontToBackDb = 22) {
  const half = Math.max(10, Number(beamwidthDeg) || 90) / 2;
  const diff = Math.min(180, Math.abs(((Number(angleDiffDeg) % 360) + 540) % 360 - 180));
  if (diff <= half) return 3 * (diff / half) ** 2;
  const t = Math.min(1, (diff - half) / (half * 2));
  return 3 + (Math.max(3, frontToBackDb) - 3) * t;
}

export function linkBudget({
  txPowerDbm,
  antennaGainDbi,
  cableLossDb = 0.5,
  distanceM,
  frequencyMHz,
  n,
  wallsLossDb = 0,
  zoneLossDb: zoneLoss = 0,
  floorLossDb = 0,
}) {
  const pl = pathLossDb(distanceM, frequencyMHz, n, 0);
  return txPowerDbm + antennaGainDbi - cableLossDb - pl - wallsLossDb - zoneLoss - floorLossDb;
}

export const DEFAULT_FLOOR_LOSS_DB = 15;
