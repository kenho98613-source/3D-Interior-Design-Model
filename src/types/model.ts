export type CameraMode = '3d' | '2d' | 'fp';

export type RoomId = 'living' | 'master' | 'single' | 'helper' | 'kitchen' | 'bath';

export type LightingPreset = 'daylight' | 'warm-evening' | 'morning';

export type Vec2Tuple = [number, number];
export type Vec3Tuple = [number, number, number];

export type WallCategory =
  | 'structural'
  | 'exterior_precast'
  | 'vbk_wet_zone'
  | 'interior_partition'
  | 'glass_sliding_partition';

export interface WallSegment {
  readonly id: string;
  readonly label: string;
  readonly start: Vec2Tuple;
  readonly end: Vec2Tuple;
  readonly thickness: number;
  readonly height: number;
  readonly category: WallCategory;
  readonly locked: boolean;
  readonly materialHint?: string;
}

export interface WindowOpening {
  readonly id: string;
  readonly label: string;
  readonly wallId: string;
  readonly start: Vec2Tuple;
  readonly end: Vec2Tuple;
  readonly width: number;
  readonly sillHeight: number;
  readonly height: number;
  readonly orientation: string;
  readonly isFixedStatutory: boolean;
  readonly hasAcPlatform?: boolean;
  readonly acPlatformBounds?: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly locked: true;
  readonly note?: string;
}

export type DoorStyleId =
  | 'cream-sliding'
  | 'wood-sliding'
  | 'glass-sliding'
  | 'glass-folding'
  | 'cream-hinged'
  | 'wood-hinged'
  | 'none';

/**
 * Directions are relative to the wall the door is in. Walls run from their west or north end
 * (`start`) to their east or south end (`end`).
 */
export interface DoorLeaf {
  readonly style: DoorStyleId;
  /** Jamb with the hinges; for sliding doors, the end the leaf slides towards */
  readonly hinge: 'start' | 'end';
  /**
   * Side of the wall the leaf opens to or hangs on: 1 is south of a west-east wall and west of a
   * north-south wall, -1 is the opposite side
   */
  readonly side: 1 | -1;
}

/** A door in a movable partition */
export interface PartitionDoor extends DoorLeaf {
  /** From the start of the wall to the nearest edge of the opening, in metres */
  readonly offset: number;
  readonly width: number;
}

export type PartitionKind = 'solid' | 'glass';

/** A wall the user may move. Always runs along X or Z, with `start` at the lower coordinate. */
export interface PartitionWall {
  readonly id: string;
  readonly label: string;
  readonly kind: PartitionKind;
  readonly start: Vec2Tuple;
  readonly end: Vec2Tuple;
  readonly door: PartitionDoor | null;
}

/** Everything about walls and doors that the user may change. Never holds a locked wall. */
export interface InteriorLayout {
  readonly partitions: readonly PartitionWall[];
  /** Leaves of doors whose opening is fixed, by door id */
  readonly fixedDoors: Readonly<Record<string, DoorLeaf>>;
}

/** The wall or door picked for editing */
export interface SelectedPart {
  readonly type: 'wall' | 'door';
  readonly id: string;
}

export interface DoorOpening {
  readonly id: string;
  readonly label: string;
  readonly wallId: string;
  readonly start: Vec2Tuple;
  readonly end: Vec2Tuple;
  readonly width: number;
  readonly height: number;
  readonly kind: 'main_door' | 'kitchen_fire_door' | 'bathroom_door' | 'interior_door';
  /** How the leaf looks and opens; absent on the main door, which cannot be changed */
  readonly leaf?: DoorLeaf;
  readonly locked: boolean;
  readonly fireRated?: boolean;
  readonly passableInFP: boolean;
}

export interface CollisionBox {
  readonly id: string;
  readonly label?: string;
  readonly minX: number;
  readonly maxX: number;
  readonly minZ: number;
  readonly maxZ: number;
  readonly minY?: number;
  readonly maxY?: number;
  readonly locked: boolean;
  readonly category:
    | 'structural_wall'
    | 'vbk_wall'
    | 'interior_partition'
    | 'door_swing_clearance';
}

