import * as THREE from 'three';
import type { FurnitureCatalogItem } from '../types/model';
import { JOINERY } from '../data/joineryCatalog';
import { DOOR, addDoorRow, addLed, box, finish, oak, shadow, steel } from './builtInItemBuilders';
import { decor } from './entryCabinetBuilders';
import { BOARD, Boxes, addCrockery, addPlinth } from './joineryParts';
import { addMesh, makeMat, shadeHex, type ProceduralBuilderFn } from './proceduralBuilders';

/**
 * Cabinets with a table that folds or slides away. +Z is the front, y = 0 the floor. The depth of
 * the item includes the opened table (`reach`); each builder works around the middle of the
 * cabinet alone, and `place` moves the result back so that the whole footprint is centred.
 */

const TABLE_TOP = JOINERY.desk;
const LEAF = 0.025;
const PLINTH = 0.08;

function bodyOf(item: FurnitureCatalogItem) {
  const { width: w, depth, height: h } = item.dimensions;
  const reach = item.reach ?? 0;
  return { w, h, d: depth - reach, reach };
}

function place(group: THREE.Group, reach: number): THREE.Group {
  const root = new THREE.Group();
  group.position.z = -reach / 2;
  root.add(group);
  return root;
}

const inside = (hex: string) => makeMat(shadeHex(hex, -0.04), 0.5);

/** U-shaped leg frame under the far end of a table */
function addLegFrame(boxes: Boxes, mat: THREE.Material, w: number, z: number, top: number) {
  for (const s of [-1, 1]) boxes.add(mat, 0.035, top, 0.03, s * (w / 2 - 0.06), top / 2, z);
  boxes.add(mat, w - 0.155, 0.03, 0.02, 0, top - 0.02, z);
}

// ---------------------------------------------------------------------------
// Fold-down leaf that closes a lit niche; shared with the fold-down desk
// ---------------------------------------------------------------------------

export interface FoldDown {
  /** Length of the leaf from the hinge: its reach plus the thickness of the doors */
  leaf: number;
  nicheShelves: number;
  /** A table stands on a leg frame, a short desk hangs on two steel stays */
  support: 'legs' | 'stays';
  fill: (group: THREE.Group, x: number, w: number, y: number, z: number, level: number) => void;
}

export function buildFoldDown(item: FurnitureCatalogItem, colorHex: string, spec: FoldDown): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { w, h, d, reach } = bodyOf(item);
  const paint = finish(colorHex);
  const wood = oak();
  const front = d / 2 - DOOR;
  const nicheTop = TABLE_TOP + spec.leaf;
  const doors = Math.max(2, Math.round(w / 0.45));
  const innerW = w - BOARD * 2;

  addPlinth(boxes, w, PLINTH, d);
  const baseH = TABLE_TOP - LEAF - PLINTH;
  boxes.add(inside(colorHex), w, baseH, d - DOOR, 0, PLINTH + baseH / 2, -DOOR / 2);
  addDoorRow(group, { w, y: PLINTH, h: baseH, z: front, count: doors, mat: paint, pullY: baseH - 0.14 });
  boxes.add(wood, w, LEAF, d - DOOR, 0, TABLE_TOP - LEAF / 2, -DOOR / 2);

  // Shallow lit niche, deep enough behind the closed leaf for plates or a laptop
  const nicheD = d - 0.05;
  const nicheZ = -d / 2 + nicheD / 2;
  for (const s of [-1, 1]) {
    boxes.add(paint, BOARD, nicheTop - TABLE_TOP, d - 0.002, s * (w / 2 - BOARD / 2), (TABLE_TOP + nicheTop) / 2, -0.001);
  }
  boxes.add(wood, innerW, nicheTop - TABLE_TOP, 0.01, 0, (TABLE_TOP + nicheTop) / 2, -d / 2 + 0.005);
  const step = (nicheTop - TABLE_TOP) / (spec.nicheShelves + 1);
  for (let i = 0; i <= spec.nicheShelves; i++) {
    const y = TABLE_TOP + i * step;
    if (i > 0) boxes.add(wood, innerW, BOARD, nicheD - 0.02, 0, y - BOARD / 2, nicheZ);
    addLed(group, [innerW - 0.04, 0.006, 0.01], [0, y + step - BOARD - 0.004, -d / 2 + 0.03], 1.7);
    spec.fill(group, 0, innerW, y, nicheZ, i);
  }

  const topH = h - nicheTop;
  boxes.add(inside(colorHex), w, topH, d - DOOR, 0, nicheTop + topH / 2, -DOOR / 2);
  addDoorRow(group, { w, y: nicheTop, h: topH, z: front, count: doors, mat: paint, pullY: 0.13 });

  const leafW = innerW - 0.006;
  if (reach > 0) {
    // Hinged on the front edge of the niche floor
    boxes.add(wood, leafW, LEAF, spec.leaf, 0, TABLE_TOP - LEAF / 2, front + spec.leaf / 2);
    if (spec.support === 'legs') {
      addLegFrame(boxes, finish(colorHex), leafW, d / 2 + reach - 0.12, TABLE_TOP - LEAF);
    } else {
      const from = new THREE.Vector3(0, TABLE_TOP + 0.3, d / 2 - 0.05);
      const to = new THREE.Vector3(0, TABLE_TOP, d / 2 + reach * 0.62);
      const length = from.distanceTo(to);
      const lean = Math.atan2(to.z - from.z, to.y - from.y);
      for (const s of [-1, 1]) {
        addMesh(group, box(0.008, length, 0.012), steel(), [s * (leafW / 2 - 0.008), (from.y + to.y) / 2, (from.z + to.z) / 2], [lean, 0, 0]);
      }
    }
  } else {
    const leafZ = d / 2 - DOOR / 2;
    boxes.add(paint, leafW, spec.leaf - 0.006, DOOR, 0, TABLE_TOP + spec.leaf / 2, leafZ);
    addMesh(group, box(0.16, 0.012, 0.006), steel(), [0, nicheTop - 0.06, d / 2 + 0.001]);
  }
  boxes.drawInto(group);
  return place(group, reach);
}

