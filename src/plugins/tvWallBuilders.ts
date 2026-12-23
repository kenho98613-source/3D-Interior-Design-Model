import * as THREE from 'three';
import type { FurnitureCatalogItem } from '../types/model';
import { DOOR, GAP, addDoorRow, addLed, box, finish, oak } from './builtInItemBuilders';
import { addMesh, createRoundedSlabGeo, makeMat, shadeHex, type ProceduralBuilderFn } from './proceduralBuilders';

/**
 * The TV wall as separate movable pieces: overhead cabinet, glass display cabinets and oak slat
 * panel. Local axes: +Z is the front, y = 0 is the underside.
 */

/** Top of the closed drawers; lines up with the top of the floating TV console */
const GLASS_BASE_H = 0.58;
/** Wished height of one display tier */
const TIER_H = 0.34;

type Vec3 = [number, number, number];

/** One small model for a display tier, standing on y = 0. */
type Collectible = (g: THREE.Group) => void;

const capsule = (r: number, len: number) => new THREE.CapsuleGeometry(r, len, 6, 12);
const ball = (r: number) => new THREE.SphereGeometry(r, 16, 14);
const disc = (top: number, bottom: number, h: number) => new THREE.CylinderGeometry(top, bottom, h, 18);

const part = (
  g: THREE.Group,
  geo: THREE.BufferGeometry,
  color: string,
  pos: Vec3,
  { rough = 0.3, metal = 0.02, rot = [0, 0, 0] as Vec3 } = {}
) => addMesh(g, geo, makeMat(color, rough, metal), pos, rot);

const mirrored = (draw: (side: 1 | -1) => void) => {
  draw(-1);
  draw(1);
};

interface MechaColors {
  legs: string;
  chest: string;
  shoulder: string;
  head: string;
  crest: string;
}

const mecha =
  (c: MechaColors): Collectible =>
  (g) => {
    part(g, disc(0.072, 0.078, 0.016), '#2A2829', [0, 0.008, 0], { metal: 0.4 });
    mirrored((s) => {
      part(g, box(0.026, 0.088, 0.032), c.legs, [s * 0.024, 0.06, 0]);
      part(g, box(0.034, 0.05, 0.036), c.shoulder, [s * 0.056, 0.14, 0], { rot: [0, 0, s * -0.2] });
      part(g, box(0.022, 0.05, 0.026), c.shoulder, [s * 0.056, 0.095, 0.005]);
      part(g, box(0.044, 0.007, 0.005), c.crest, [s * 0.02, 0.198, 0.02], {
        metal: 0.7,
        rot: [0, 0, s * -0.45],
      });
    });
    part(g, box(0.074, 0.064, 0.046), c.chest, [0, 0.132, 0], { metal: 0.3 });
    part(g, box(0.037, 0.036, 0.037), c.head, [0, 0.182, 0]);
  };

const modelCar =
  (body: string, cabin: string, turn: number): Collectible =>
  (g) => {
    g.rotation.y = turn;
    part(g, box(0.21, 0.022, 0.1), '#D8C7B0', [0, 0.011, 0], { rough: 0.5 });
    addMesh(g, createRoundedSlabGeo(0.175, 0.034, 0.076, 0.02, 0.008), makeMat(body, 0.2, 0.35), [0, 0.03, 0]);
    addMesh(g, createRoundedSlabGeo(0.088, 0.026, 0.062, 0.018, 0.008), makeMat(cabin, 0.16, 0.3), [-0.008, 0.062, 0]);
    mirrored((s) =>
      mirrored((t) =>
        part(g, disc(0.015, 0.015, 0.012), '#232224', [s * 0.052, 0.037, t * 0.036], {
          rough: 0.45,
          rot: [Math.PI / 2, 0, 0],
        })
      )
    );
  };

const vinylBear: Collectible = (g) => {
  mirrored((s) => {
    part(g, capsule(0.017, 0.042), '#D9B38C', [-0.042 + s * 0.022, 0.038, 0]);
    part(g, capsule(0.014, 0.042), '#D9B38C', [-0.042 + s * 0.044, 0.094, 0.006], { rot: [0, 0, s * -0.22] });
    part(g, ball(0.015), '#5E3A22', [-0.042 + s * 0.03, 0.2, 0]);
  });
  part(g, capsule(0.038, 0.046), '#F1EAE0', [-0.042, 0.097, 0]);
  part(g, ball(0.04), '#C88B57', [-0.042, 0.167, 0]);
  part(g, ball(0.042), '#B96A42', [0.068, 0.042, -0.015], { rough: 0.48 });
};