export interface RoomZone {
  readonly id: RoomId;
  readonly nameZh: string;
  readonly nameEn: string;
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly areaSqm: number;
  readonly areaSqft: number;
  readonly locked?: boolean;
  /** Set when no wall is left between this room and another one */
  readonly mergedWith?: RoomId;
  readonly fpSpawn: {
    readonly position: Vec3Tuple;
    /** Radians around Y axis; 0 looks toward -Z, PI/2 looks toward -X, -PI/2 looks toward +X, PI looks toward +Z */
    readonly yaw: number;
    readonly pitch?: number;
  };
  readonly orbitFocus: {
    readonly position: Vec3Tuple;
    readonly target: Vec3Tuple;
  };
}

export interface HelperRoomSpec {
  readonly bounds: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
  };
  readonly corridorWallClearLengthM: number;
  readonly loft: {
    readonly titleZh: string;
    readonly subtitleZh: string;
    readonly underDeckHeightM: number;
    readonly deckThicknessM: number;
  };
}

export interface PendingSurveyParams {
  readonly status: 'sales_brochure_verified_pending_handover_survey';
  readonly notesZh: string;
  readonly dropBeams: {
    readonly verified: boolean;
    readonly assumedDropM: number;
    readonly slabThicknessOptionsMm: readonly number[];
    /** Candidate beam runs along the inner face of a wall; indicative until verified */
    readonly beams: readonly {
      readonly id: string;
      readonly labelZh: string;
      readonly wallId: string;
      readonly widthM: number;
    }[];
  };
  readonly windowSillsM: {
    readonly verified: boolean;
    readonly W1: number;
    readonly W2: number;
    readonly W3: number;
    readonly W4: number;
    readonly W5: number;
  };
  readonly plasterToleranceMm: {
    readonly verified: boolean;
    readonly estimatedMm: number;
  };
  readonly mcbAndGasCoordinates: {
    readonly verified: boolean;
    readonly assumedMcbX: number;
    readonly assumedMcbZ: number;
    readonly assumedMcbY: number;
    readonly requiresToolFreeAccessPanel: boolean;
  };
  readonly acMultiSplitReadiness: {
    readonly verified: boolean;
    readonly platformCount: number;
    readonly recommendedSystem: string;
  };
  readonly approvedPartitionPlan: {
    readonly verified: boolean;
    readonly sourceDoc: string;
  };
}

export interface FramingPlanSpec {
  readonly unitCode: 'KO_HEI_COURT_3F_304';
  readonly unitNameZh: string;
  readonly unitNameEn: string;
  readonly addressZh: string;
  readonly saleableAreaSqm: number;
  readonly saleableAreaSqft: number;
  readonly netCarpetAreaSqm: number;
  readonly floorToFloorHeightM: number;
  readonly netCeilingHeightM: number;
  readonly estimatedMaterialDate: string;
  readonly envelope: {
    readonly minX: number;
    readonly maxX: number;
    readonly minZ: number;
    readonly maxZ: number;
    readonly hallMinZ: number;
    readonly hallMaxZ: number;
  };
  readonly stylePalette: {
    readonly wallCreamHex: string;
    readonly cabinetCreamHex: string;
    readonly oakFloorHex: string;
    readonly oakSlatHex: string;
    readonly greigeHex: string;
    readonly sofaOatmealHex: string;
    readonly terracottaAccentHex: string;
    readonly espressoMetalHex: string;
    readonly ledWarmHex: string;
  };
  readonly walls: readonly WallSegment[];
  readonly windows: readonly WindowOpening[];
  readonly doors: readonly DoorOpening[];
  readonly rooms: readonly RoomZone[];
  readonly helperRoom: HelperRoomSpec;
  readonly staticColliders: readonly CollisionBox[];
  readonly fpWalkColliders: readonly CollisionBox[];
  readonly pendingSurveyParams: PendingSurveyParams;
}

export type FurnitureCategory =
  | 'sofa'
  | 'table'
  | 'tv'
  | 'rug'
  | 'bed'
  | 'wardrobe'
  | 'desk'
  | 'vanity'
  | 'chair'
  | 'dining'
  | 'helper'
  | 'cabinet'
  | 'lighting'
  | 'decor'
  | 'coffee_table'
  | 'tv_console'
  | 'desk_chair'
  | 'appliance';

export interface FurnitureMaterialSwatch {
  readonly id: string;
  readonly nameZh: string;
  readonly hex: string;
  readonly roughness?: number;
  readonly metalness?: number;
}

export interface FurnitureDimensions {
  readonly width: number;
  readonly depth: number;
  readonly height: number;
}

