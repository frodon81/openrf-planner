/* OpenRF Planner — prediction types and their presentation metadata. */

export const PREDICTIONS = {
  rssi: {
    id: 'rssi',
    label: 'Уровень сигнала (RSSI)',
    short: 'RSSI',
    unit: 'dBm',
    min: -85,
    max: -45,
    step: 1,
    decimals: 0,
    description: 'Сигнал сильнейшей точки доступа в точке приёма.',
  },
  secondary: {
    id: 'secondary',
    label: 'Вторичный сигнал',
    short: '2-й RSSI',
    unit: 'dBm',
    min: -95,
    max: -55,
    step: 1,
    decimals: 0,
    description: 'Второй по силе сигнал — запас для роуминга и резервирования.',
  },
  best: {
    id: 'best',
    label: 'Лучший сервер',
    short: 'Лучший AP',
    unit: '',
    min: 0,
    max: 1,
    categorical: true,
    description: 'Точка доступа с максимальным сигналом в каждой точке.',
  },
  snr: {
    id: 'snr',
    label: 'Отношение сигнал/шум',
    short: 'SNR',
    unit: 'dB',
    min: 0,
    max: 45,
    step: 1,
    decimals: 0,
    description: 'Сигнал лучшего AP над уровнем теплового шума.',
  },
  cinr: {
    id: 'cinr',
    label: 'C/(I+N)',
    short: 'CINR',
    unit: 'dB',
    min: 0,
    max: 45,
    step: 1,
    decimals: 0,
    description: 'Несущая к внутриканальным помехам плюс шум.',
  },
  interference: {
    id: 'interference',
    label: 'Внутриканальные помехи',
    short: 'Помехи',
    unit: 'dBm',
    min: -92,
    max: -55,
    step: 1,
    decimals: 0,
    description: 'Суммарная мощность мешающих точек доступа.',
  },
  servers: {
    id: 'servers',
    label: 'Число серверов',
    short: 'Серверы',
    unit: 'AP',
    min: 0,
    max: 5,
    step: 1,
    decimals: 0,
    discrete: true,
    description: 'Сколько AP выше порога роуминга в каждой точке.',
  },
  throughput: {
    id: 'throughput',
    label: 'Оценка скорости',
    short: 'Скорость',
    unit: 'Мбит/с',
    min: 0,
    max: 1200,
    step: 50,
    decimals: 0,
    description: 'PHY-скорость по SNR/CINR, ширине, MIMO и стандарту.',
  },
  latency: {
    id: 'latency',
    label: 'Оценка пинга в интернет',
    short: 'Пинг',
    unit: 'мс',
    min: 5,
    max: 100,
    step: 5,
    decimals: 0,
    reverse: true,
    description: 'RTT WAN + доступ Wi-Fi, повторы и очередь.',
  },
};

export const PREDICTION_LIST = Object.values(PREDICTIONS);

export function predictionOf(id) {
  return PREDICTIONS[id] ?? PREDICTIONS.rssi;
}

/** Human readable metric value for a grid result. */
export function formatMetric(typeId, value, bestName) {
  const meta = predictionOf(typeId);
  if (typeId === 'best') return bestName ?? 'Нет сервера';
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  if (typeId === 'servers') return `${Math.round(value)}`;
  if (typeId === 'throughput') return value >= 1000 ? `${(value / 1000).toFixed(2)} Gbps` : `${Math.round(value)} Mbps`;
  if (typeId === 'latency') return `${Math.round(value)} ms`;
  return `${value.toFixed(meta.decimals)}${meta.unit ? ` ${meta.unit}` : ''}`;
}
