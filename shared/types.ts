export interface Vector2 {
  x: number;
  y: number;
}

export interface CellStats {
  hp: number;
  maxHp: number;
  membrane: number;
  maxMembrane: number;
  atp: number;
  maxAtp: number;
}

export type OrganelleType = 'flagellum' | 'mitochondrion' | 'nucleus' | 'lysosomes';
export type OrganelleCategory = 'movement' | 'metabolism' | 'special';

export interface OrganelleDefinition {
  name: string;
  category: OrganelleCategory;
  slots: number;
  asset: string;
  width: number;
  height: number;
  placement: 'internal' | 'external';
  externalMount?: {
    minY: number;
    maxY: number;
    assetAnchor: Vector2;
  };
  defaultAnchors: readonly Vector2[];
  speedMultiplier?: number;
  turnSpeedBonus?: number;
  maxAtpBonus?: number;
  atpRegenBonus?: number;
  capacityBonus?: number;
  healingMultiplierBonus?: number;
}

export interface InstalledOrganelle {
  id: number;
  type: OrganelleType;
  anchor: Vector2;
  rotation: number;
}

export interface DerivedCellStats {
  speed: number;
  turnSpeed: number;
  maxAtp: number;
  atpRegenPerSecond: number;
  capacity: number;
  usedSlots: number;
  healingMultiplier: number;
}