const buildFoldTall: ProceduralBuilderFn = (item, colorHex) =>
  buildFoldDown(item, colorHex, {
    leaf: 1.2 + DOOR,
    nicheShelves: 2,
    support: 'legs',
    fill: (g, x, w, y, z, level) => {
      if (level === 1) addCrockery(g, x, w, y, z);
      else if (level === 0) {
        decor.bowl(g, [x - w * 0.25, y, z]);
        decor.vase(g, [x + w * 0.28, y, z]);
      } else {
        decor.frame(g, [x - w * 0.28, y, z]);
        decor.books(g, [x + w * 0.2, y, z]);
      }
    },
  });

// ---------------------------------------------------------------------------
// Table that slides out of the cabinet in up to three sections
// ---------------------------------------------------------------------------

const BAY_W = 0.8;
const COUNTER = 0.9;

/** The table, its bay and the drawers beside it, up to the counter. */
function addPullOutBase(group: THREE.Group, boxes: Boxes, item: FurnitureCatalogItem, colorHex: string, counterY: number) {
  const { w, d, reach } = bodyOf(item);
  const paint = finish(colorHex);
  const wood = oak();
  const front = d / 2 - DOOR;
  const bayX = -w / 2 + BAY_W / 2;
  const sideW = w - BAY_W;
  const sideX = w / 2 - sideW / 2;
  const bayTop = TABLE_TOP + 0.03;

  // Bay: sides, back and floor, so that the open cabinet shows a real hollow
  const hollow = makeMat(shadeHex(colorHex, -0.16), 0.7);
  for (const s of [-1, 1]) {
    boxes.add(paint, BOARD, bayTop, d - DOOR, bayX + s * (BAY_W / 2 - BOARD / 2), bayTop / 2, -DOOR / 2);
  }
  boxes.add(hollow, BAY_W - BOARD * 2, bayTop, 0.01, bayX, bayTop / 2, -d / 2 + 0.005);

  // Drawers and a door beside the bay
  addPlinth(boxes, sideW, PLINTH, d, sideX);
  const sideH = bayTop - PLINTH;
  boxes.add(inside(colorHex), sideW, sideH, d - DOOR, sideX, PLINTH + sideH / 2, -DOOR / 2);
  const columns = Math.max(1, Math.round(sideW / 0.6));
  const row = new THREE.Group();
  row.position.x = sideX;
  for (let i = 0; i < 3; i++) {
    addDoorRow(row, { w: sideW, y: PLINTH + (sideH * i) / 3, h: sideH / 3 - 0.01, z: front, count: columns, mat: paint });
    for (let c = 0; c < columns; c++) {
      const x = -sideW / 2 + (sideW * (c + 0.5)) / columns;
      addMesh(row, box(0.12, 0.01, 0.012), steel(), [x, PLINTH + (sideH * (i + 1)) / 3 - 0.05, d / 2 - 0.004]);
    }
  }
  group.add(row);

  // Shallow drawers across the whole width, over the table
  const drawerH = counterY - 0.022 - bayTop;
  if (drawerH > 0.05) {
    boxes.add(inside(colorHex), w, drawerH, d - DOOR, 0, bayTop + drawerH / 2, -DOOR / 2);
    addDoorRow(group, { w, y: bayTop, h: drawerH - 0.008, z: front, count: Math.max(2, Math.round(w / 0.7)), mat: paint });
  }
  boxes.add(wood, w, 0.022, d, 0, counterY - 0.011, 0);

  // Table: an end panel on castors closes the bay when it is pushed home
  const tableW = BAY_W - BOARD * 2 - 0.012;
  const panelZ = d / 2 + reach - DOOR / 2;
  const castor = 0.045;
  boxes.add(paint, tableW, TABLE_TOP - castor, DOOR, bayX, castor + (TABLE_TOP - castor) / 2, panelZ);
  for (const s of [-1, 1]) {
    addMesh(group, new THREE.CylinderGeometry(0.02, 0.02, 0.016, 16), shadow(), [bayX + s * (tableW / 2 - 0.06), 0.02, panelZ - 0.022], [0, 0, Math.PI / 2]);
  }
  addMesh(group, box(0.2, 0.012, 0.008), steel(), [bayX, TABLE_TOP - 0.09, panelZ + DOOR / 2 - 0.003]);
  if (reach > 0) {
    // Sections of at most 400 mm stack inside the cabinet; the seams stay visible
    const sections = Math.ceil(reach / 0.4 - 0.01);
    const run = reach - DOOR;
    for (let i = 0; i < sections; i++) {
      const length = run / sections;
      boxes.add(wood, tableW, LEAF, length - 0.003, bayX, TABLE_TOP - LEAF / 2, d / 2 + length * (i + 0.5));
    }
    for (const s of [-1, 1]) {
      boxes.add(steel(), 0.02, 0.035, run + d * 0.6, bayX + s * (tableW / 2 - 0.05), TABLE_TOP - LEAF - 0.0175, d / 2 + run / 2 - d * 0.3);
    }
  }
  return { paint, wood };
}