const astronautAndGnome: Collectible = (g) => {
  part(g, disc(0.038, 0.04, 0.016), '#E6DFD5', [-0.062, 0.008, 0.01]);
  part(g, new THREE.ConeGeometry(0.032, 0.068, 16), '#9BB09D', [-0.062, 0.05, 0.01]);
  part(g, ball(0.03), '#F7F2EA', [-0.062, 0.1, 0.01]);
  part(g, disc(0.042, 0.044, 0.016), '#D6C8B6', [0.056, 0.008, 0]);
  part(g, capsule(0.028, 0.042), '#F5F2EC', [0.056, 0.06, 0]);
  part(g, ball(0.038), '#F5F2EC', [0.056, 0.122, 0]);
  part(g, ball(0.026), '#D6A64B', [0.056, 0.122, 0.018], { rough: 0.12, metal: 0.85 });
};

const rabbitAndBear: Collectible = (g) => {
  part(g, capsule(0.03, 0.055), '#F6F1E9', [-0.055, 0.057, 0.01]);
  part(g, ball(0.034), '#F6F1E9', [-0.055, 0.122, 0.01]);
  part(g, box(0.088, 0.036, 0.082), '#E4DDD2', [0.058, 0.018, -0.01]);
  part(g, capsule(0.028, 0.042), '#B5653B', [0.058, 0.084, -0.01]);
  part(g, ball(0.032), '#B5653B', [0.058, 0.142, -0.01]);
  mirrored((s) => {
    part(g, capsule(0.009, 0.046), '#E6C9A8', [-0.055 + s * 0.014, 0.172, 0.01], { rot: [0, 0, s * -0.12] });
    part(g, ball(0.012), '#E4C198', [0.058 + s * 0.024, 0.168, -0.01]);
  });
};

const bricksAndRobot: Collectible = (g) => {
  part(g, box(0.095, 0.064, 0.075), '#E5D8C5', [-0.048, 0.032, 0], { rough: 0.45 });
  part(g, box(0.038, 0.05, 0.045), '#C89E72', [-0.07, 0.089, 0], { rough: 0.45 });
  part(g, disc(0.018, 0.018, 0.04), '#9BB0A1', [-0.023, 0.084, 0.008]);
  part(g, box(0.054, 0.072, 0.04), '#6D869A', [0.064, 0.036, 0.01], { metal: 0.45 });
  part(g, box(0.04, 0.034, 0.036), '#E6DCCE', [0.064, 0.089, 0.01]);
  part(g, disc(0.003, 0.003, 0.022), '#C8533D', [0.064, 0.117, 0.01]);
};

/** From the bottom tier up */
const COLLECTIONS: Record<'left' | 'right', readonly Collectible[]> = {
  left: [
    astronautAndGnome,
    modelCar('#7C9482', '#25282C', 0.24),
    vinylBear,
    mecha({ legs: '#F3F2EE', chest: '#2F528F', shoulder: '#F5F3EF', head: '#F5F4F0', crest: '#E2B24C' }),
  ],
  right: [
    bricksAndRobot,
    rabbitAndBear,
    modelCar('#A84632', '#F2ECE2', -0.22),
    mecha({ legs: '#3B3A3E', chest: '#CFAF82', shoulder: '#E6D5BD', head: '#343337', crest: '#6CE5D2' }),
  ],
};

const clearGlass = (opacity: number) =>
  new THREE.MeshPhysicalMaterial({
    color: '#F5FAF9',
    transparent: true,
    opacity,
    roughness: 0.06,
    metalness: 0.1,
    depthWrite: false,
  });