/**
 * How a piece is fixed vertically:
 * - `ceiling`: hangs from the ceiling with nothing below it; its top always touches the ceiling
 * - `floor-to-ceiling`: stands on the floor; its height always follows the ceiling
 * - `wall`: screwed to a wall at a height the user chooses; it always faces away from that wall
 */
export type FurnitureMount = 'ceiling' | 'floor-to-ceiling' | 'wall';

/** [min, max] in metres for each size the user may change; a missing axis is fixed. */
export type SizeLimits = {
  readonly [axis in keyof FurnitureDimensions]?: readonly [number, number];
};

interface ItemOptionBase {
  readonly id: string;
  readonly labelZh: string;
  readonly default: number;
}

/** Something besides size and colour that the user may change on a placed piece */
export type ItemOption =
  /** A whole number, such as how many shelves; `noteZh` tells what the number means in practice */
  | (ItemOptionBase & {
      readonly kind: 'count';
      readonly unitZh: string;
      readonly min: number;
      readonly max: number;
      readonly noteZh?: (body: FurnitureDimensions, value: number) => string;
    })
  /** One of a few states, stored by index. `reach` is how far that state sticks out in front, in metres. */
  | (ItemOptionBase & {
      readonly kind: 'choice';
      readonly choices: readonly { readonly labelZh: string; readonly reach?: number }[];
    });

export interface FurnitureCatalogItem {
  readonly id: string;
  readonly pluginId: string;
  readonly nameZh: string;
  readonly nameEn: string;
  readonly category: FurnitureCategory;
  readonly roomHint: RoomId;
  readonly dimensions: FurnitureDimensions;
  readonly mount?: FurnitureMount;
  /** Height of the underside off the floor when a wall-hung piece is first placed, in metres */
  readonly elevation?: number;
  readonly sizeLimits?: SizeLimits;
  readonly options?: readonly ItemOption[];
  /** Set only on a placed piece, by `sizedItem`: the value of every option */
  readonly optionValues?: Readonly<Record<string, number>>;
  /** Set only on a placed piece: the part of its depth that is an opened table, not cabinet */
  readonly reach?: number;
  /** Set only on a placed wall shelf: room above it for things, up to 0.3 m */
  readonly headroom?: number;
  readonly defaultColor: string;
  readonly swatches: readonly FurnitureMaterialSwatch[];
  readonly estimatedPriceHKD: readonly [number, number];
  readonly sourceType: 'procedural' | 'glb';
  readonly generatorKey?: string;
  readonly glbUrl?: string;
  readonly descriptionZh: string;
  readonly tags: readonly string[];
}

export interface FurniturePlugin {
  readonly id: string;
  readonly name: string;
  readonly nameZh: string;
  readonly version: string;
  readonly author: string;
  readonly sourceType: 'procedural' | 'glb';
  readonly enabled: boolean;
  readonly categories: readonly FurnitureCategory[];
  readonly descriptionZh: string;
  readonly glbUrl?: string;
}

export interface FurnitureInstance {
  readonly instanceId: string;
  readonly catalogId: string;
  readonly roomId: RoomId;
  readonly position: Vec3Tuple;
  readonly rotationY: number;
  readonly colorHex: string;
  /** Sizes the user changed, in metres; the rest come from the catalog item */
  readonly size?: Partial<FurnitureDimensions>;
  /** Options the user changed; the rest have the default of the catalog item */
  readonly options?: Readonly<Record<string, number>>;
  readonly scale?: number;
  readonly locked?: boolean;
}

export interface TeleportRequest {
  readonly id: number;
  readonly targetMode?: CameraMode;
  readonly roomId?: RoomId;
  readonly position?: Vec3Tuple;
  readonly target?: Vec3Tuple;
  readonly yaw?: number;
  readonly pitch?: number;
}

export interface UserCameraState {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  mode: CameraMode;
  fps: number;
  /** Live horizontal field of view (degrees), set once the camera loop runs */
  horizontalFov?: number;
}

export interface LockedElementNotice {
  readonly id: string;
  readonly label: string;
  readonly reasonZh: string;
  readonly timestamp: number;
}

export interface MeasurementItem {
  readonly id: string;
  readonly start: Vec3Tuple;
  readonly end: Vec3Tuple;
  readonly distanceMm: number;
  readonly horizontalMm: number;
  readonly verticalMm: number;
  /** Measured on plan: the horizontal distance is the answer, whatever height was clicked */
  readonly planar: boolean;
}