function buildPullTall(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { w, h, d, reach } = bodyOf(item);
  const { paint, wood } = addPullOutBase(group, boxes, item, colorHex, COUNTER);
  const nicheTop = 1.5;

  // Open counter for the coffee machine and kettle
  for (const s of [-1, 1]) {
    boxes.add(paint, BOARD, nicheTop - COUNTER, d - DOOR, s * (w / 2 - BOARD / 2), (COUNTER + nicheTop) / 2, -DOOR / 2);
  }
  boxes.add(wood, w - BOARD * 2, nicheTop - COUNTER, 0.012, 0, (COUNTER + nicheTop) / 2, -d / 2 + 0.006);
  addLed(group, [w - 0.08, 0.008, 0.014], [0, nicheTop - 0.005, d / 2 - 0.08], 2);
  addCoffeeCorner(group, -w / 2 + 0.24, COUNTER, -0.03);
  const shelfW = w * 0.45;
  const shelfX = w / 2 - BOARD - shelfW / 2;
  boxes.add(wood, shelfW, BOARD, 0.2, shelfX, 1.24, -d / 2 + 0.112);
  addCrockery(group, shelfX, shelfW, 1.249, -d / 2 + 0.11);
  decor.vase(group, [w / 2 - 0.2, COUNTER, 0.02], 0.8);

  const topH = h - nicheTop;
  boxes.add(inside(colorHex), w, topH, d - DOOR, 0, nicheTop + topH / 2, -DOOR / 2);
  addDoorRow(group, { w, y: nicheTop, h: topH, z: d / 2 - DOOR, count: Math.max(2, Math.round(w / 0.45)), mat: paint, pullY: 0.16 });
  boxes.drawInto(group);
  return place(group, reach);
}

function buildPullLow(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { w, h, reach } = bodyOf(item);
  addPullOutBase(group, boxes, item, colorHex, h);
  addCoffeeCorner(group, -w / 2 + 0.24, h, -0.03);
  decor.bowl(group, [0.05, h, 0.02]);
  decor.vase(group, [w / 2 - 0.2, h, -0.02], 1.1);
  boxes.drawInto(group);
  return place(group, reach);
}

