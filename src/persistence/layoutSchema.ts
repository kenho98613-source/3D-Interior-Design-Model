import {
  DEFAULT_CATALOG_ITEMS,
  DEFAULT_PLUGINS,
  FRAMING_PLAN,
  inferRoomFromPosition,
} from '../store/useModelStore';
import { TV_WALL_FURNITURE } from '../data/tvWall';
import { ceilingHeightOver, dimensionsOf } from '../furniture/placement';
import type {
  FurnitureCatalogItem,
  FurnitureCategory,
  FurnitureDimensions,
  FurnitureInstance,
  FurnitureMaterialSwatch,
  FurniturePlugin,
  LightingPreset,
  RoomId,
} from '../types/model';

/**
 * Version of the saved layout format, shared by the browser autosave and exported files.
 * Files exported before versioning existed carry no `schemaVersion` and are read as version 0.
 * Bump this, and convert older data in `parseLayout`, whenever a stored field changes meaning.
 */
export const LAYOUT_SCHEMA_VERSION = 4;

/** From this version on the cabinets of the TV wall are furniture instead of fixed joinery */
const MOVABLE_TV_WALL_VERSION = 4;

/** Everything a user can change. Framing Plan (structural) data is never part of a layout. */
export interface LayoutState {
  furniture: FurnitureInstance[];
  lightingPreset: LightingPreset;
  /** Items the user added; the built-in catalog always comes from the code. */
  customItems: FurnitureCatalogItem[];
  customPlugins: FurniturePlugin[];
}

export type ParseResult =
  | { ok: true; layout: LayoutState; skippedCount: number }
  | { ok: false; error: string };

const MAX_FURNITURE = 1000;

const CATEGORIES: ReadonlySet<string> = new Set(
  Object.keys({
    sofa: true,
    table: true,
    tv: true,
    rug: true,
    bed: true,
    wardrobe: true,
    desk: true,
    vanity: true,
    chair: true,
    dining: true,
    helper: true,
    cabinet: true,
    lighting: true,
    decor: true,
    coffee_table: true,
    tv_console: true,
    desk_chair: true,
    appliance: true,
  } satisfies Record<FurnitureCategory, true>)
);
const ROOM_IDS: ReadonlySet<string> = new Set(FRAMING_PLAN.rooms.map((r) => r.id));
const BUILT_IN_ITEM_IDS: ReadonlySet<string> = new Set(DEFAULT_CATALOG_ITEMS.map((i) => i.id));
const BUILT_IN_PLUGIN_IDS: ReadonlySet<string> = new Set(DEFAULT_PLUGINS.map((p) => p.id));

/** Catalog items that no longer exist, and the closest one that replaces them. */
const REPLACED_ITEM_IDS: Readonly<Record<string, string>> = {
  'helper-bed-storage': 'bed-single-storage',
};

type Raw = Record<string, unknown>;

const isRecord = (v: unknown): v is Raw =>
  typeof v === 'object' && v !== null && !Array.isArray(v);
const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
const isId = (v: unknown): v is string =>
  typeof v === 'string' && v.length > 0 && v.length <= 200;
const isFiniteNumber = (v: unknown): v is number =>
  typeof v === 'number' && Number.isFinite(v);
const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
const text = (v: unknown, fallback: string) =>
  typeof v === 'string' && v ? v.slice(0, 500) : fallback;
const hex = (v: unknown, fallback: string) =>
  typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : fallback;
const isCategory = (v: unknown): v is FurnitureCategory =>
  typeof v === 'string' && CATEGORIES.has(v);
const isRoomId = (v: unknown): v is RoomId => typeof v === 'string' && ROOM_IDS.has(v);

