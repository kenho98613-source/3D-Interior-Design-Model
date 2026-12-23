import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type {
  FurnitureCatalogItem,
  FurnitureCategory,
  FurniturePlugin,
  RoomId,
} from '../types/model';
import { BUILTIN_PROCEDURAL_BUILDERS } from './proceduralBuilders';
import { BUILT_IN_ITEM_BUILDERS } from './builtInItemBuilders';
import { DESK_UNIT_BUILDERS } from './deskUnitBuilders';
import { ENTRY_CABINET_BUILDERS } from './entryCabinetBuilders';
import { EXPANDED_PROCEDURAL_BUILDERS } from './expandedBuilders';
import { SHELF_CABINET_BUILDERS } from './shelfCabinetBuilders';
import { TABLE_CABINET_BUILDERS } from './tableCabinetBuilders';
import { TV_WALL_BUILDERS } from './tvWallBuilders';

/**
 * Extensible Furniture Plugin Registry, Parametric Item Creator & GLB Runtime Loader
 * Exclusive ownership for `furniture-plugin-eng`
 */
export type ProceduralFurnitureBuilder = (
  item: FurnitureCatalogItem,
  colorHex: string
) => THREE.Group;

const builderRegistry = new Map<string, ProceduralFurnitureBuilder>();

/** Default procedural generator key per furniture category */
export const CATEGORY_DEFAULT_GENERATOR: Record<FurnitureCategory, string> = {
  sofa: 'sofa_modular',
  table: 'table_pedestal',
  tv: 'tv_floating_rounded',
  bed: 'bed_platform_master',
  wardrobe: 'wardrobe_c_shape',
  desk: 'desk_pc_workstation',
  vanity: 'vanity_floating_legless',
  chair: 'chair_ergo',
  dining: 'dining_foldable',
  rug: 'rug_rect',
  helper: 'helper_loft_bed',
  cabinet: 'entry_tall_niche',
  lighting: 'lamp_floor_pleated',
  decor: 'plant_olive',
  coffee_table: 'table_pedestal',
  tv_console: 'tv_floating_rounded',
  desk_chair: 'desk_oak',
  appliance: 'fridge_slim',
};

// Register all built-in Cream Atelier, Nordic Oak & Wave 2 Expanded procedural builders
for (const [key, builder] of Object.entries(BUILTIN_PROCEDURAL_BUILDERS)) {
  builderRegistry.set(key, builder);
}
for (const [key, builder] of Object.entries(EXPANDED_PROCEDURAL_BUILDERS)) {
  builderRegistry.set(key, builder);
}
for (const [key, builder] of Object.entries({
  ...BUILT_IN_ITEM_BUILDERS,
  ...TV_WALL_BUILDERS,
  ...ENTRY_CABINET_BUILDERS,
  ...TABLE_CABINET_BUILDERS,
  ...SHELF_CABINET_BUILDERS,
  ...DESK_UNIT_BUILDERS,
})) {
  builderRegistry.set(key, builder);
}
if (BUILTIN_PROCEDURAL_BUILDERS.wardrobe_flush) {
  builderRegistry.set('wardrobe_cream_3door', BUILTIN_PROCEDURAL_BUILDERS.wardrobe_flush);
}

export function registerProceduralBuilder(
  key: string,
  builder: ProceduralFurnitureBuilder
): void {
  builderRegistry.set(key, builder);
}

export function getProceduralBuilder(
  key?: string
): ProceduralFurnitureBuilder | undefined {
  if (!key) return undefined;
  return builderRegistry.get(key);
}

export function listProceduralGenerators(): string[] {
  return Array.from(builderRegistry.keys());
}

/**
 * Resolves the best procedural builder for a catalog item:
 * 1) Exact match on `item.generatorKey`
 * 2) Category default builder (so custom parametric plugins render richly)
 * 3) Clean rounded fallback mesh
 */
export function getProceduralBuilderForItem(
  item: FurnitureCatalogItem
): ProceduralFurnitureBuilder {
  if (item.generatorKey) {
    const exact = builderRegistry.get(item.generatorKey);
    if (exact) return exact;
  }
  const catDefaultKey = CATEGORY_DEFAULT_GENERATOR[item.category];
  if (catDefaultKey) {
    const byCategory = builderRegistry.get(catDefaultKey);
    if (byCategory) return byCategory;
  }
  return buildFallbackMesh;
}

/**
 * Clean fallback PBR mesh when a custom generator or GLB model fails or is loading.
 */