/** Espresso machine with two cups */
function addCoffeeCorner(group: THREE.Group, x: number, y: number, z: number) {
  const body = makeMat('#EFE6D8', 0.3, 0.1);
  const dark = makeMat('#3C3630', 0.4, 0.2);
  addMesh(group, box(0.22, 0.03, 0.26), body, [x, y + 0.015, z]);
  addMesh(group, box(0.22, 0.27, 0.12), body, [x, y + 0.165, z - 0.07]);
  addMesh(group, box(0.22, 0.09, 0.26), body, [x, y + 0.285, z]);
  addMesh(group, new THREE.CylinderGeometry(0.028, 0.024, 0.04, 18), steel(), [x, y + 0.22, z + 0.06]);
  addMesh(group, box(0.018, 0.016, 0.11), dark, [x, y + 0.222, z + 0.13]);
  for (const dx of [0, 0.19]) {
    addMesh(group, new THREE.CylinderGeometry(0.03, 0.022, 0.05, 18), makeMat('#FBF8F2', 0.4), [x + dx, y + (dx ? 0.025 : 0.056), z + 0.06]);
  }
}

// ---------------------------------------------------------------------------
// Two leaves that hang folded on the front of a slim cabinet
// ---------------------------------------------------------------------------

const DROP_LEAF = 0.6;

function addDropLeaves(boxes: Boxes, wood: THREE.Material, leg: THREE.Material, w: number, d: number, reach: number) {
  const leafW = w - 0.02;
  const recess = LEAF * 2 + 0.006;
  if (reach === 0) {
    for (const i of [0, 1]) {
      boxes.add(wood, leafW, DROP_LEAF - 0.004, LEAF, 0, TABLE_TOP - LEAF - DROP_LEAF / 2, d / 2 - recess + LEAF / 2 + i * (LEAF + 0.004));
    }
    return;
  }
  const leaves = Math.round(reach / DROP_LEAF);
  for (let i = 0; i < leaves; i++) {
    boxes.add(wood, leafW, LEAF, DROP_LEAF - 0.003, 0, TABLE_TOP - LEAF / 2, d / 2 + DROP_LEAF * (i + 0.5));
  }
  // With one leaf up, the second one stays folded under it
  if (leaves === 1) {
    boxes.add(wood, leafW - 0.01, LEAF, DROP_LEAF - 0.01, 0, TABLE_TOP - LEAF * 1.5 - 0.003, d / 2 + DROP_LEAF / 2);
  }
  addLegFrame(boxes, leg, leafW, d / 2 + reach - 0.08, TABLE_TOP - LEAF * (leaves === 1 ? 2 : 1) - 0.003);
}

const buildSlim =
  (tall: boolean): ProceduralBuilderFn =>
  (item, colorHex) => {
    const group = new THREE.Group();
    const boxes = new Boxes();
    const { w, h, d, reach } = bodyOf(item);
    const paint = finish(colorHex);
    const wood = oak();
    const recess = LEAF * 2 + 0.006;
    const lowD = d - recess;
    const lowZ = -recess / 2;
    const doors = Math.max(2, Math.round(w / 0.45));
    const lowTop = TABLE_TOP - LEAF;

    addPlinth(boxes, w, PLINTH, lowD, 0, lowZ);
    boxes.add(inside(colorHex), w, lowTop - PLINTH, lowD - DOOR, 0, (PLINTH + lowTop) / 2, lowZ - DOOR / 2);
    addDoorRow(group, { w, y: PLINTH, h: lowTop - PLINTH, z: lowZ + lowD / 2 - DOOR, count: doors, mat: paint });
    boxes.add(wood, w, LEAF, d, 0, TABLE_TOP - LEAF / 2, 0);
    addDropLeaves(boxes, wood, paint, w, d, reach);

    if (!tall) {
      const drawerH = h - 0.022 - TABLE_TOP;
      boxes.add(inside(colorHex), w, drawerH, d - DOOR, 0, TABLE_TOP + drawerH / 2, -DOOR / 2);
      addDoorRow(group, { w, y: TABLE_TOP, h: drawerH - 0.008, z: d / 2 - DOOR, count: 2, mat: paint });
      boxes.add(wood, w, 0.022, d, 0, h - 0.011, 0);
      decor.books(group, [-w * 0.25, h, 0]);
      decor.vase(group, [w * 0.3, h, 0], 1.1);
    } else {
      const nicheTop = 1.55;
      for (const s of [-1, 1]) {
        boxes.add(paint, BOARD, nicheTop - TABLE_TOP, d - DOOR, s * (w / 2 - BOARD / 2), (TABLE_TOP + nicheTop) / 2, -DOOR / 2);
      }
      boxes.add(wood, w - BOARD * 2, nicheTop - TABLE_TOP, 0.01, 0, (TABLE_TOP + nicheTop) / 2, -d / 2 + 0.005);
      boxes.add(wood, w - BOARD * 2, BOARD, d - 0.06, 0, 1.2, -0.025);
      addLed(group, [w - 0.08, 0.006, 0.01], [0, 1.2 - BOARD / 2 - 0.004, -d / 2 + 0.03], 1.7);
      addLed(group, [w - 0.08, 0.006, 0.01], [0, nicheTop - 0.004, -d / 2 + 0.03], 1.7);
      addCrockery(group, 0, w - 0.06, 1.2 + BOARD / 2, -0.03);
      decor.tray(group, [-w * 0.24, TABLE_TOP, 0]);
      decor.vase(group, [w * 0.3, TABLE_TOP, 0]);
      const topH = h - nicheTop;
      boxes.add(inside(colorHex), w, topH, d - DOOR, 0, nicheTop + topH / 2, -DOOR / 2);
      addDoorRow(group, { w, y: nicheTop, h: topH, z: d / 2 - DOOR, count: doors, mat: paint, pullY: 0.16 });
    }
    boxes.drawInto(group);
    return place(group, reach);
  };