const buildGlassDisplay =
  (side: 'left' | 'right'): ProceduralBuilderFn =>
  (item: FurnitureCatalogItem, colorHex: string) => {
    const group = new THREE.Group();
    const { width: w, depth: d, height: h } = item.dimensions;
    const paint = finish(colorHex);
    const wood = oak();
    const alu = makeMat('#CDB79E', 0.3, 0.55);
    const wall = 0.018;
    const plinth = 0.06;
    const deck = 0.016;
    const glassH = h - GLASS_BASE_H;
    const midY = GLASS_BASE_H + glassH / 2;
    const frontZ = d / 2;
    const doors = w > 0.55 ? 2 : 1;

    // Closed drawers on a recessed plinth
    addMesh(group, box(w - 0.012, plinth, d - 0.04), makeMat('#B5A898', 0.7), [0, plinth / 2, -0.02]);
    addMesh(group, box(w, GLASS_BASE_H - deck - plinth, d - DOOR), makeMat(shadeHex(colorHex, -0.04), 0.5), [
      0,
      (plinth + GLASS_BASE_H - deck) / 2,
      -DOOR / 2,
    ]);
    const drawerH = (GLASS_BASE_H - deck - plinth) / 2;
    for (const row of [0, 1]) {
      addDoorRow(group, { w, y: plinth + row * drawerH, h: drawerH, z: frontZ - DOOR, count: doors, mat: paint });
    }
    addMesh(group, box(w, deck, d), wood, [0, GLASS_BASE_H - deck / 2, 0]);

    // Showcase: oak back, painted sides and top
    const boxD = d - 0.018;
    addMesh(group, box(w - wall * 2, glassH - wall, 0.018), wood, [0, midY - wall / 2, -d / 2 + 0.009]);
    for (const s of [-1, 1]) {
      addMesh(group, box(wall, glassH, boxD), paint, [s * (w / 2 - wall / 2), midY, -0.009]);
      addLed(group, [0.008, glassH - 0.06, 0.01], [s * (w / 2 - wall - 0.005), midY, frontZ - 0.042], 1.7);
    }
    addMesh(group, box(w - wall * 2, wall, boxD), paint, [0, h - wall / 2, -0.009]);
    addLed(group, [w - 0.06, 0.008, 0.016], [0, h - wall - 0.005, 0], 1.6);

    // Glass shelves, each tier with its own models
    const tiers = Math.max(2, Math.round(glassH / TIER_H));
    const columns = Math.max(1, Math.floor((w - wall * 2) / 0.27));
    const collection = COLLECTIONS[side];
    const other = COLLECTIONS[side === 'left' ? 'right' : 'left'];
    for (let t = 0; t < tiers; t++) {
      const y = GLASS_BASE_H + (glassH * t) / tiers;
      if (t > 0) {
        addMesh(group, box(w - wall * 2 - 0.004, 0.008, d - 0.05), clearGlass(0.42), [0, y, -0.006], [0, 0, 0], false);
        addMesh(group, box(w - wall * 2 - 0.006, 0.0085, 0.004), makeMat('#DCE6E4', 0.18), [0, y, d / 2 - 0.029]);
      }
      for (let c = 0; c < columns; c++) {
        const model = new THREE.Group();
        const set = c % 2 === 0 ? collection : other;
        set[(t + (c >> 1)) % set.length](model);
        model.position.set(-w / 2 + (w * (c + 0.5)) / columns, y + (t > 0 ? 0.005 : 0.001), -0.01);
        group.add(model);
      }
    }

    // Aluminium-framed glass doors
    const pitch = w / doors;
    const z = frontZ - 0.008;
    for (let i = 0; i < doors; i++) {
      const x = -w / 2 + pitch * (i + 0.5);
      for (const s of [-1, 1]) {
        addMesh(group, box(0.016, glassH - GAP, 0.016), alu, [x + s * (pitch / 2 - 0.009), midY, z]);
        addMesh(group, box(pitch - 0.036, 0.016, 0.016), alu, [x, midY + s * (glassH / 2 - 0.01), z]);
      }
      addMesh(group, box(pitch - 0.036, glassH - 0.036, 0.005), clearGlass(0.16), [x, midY, z], [0, 0, 0], false);
      // Handle towards the TV, or in the middle of a pair
      const hand = doors === 2 ? (i === 0 ? 1 : -1) : side === 'left' ? 1 : -1;
      addMesh(group, box(0.01, 0.16, 0.012), makeMat('#B59B7D', 0.28, 0.68), [
        x + hand * (pitch / 2 - 0.02),
        GLASS_BASE_H + Math.min(0.48, glassH / 2),
        frontZ + 0.006,
      ]);
    }
    return group;
  };

function buildOverheadCabinet(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  addMesh(group, box(w, h, d - DOOR), makeMat(shadeHex(colorHex, -0.04), 0.5), [0, h / 2, -DOOR / 2]);
  // Doors stop short of the underside, which leaves the finger pull
  const lip = 0.012;
  addDoorRow(group, {
    w,
    y: lip,
    h: h - lip,
    z: d / 2 - DOOR,
    count: Math.max(1, Math.round(w / 0.55)),
    mat: finish(colorHex),
  });
  addLed(group, [w - 0.06, 0.008, 0.016], [0, -0.004, -d / 2 + 0.09], 1.7);
  return group;
}

function buildSlatPanel(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const backing = 0.006;
  addMesh(group, box(w, h, backing), makeMat('#8A6C4F', 0.75), [0, h / 2, -d / 2 + backing / 2]);
  const slat = 0.022;
  const count = Math.max(2, Math.round((w - slat) / 0.038) + 1);
  const wood = finish(colorHex);
  for (let i = 0; i < count; i++) {
    addMesh(group, box(slat, h, d - backing), wood, [
      -w / 2 + slat / 2 + ((w - slat) * i) / (count - 1),
      h / 2,
      backing / 2,
    ]);
  }
  return group;
}

export const TV_WALL_BUILDERS: Record<string, ProceduralBuilderFn> = {
  tv_glass_display_left: buildGlassDisplay('left'),
  tv_glass_display_right: buildGlassDisplay('right'),
  ceiling_tv_overhead: buildOverheadCabinet,
  tv_slat_panel: buildSlatPanel,
};