function parseCustomItem(raw: unknown): FurnitureCatalogItem | null {
  if (!isRecord(raw) || !isId(raw.id) || BUILT_IN_ITEM_IDS.has(raw.id)) return null;
  const dims = raw.dimensions;
  if (!isCategory(raw.category) || !isRecord(dims)) return null;
  const { width, depth, height } = dims;
  if (!isFiniteNumber(width) || !isFiniteNumber(depth) || !isFiniteNumber(height)) return null;

  const nameZh = text(raw.nameZh, '自訂傢私');
  const defaultColor = hex(raw.defaultColor, '#EFE8DC');
  const swatches = asArray(raw.swatches)
    .filter(isRecord)
    .slice(0, 20)
    .map(
      (s, i): FurnitureMaterialSwatch => ({
        id: text(s.id, `swatch-${i}`),
        nameZh: text(s.nameZh, '自訂'),
        hex: hex(s.hex, defaultColor),
        ...(isFiniteNumber(s.roughness) ? { roughness: clamp(s.roughness, 0, 1) } : {}),
        ...(isFiniteNumber(s.metalness) ? { metalness: clamp(s.metalness, 0, 1) } : {}),
      })
    );

  // `glbUrl` is deliberately not read: a blob URL dies with the page that created it.
  return {
    id: raw.id,
    pluginId: text(raw.pluginId, 'custom-glb-loader'),
    nameZh,
    nameEn: text(raw.nameEn, nameZh),
    category: raw.category,
    roomHint: isRoomId(raw.roomHint) ? raw.roomHint : 'living',
    dimensions: {
      width: clamp(width, 0.05, 6),
      depth: clamp(depth, 0.05, 6),
      height: clamp(height, 0.005, 3),
    },
    defaultColor,
    swatches,
    estimatedPriceHKD: [0, 0],
    sourceType: raw.sourceType === 'glb' ? 'glb' : 'procedural',
    ...(typeof raw.generatorKey === 'string' ? { generatorKey: raw.generatorKey } : {}),
    descriptionZh: text(raw.descriptionZh, ''),
    tags: asArray(raw.tags)
      .filter((t): t is string => typeof t === 'string')
      .slice(0, 20),
  };
}

function parseCustomPlugin(raw: unknown): FurniturePlugin | null {
  if (!isRecord(raw) || !isId(raw.id) || BUILT_IN_PLUGIN_IDS.has(raw.id)) return null;
  const name = text(raw.name, raw.id);
  return {
    id: raw.id,
    name,
    nameZh: text(raw.nameZh, name),
    version: text(raw.version, '1.0.0'),
    author: text(raw.author, ''),
    sourceType: raw.sourceType === 'glb' ? 'glb' : 'procedural',
    enabled: raw.enabled !== false,
    categories: asArray(raw.categories).filter(isCategory),
    descriptionZh: text(raw.descriptionZh, ''),
  };
}

function parseSize(raw: unknown): Partial<FurnitureDimensions> | undefined {
  if (!isRecord(raw)) return undefined;
  const size: { -readonly [axis in keyof FurnitureDimensions]?: number } = {};
  for (const axis of ['width', 'depth', 'height'] as const) {
    const value = raw[axis];
    if (isFiniteNumber(value)) size[axis] = clamp(value, 0.05, 6);
  }
  return Object.keys(size).length > 0 ? size : undefined;
}

function parseInstance(
  raw: unknown,
  itemsById: ReadonlyMap<string, FurnitureCatalogItem>
): FurnitureInstance | null {
  if (!isRecord(raw) || !isId(raw.instanceId) || !isId(raw.catalogId)) return null;
  const catalogId = Object.prototype.hasOwnProperty.call(REPLACED_ITEM_IDS, raw.catalogId)
    ? REPLACED_ITEM_IDS[raw.catalogId]
    : raw.catalogId;
  const item = itemsById.get(catalogId);
  if (!item || !Array.isArray(raw.position)) return null;
  const [rawX, rawY, rawZ] = raw.position as unknown[];
  if (!isFiniteNumber(rawX) || !isFiniteNumber(rawY) || !isFiniteNumber(rawZ)) return null;

  // Valid positions are kept exactly; only a centre point outside the flat is pulled back in.
  const { envelope, netCeilingHeightM } = FRAMING_PLAN;
  const x = clamp(rawX, envelope.minX, envelope.maxX);
  const y = clamp(rawY, 0, netCeilingHeightM);
  const z = clamp(rawZ, envelope.minZ, envelope.maxZ);

  const size = parseSize(raw.size);
  const inst: FurnitureInstance = {
    instanceId: raw.instanceId,
    catalogId,
    roomId: isRoomId(raw.roomId) ? raw.roomId : inferRoomFromPosition(x, z),
    position: [x, y, z],
    rotationY: isFiniteNumber(raw.rotationY) ? raw.rotationY : 0,
    colorHex: hex(raw.colorHex, item.defaultColor),
    ...(isFiniteNumber(raw.scale) ? { scale: clamp(raw.scale, 0.1, 5) } : {}),
    ...(raw.locked === true ? { locked: true } : {}),
    ...(size ? { size } : {}),
  };
  if (item.mount !== 'ceiling') return inst;
  // The ceiling may have moved since the save (survey values), so hang the piece again
  const { width, depth, height } = dimensionsOf(item, inst);
  const top = ceilingHeightOver(x, z, width, depth, inst.rotationY);
  return { ...inst, position: [x, top - height, z] };
}