// ---------------------------------------------------------------------------
// Rolling butterfly table: a leaf on both long sides, drawers at the ends
// ---------------------------------------------------------------------------

function buildButterfly(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { w, h, d, reach } = bodyOf(item);
  const paint = finish(colorHex);
  const wheel = shadow();
  const castor = 0.06;
  const side = LEAF + 0.004;
  const bodyD = d - side * 2;
  const bodyTop = h - LEAF;
  const up = Math.round(reach / DROP_LEAF);

  const endW = 0.02;
  boxes.add(inside(colorHex), w - endW * 2, bodyTop - castor, bodyD, 0, (castor + bodyTop) / 2, 0);
  for (const s of [-1, 1]) {
    // Three drawers in each end, where an opened leaf never covers them
    const drawerH = (bodyTop - castor) / 3;
    for (let i = 0; i < 3; i++) {
      const y = castor + drawerH * (i + 0.5);
      boxes.add(paint, endW, drawerH - 0.006, bodyD, s * (w / 2 - endW / 2), y, 0);
      addMesh(group, box(0.008, 0.01, 0.1), steel(), [s * (w / 2 - 0.002), y + drawerH / 2 - 0.05, 0]);
    }
    for (const sz of [-1, 1]) {
      addMesh(group, new THREE.CylinderGeometry(0.028, 0.028, 0.02, 18), wheel, [s * (w / 2 - 0.07), 0.028, sz * (bodyD / 2 - 0.03)], [Math.PI / 2, 0, 0]);
    }
  }
  boxes.add(paint, w, LEAF, d, 0, h - LEAF / 2, 0);

  [1, -1].forEach((sz, i) => {
    if (i < up) {
      boxes.add(paint, w, LEAF, DROP_LEAF - 0.003, 0, h - LEAF / 2, sz * (d / 2 + DROP_LEAF / 2));
      // Gate leg swung out from the cart
      const z = sz * (d / 2 + DROP_LEAF - 0.12);
      addLegFrame(boxes, paint, w * 0.7, z, h - LEAF);
      boxes.add(paint, 0.03, 0.03, DROP_LEAF - 0.12, 0, h - LEAF - 0.03, sz * (d / 2 + DROP_LEAF / 2 - 0.06));
    } else {
      boxes.add(paint, w, DROP_LEAF - 0.004, LEAF, 0, h - LEAF - DROP_LEAF / 2, sz * (d / 2 - LEAF / 2));
    }
  });
  decor.bowl(group, [0, h, 0]);
  boxes.drawInto(group);
  // The back leaf opens behind the cart, so the cart rolls to the middle of the footprint
  return place(group, up === 1 ? reach : 0);
}

export const TABLE_CABINET_BUILDERS: Record<string, ProceduralBuilderFn> = {
  table_fold_tall: buildFoldTall,
  table_pull_tall: buildPullTall,
  table_pull_low: buildPullLow,
  table_slim_tall: buildSlim(true),
  table_slim_low: buildSlim(false),
  table_butterfly: buildButterfly,
};
