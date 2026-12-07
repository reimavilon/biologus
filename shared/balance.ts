export const BALANCE = {
  cell: {
    maxHp: 100,
    maxMembrane: 30,
    maxAtp: 60,
    atpRegenPerSecond: 3,
    speed: 70,
    radius: 24,
  },
  food: {
    dnaPerItem: 0.05,
    radius: 6,
    initialCount: 80,
    maxActive: 120,
    spawnIntervalMs: 500,
  },
  world: {
    width: 3000,
    height: 3000,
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
