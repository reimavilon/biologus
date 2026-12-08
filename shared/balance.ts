// Итерация 2: сетевой код использует MAP_SIZE для границ карты; interest management реализуется отдельно.
export const MAP_SIZE = 12000;

export const BALANCE = {
  cell: {
    maxHp: 100,
    maxMembrane: 30,
    maxAtp: 60,
    atpRegenPerSecond: 3,
    speed: 70,
    width: 24.4,
    height: 48,
    deformation: {
      idleAmplitude: 0.015,
      maxStretch: 0.08,
      idleFrequency: 1.2,
      responsePerSecond: 6,
    },
  },
  food: {
    dnaPerItem: 0.01,
    radius: 6,
    initialCount: 2500,
    maxActive: 2500,
    spawnIntervalMs: 500,
  },
  world: {
    width: MAP_SIZE,
    height: MAP_SIZE,
    edgeRepulsionDistance: 96,
    edgeRepulsionSpeed: 140,
  },
  camera: {
    visibleHeight: 900,
  },
  input: {
    mouseStopDistance: 4,
    joystickDeadZonePx: 8,
    joystickRadiusPx: 64,
  },
} as const;
