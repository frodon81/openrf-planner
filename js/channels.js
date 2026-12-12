/* OpenRF Planner — Wi-Fi band plan and channel-overlap math. */

export const BANDS = {
  '2.4': {
    id: '2.4',
    label: '2,4 ГГц',
    short: '2.4G',
    color: '#f59e0b',
    min: 2401,
    max: 2495,
    widths: [20, 40],
    defaultWidth: 20,
    defaultChannel: 6,
    preferred: [1, 6, 11],
    channels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
  },
  '5': {
    id: '5',
    label: '5 ГГц',
    short: '5G',
    color: '#22d3ee',
    min: 5150,
    max: 5895,
    widths: [20, 40, 80, 160],
    defaultWidth: 80,
    defaultChannel: 36,
    preferred: [36, 52, 100, 116, 132, 149, 165],
    channels: [36, 40, 44, 48, 52, 56, 60, 64, 100, 104, 108, 112, 116, 120, 124, 128,
      132, 136, 140, 144, 149, 153, 157, 161, 165, 169, 173, 177],
  },
  '6': {
    id: '6',
    label: '6 ГГц',
    short: '6G',
    color: '#a78bfa',
    min: 5925,
    max: 7125,
    widths: [20, 40, 80, 160],
    defaultWidth: 80,
    defaultChannel: 37,
    preferred: [1, 17, 33, 49, 65, 81, 97, 113, 129, 145, 161, 177, 193, 209, 225],
    channels: Array.from({ length: 59 }, (_, i) => 1 + i * 4),
  },
};

export const bandOf = (id) => BANDS[id] ?? BANDS['5'];

export function channelFrequency(bandId, channel) {
  const band = bandOf(bandId);
  if (bandId === '2.4') return channel === 14 ? 2484 : 2412 + 5 * (channel - 1);
  if (bandId === '6') return 5950 + 5 * channel;
  return 5000 + 5 * channel;
}

export function channelRange(bandId, channel, widthMHz) {
  const center = channelFrequency(bandId, channel);
  return { start: center - widthMHz / 2, end: center + widthMHz / 2, center };
}

/**
 * Fraction of spectrum shared by two channel configurations (0 .. 1).
 * Same channel + same width = 1, adjacent channels overlap partially.
 */
export function channelOverlap(bandA, channelA, widthA, bandB, channelB, widthB) {
  if (bandA !== bandB) return 0;
  const a = channelRange(bandA, channelA, widthA);
  const b = channelRange(bandB, channelB, widthB);
  const shared = Math.min(a.end, b.end) - Math.max(a.start, b.start);
  if (shared <= 0) return 0;
  return Math.min(1, shared / Math.min(widthA, widthB));
}

/** Effective radiated power in dBm (conducted power + antenna gain - cable loss). */
export function eirp(txPowerDbm, antennaGainDbi, cableLossDb = 0.5) {
  return txPowerDbm + antennaGainDbi - cableLossDb;
}

export function bestChannelFor(bandId, widthMHz, usedChannels = []) {
  const band = bandOf(bandId);
  let best = band.defaultChannel;
  let bestPenalty = Infinity;
  for (const ch of band.channels) {
    let penalty = 0;
    for (const used of usedChannels) {
      if (used.band !== bandId) continue;
      penalty += channelOverlap(bandId, ch, widthMHz, used.band, used.channel, used.width);
    }
    penalty += Math.abs(ch - band.defaultChannel) / 1000;
    if (penalty < bestPenalty) { bestPenalty = penalty; best = ch; }
  }
  return best;
}

/**
 * Greedy channel plan for a floor: place APs from the top-left, give each the
 * channel with the least overlap against already assigned neighbours.
 * Returns a Map of access-point id -> channel.
 */
export function planChannels(apList) {
  const assigned = [];
  const plan = new Map();
  const sorted = [...apList].filter((ap) => ap.enabled !== false)
    .sort((a, b) => (a.y - b.y) || (a.x - b.x));
  for (const ap of sorted) {
    const band = bandOf(ap.band);
    const width = band.widths.includes(Number(ap.width)) ? Number(ap.width) : band.defaultWidth;
    let bestChannel = band.defaultChannel;
    let bestScore = Infinity;
    const preferred = band.preferred ?? [];
    const candidates = [...preferred, ...band.channels.filter((ch) => !preferred.includes(ch))];
    for (const channel of candidates) {
      let score = 0;
      for (const other of assigned) {
        if (other.band !== ap.band) continue;
        score += channelOverlap(ap.band, channel, width, other.band, other.channel, other.width);
      }
      score += Math.abs(channel - band.defaultChannel) / 1e6;
      if (!preferred.includes(channel)) score += 0.001;
      if (score < bestScore) { bestScore = score; bestChannel = channel; }
    }
    plan.set(ap.id, { channel: bestChannel, width });
    assigned.push({ band: ap.band, channel: bestChannel, width });
  }
  return plan;
}
