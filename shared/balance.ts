import type { OrganelleDefinition, OrganelleType } from './types';

// Итерация 2: сетевой код использует MAP_SIZE для границ карты; interest management реализуется отдельно.
export const MAP_SIZE = 12000;

export const ORGANELLES: Record<OrganelleType, OrganelleDefinition> = {
  flagellum: {
    name: 'Жгутик',
    category: 'movement',
    slots: 1,
    asset: 'flagellum.png',
    width: 30,
    height: 12,
    defaultAnchors: [
      { x: 0, y: 0.5 },
      { x: -0.42, y: 0.25 },
      { x: 0.42, y: 0.25 },
    ],
    speedMultiplier: 0.15,
  },
  mitochondrion: {
    name: 'Митохондрия',
    category: 'metabolism',
    slots: 1,
    asset: 'mitochondrion.png',
    width: 10,
    height: 12,
    defaultAnchors: [
      { x: -0.2, y: -0.18 },
      { x: 0.2, y: 0.18 },
      { x: 0.18, y: -0.25 },
    ],
    maxAtpBonus: 25,
    atpRegenBonus: 1.2,
  },
  nucleus: {
    name: 'Клеточное ядро',
    category: 'special',
    slots: 2,
    asset: 'nucleus.png',
    width: 18,
    height: 18,
    defaultAnchors: [{ x: 0, y: 0 }],
    capacityBonus: 3,
  },
  lysosomes: {
    name: 'Лизосомы',
    category: 'metabolism',
    slots: 1,
    asset: 'lysosomes.png',
    width: 9,
    height: 9,
    defaultAnchors: [
      { x: 0.2, y: -0.05 },
      { x: -0.2, y: 0.22 },
      { x: -0.18, y: -0.28 },
    ],
    healingMultiplierBonus: 0.5,
  },
};

export const BALANCE = {
  cell: {
    maxHp: 100,
    maxMembrane: 30,
    maxAtp: 60,
    atpRegenPerSecond: 3,
    speed: 70,
    capacity: 8,
    categoryLimits: {
      movement: 3,
      metabolism: 6,
    },
    width: 24.4,
    height: 48,
    deformation: {
      idleAmplitude: 0.015,
      maxStretch: 0.08,
      idleFrequency: 1.2,
      responsePerSecond: 6,
      noseNarrowing: 0.12,
      rearBulge: 0.12,
      cytoplasmShift: 1.5,
      meshColumns: 6,
      meshRows: 10,
    },
  },
  garage: {
    initialInventory: {
      flagellum: 4,
      mitochondrion: 3,
      nucleus: 1,
      lysosomes: 3,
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