function uniqueBy<T>(values: T[], key: (value: T) => string): T[] {
  return [...new Map(values.map((v) => [key(v), v])).values()];
}

const notNull = <T,>(v: T | null): v is T => v !== null;

/**
 * Turn untrusted saved data into a layout that is safe to render. Only known fields are copied,
 * so nothing in a save can reach the Framing Plan or replace built-in catalog items.
 */
export function parseLayout(raw: unknown): ParseResult {
  if (!isRecord(raw) || !Array.isArray(raw.furniture)) {
    return { ok: false, error: '佈局資料格式不正確（缺少傢俬清單）' };
  }
  const version = raw.schemaVersion ?? 0;
  if (!isFiniteNumber(version) || version < 0) {
    return { ok: false, error: '佈局資料的版本號不正確' };
  }
  if (version > LAYOUT_SCHEMA_VERSION) {
    return { ok: false, error: '佈局資料來自較新版本，請重新整理頁面更新程式後再試' };
  }
  if (raw.unitCode !== undefined && raw.unitCode !== FRAMING_PLAN.unitCode) {
    return { ok: false, error: '這個佈局屬於另一個單位' };
  }

  const customItems = uniqueBy(
    asArray(raw.customItems).map(parseCustomItem).filter(notNull),
    (i) => i.id
  );
  const customPlugins = uniqueBy(
    asArray(raw.customPlugins).map(parseCustomPlugin).filter(notNull),
    (p) => p.id
  );
  const itemsById = new Map(
    [...DEFAULT_CATALOG_ITEMS, ...customItems].map((i) => [i.id, i] as const)
  );
  const furniture = uniqueBy(
    raw.furniture
      .slice(0, MAX_FURNITURE)
      .map((f) => parseInstance(f, itemsById))
      .filter(notNull),
    (f) => f.instanceId
  );
  if (raw.furniture.length > 0 && furniture.length === 0) {
    return { ok: false, error: '佈局資料內沒有可讀取的傢俬' };
  }

  const skippedCount = raw.furniture.length - furniture.length;
  if (version < MOVABLE_TV_WALL_VERSION) {
    furniture.push(...TV_WALL_FURNITURE.map((f) => parseInstance(f, itemsById)).filter(notNull));
  }

  return {
    ok: true,
    layout: {
      furniture,
      lightingPreset:
        raw.lightingPreset === 'warm-evening' || raw.lightingPreset === 'morning'
          ? raw.lightingPreset
          : 'daylight',
      customItems,
      customPlugins,
    },
    skippedCount,
  };
}

/** The parts of the app state that make up a layout. */
export interface LayoutSource {
  furniture: FurnitureInstance[];
  lightingPreset: LightingPreset;
  catalogItems: FurnitureCatalogItem[];
  plugins: FurniturePlugin[];
}

/** Plain JSON-ready form of a layout. */
export function serializeLayout(state: LayoutSource) {
  return {
    schemaVersion: LAYOUT_SCHEMA_VERSION,
    unitCode: FRAMING_PLAN.unitCode,
    lightingPreset: state.lightingPreset,
    furniture: state.furniture,
    customItems: state.catalogItems
      .filter((i) => !BUILT_IN_ITEM_IDS.has(i.id))
      .map(({ glbUrl: _glbUrl, ...item }) => item),
    customPlugins: state.plugins.filter((p) => !BUILT_IN_PLUGIN_IDS.has(p.id)),
  };
}