export function buildFallbackMesh(
  item: FurnitureCatalogItem,
  colorHex: string,
  opts?: { wireframe?: boolean; opacity?: number }
): THREE.Group {
  const group = new THREE.Group();
  const { width, depth, height } = item.dimensions;
  const w = Math.max(0.12, width);
  const d = Math.max(0.12, depth);
  const h = Math.max(0.04, height);

  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex || '#EFE8DC',
    roughness: 0.65,
    metalness: 0.04,
    wireframe: opts?.wireframe ?? false,
    transparent: (opts?.opacity ?? 1) < 1,
    opacity: opts?.opacity ?? 1,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = h * 0.5;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  group.add(mesh);

  // Subtle top bevel trim so even fallback boxes feel cohesive in the cream palette
  const trimGeo = new THREE.BoxGeometry(w * 0.96, Math.min(0.02, h * 0.15), d * 0.96);
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#DEC19A',
    roughness: 0.52,
    metalness: 0.04,
    transparent: (opts?.opacity ?? 1) < 1,
    opacity: opts?.opacity ?? 1,
  });
  const trim = new THREE.Mesh(trimGeo, trimMat);
  trim.position.y = h + Math.min(0.01, h * 0.075);
  trim.castShadow = true;
  trim.receiveShadow = true;
  group.add(trim);

  return group;
}

// ---------------------------------------------------------------------------
// Custom Parametric Plugin Creator & Validator
// ---------------------------------------------------------------------------

export interface ParametricPluginInput {
  nameZh: string;
  nameEn?: string;
  category: FurnitureCategory;
  width: number;
  depth: number;
  height: number;
  colorHex?: string;
  roomHint?: RoomId;
  generatorKey?: string;
  descriptionZh?: string;
  pluginId?: string;
  author?: string;
}

const VALID_CATEGORIES = new Set<FurnitureCategory>([
  'sofa',
  'table',
  'tv',
  'rug',
  'bed',
  'wardrobe',
  'desk',
  'vanity',
  'chair',
  'dining',
  'helper',
  'cabinet',
  'lighting',
  'decor',
  'coffee_table',
  'tv_console',
  'desk_chair',
]);

function clampDim(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val) || val <= 0) return fallback;
  return Math.min(max, Math.max(min, val));
}

function sanitizeHexColor(hex?: string, fallback = '#EFE8DC'): string {
  if (!hex) return fallback;
  const trimmed = hex.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed.toUpperCase();
  if (/^#[0-9a-fA-F]{3}$/.test(trimmed)) {
    const [, r, g, b] = trimmed;
    return `#${r}${r}${g}${g}${b}${b}`.toUpperCase();
  }
  return fallback;
}

/**
 * Validates and constructs a custom parametric FurnitureCatalogItem (and optional plugin metadata)
 * so the Plugin Creator UI or JSON imports can register brand-new furniture at runtime.
 */
export function createParametricPluginItem(input: ParametricPluginInput): {
  plugin: FurniturePlugin;
  item: FurnitureCatalogItem;
} {
  const category: FurnitureCategory = VALID_CATEGORIES.has(input.category)
    ? input.category
    : 'decor';
  const colorHex = sanitizeHexColor(input.colorHex, '#EFE8DC');
  const width = clampDim(input.width, 0.15, 3.2, 0.8);
  const depth = clampDim(input.depth, 0.15, 3.2, 0.6);
  const height = clampDim(
    input.height,
    category === 'rug' ? 0.01 : 0.15,
    2.5,
    category === 'rug' ? 0.015 : 0.75
  );

  const safeNameZh = (input.nameZh || '').trim() || '自訂奶油傢私';
  const safeNameEn = (input.nameEn || '').trim() || safeNameZh;
  const stamp = Date.now();
  const pluginId = input.pluginId || 'custom-parametric-studio';
  const itemId = `custom-${category}-${stamp}-${Math.floor(Math.random() * 1000)}`;

  const resolvedGenerator =
    input.generatorKey && builderRegistry.has(input.generatorKey)
      ? input.generatorKey
      : CATEGORY_DEFAULT_GENERATOR[category];

  const defaultRoomHint: RoomId =
    input.roomHint ??
    (category === 'bed' || category === 'wardrobe' || category === 'vanity'
      ? 'master'
      : category === 'helper'
        ? 'helper'
        : category === 'desk_chair' || category === 'desk' || category === 'chair'
          ? 'single'
          : 'living');

  const plugin: FurniturePlugin = {
    id: pluginId,
    name: 'Custom Parametric Studio',
    nameZh: '自訂參數化傢私外掛',
    version: '1.0.0',
    author: input.author || 'User Studio',
    sourceType: 'procedural',
    enabled: true,
    categories: [
      'sofa',
      'table',
      'tv',
      'coffee_table',
      'tv_console',
      'bed',
      'wardrobe',
      'desk',
      'vanity',
      'chair',
      'desk_chair',
      'dining',
      'helper',
      'rug',
      'lighting',
      'decor',
    ],
    descriptionZh: '透過參數化 Plugin 建立器動態生成的自訂尺寸與色調傢私。',
  };

  const item: FurnitureCatalogItem = {
    id: itemId,
    pluginId,
    nameZh: safeNameZh,
    nameEn: safeNameEn,
    category,
    roomHint: defaultRoomHint,
    dimensions: { width, depth, height },
    defaultColor: colorHex,
    swatches: [
      { id: 'custom-primary', nameZh: '自訂主色', hex: colorHex, roughness: 0.72 },
      { id: 'cream', nameZh: '溫潤奶白', hex: '#F2ECE4', roughness: 0.65 },
      { id: 'oak', nameZh: '淺原木橡木', hex: '#DEC19A', roughness: 0.54 },
      { id: 'greige', nameZh: '暖奶咖灰', hex: '#C6B9A2', roughness: 0.58 },
    ],
    estimatedPriceHKD: [0, 0],
    sourceType: 'procedural',
    generatorKey: resolvedGenerator,
    descriptionZh:
      input.descriptionZh?.trim() ||
      `自訂參數化傢私（${Math.round(width * 1000)} × ${Math.round(depth * 1000)} × ${Math.round(height * 1000)} mm）`,
    tags: ['自訂 Plugin', '參數化模型'],
  };

  return { plugin, item };
}

// ---------------------------------------------------------------------------
// External .glb / .gltf Runtime Loader with Auto-Center, Ground & Scale
// ---------------------------------------------------------------------------

const gltfLoader = new GLTFLoader();
const glbTemplateCache = new Map<string, Promise<THREE.Group>>();

/**
 * Loads an external `.glb` or `.gltf` (including local `blob:` URLs) via Three.js GLTFLoader,
 * normalizes it to target `dimensions` (auto-centered in X/Z, grounded at `min.y = 0`,
 * uniformly scaled to fit target bounds, and configured for soft shadows).
 */
export async function loadGlbModel(
  url: string,
  targetDimensions: { width: number; depth: number; height: number }
): Promise<THREE.Group> {
  if (!url) {
    throw new Error('Missing GLB URL');
  }

  let templatePromise = glbTemplateCache.get(url);
  if (!templatePromise) {
    templatePromise = new Promise<THREE.Group>((resolve, reject) => {
      gltfLoader.load(
        url,
        (gltf) => {
          resolve(gltf.scene);
        },
        undefined,
        (err) => {
          glbTemplateCache.delete(url);
          reject(err instanceof Error ? err : new Error('GLB load failed'));
        }
      );
    });
    glbTemplateCache.set(url, templatePromise);
  }

  const template = await templatePromise;
  const cloned = template.clone(true);

  // Clone materials so per-instance color tinting or disposal never mutates cached templates
  cloned.traverse((node) => {
    if ((node as THREE.Mesh).isMesh) {
      const mesh = node as THREE.Mesh;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      if (Array.isArray(mesh.material)) {
        mesh.material = mesh.material.map((m) => m.clone());
      } else if (mesh.material) {
        mesh.material = mesh.material.clone();
      }
    }
  });

  // Compute raw bounding box
  cloned.updateMatrixWorld(true);
  const rawBox = new THREE.Box3().setFromObject(cloned);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  rawBox.getSize(rawSize);
  rawBox.getCenter(rawCenter);

  const wrapper = new THREE.Group();
  wrapper.name = 'glb-normalized-root';

  if (
    rawBox.isEmpty() ||
    !Number.isFinite(rawSize.x) ||
    !Number.isFinite(rawSize.y) ||
    !Number.isFinite(rawSize.z)
  ) {
    wrapper.add(cloned);
    return wrapper;
  }

  // Uniform scale so the model fits cleanly inside targetDimensions without distorting aspect ratio
  const safeX = Math.max(rawSize.x, 1e-4);
  const safeY = Math.max(rawSize.y, 1e-4);
  const safeZ = Math.max(rawSize.z, 1e-4);
  const scaleFactor = Math.min(
    targetDimensions.width / safeX,
    targetDimensions.height / safeY,
    targetDimensions.depth / safeZ
  );

  cloned.scale.multiplyScalar(scaleFactor);
  cloned.position.set(
    -rawCenter.x * scaleFactor,
    -rawBox.min.y * scaleFactor,
    -rawCenter.z * scaleFactor
  );

  wrapper.add(cloned);
  wrapper.updateMatrixWorld(true);
  return wrapper;
}

/**
 * Safely disposes geometries and materials of a dynamically created Three.js Object3D
 * without disposing shared singleton textures.
 */
export function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const mat of mats) {
        mat?.dispose();
      }
    }
  });
}
