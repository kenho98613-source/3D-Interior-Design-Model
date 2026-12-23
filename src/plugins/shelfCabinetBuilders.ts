import * as THREE from 'three';
import type { FurnitureCatalogItem } from '../types/model';
import { JOINERY } from '../data/joineryCatalog';
import { DOOR, addDoorRow, addLed, finish, oak } from './builtInItemBuilders';
import { BOARD, Boxes, addFrame, addShelves, bookMats, furnish } from './joineryParts';
import { makeMat, shadeHex, type ProceduralBuilderFn } from './proceduralBuilders';

/**
 * Shelves and cabinets for the wall, and a free-standing rack. +Z is the front and y = 0 the
 * underside, which for a piece on the wall is not the floor.
 */

const shelvesOf = (item: FurnitureCatalogItem, fallback: number) =>
  item.optionValues?.shelves ?? fallback;

const iron = () => makeMat('#4A3D33', 0.45, 0.55);

/** Things along the top of a board, in groups with room between them */
function addThings(group: THREE.Group, boxes: Boxes, w: number, y: number, clear: number, d: number, seed: number, x = 0) {
  const mats = bookMats();
  const groups = Math.max(1, Math.round(w / 0.75));
  const pitch = w / groups;
  for (let i = 0; i < groups; i++) {
    furnish(group, boxes, mats, {
      x: x - w / 2 + pitch * (i + 0.5),
      w: Math.min(0.55, pitch * 0.8),
      y,
      clear,
      z: 0,
      d,
      // Books and ornaments only: storage boxes look lost on a bare board
      seed: (seed + i) % 2,
    });
  }
}

const buildSingle =
  (light: boolean): ProceduralBuilderFn =>
  (item, colorHex) => {
    const group = new THREE.Group();
    const boxes = new Boxes();
    const { width: w, depth: d, height: h } = item.dimensions;
    boxes.add(finish(colorHex), w, h, d, 0, h / 2, 0);
    addThings(group, boxes, w, h, item.headroom ?? 0.3, d, 0);
    if (light) addLed(group, [w - 0.06, 0.004, 0.014], [0, 0.001, -d / 2 + 0.05], 2.2);
    boxes.drawInto(group);
    return group;
  };

const buildStack =
  (rails: boolean): ProceduralBuilderFn =>
  (item, colorHex) => {
    const group = new THREE.Group();
    const boxes = new Boxes();
    const { width: w, depth: d, height: h } = item.dimensions;
    const wood = finish(colorHex);
    const t = JOINERY.wallBoard;
    const count = Math.max(2, shelvesOf(item, 3));
    const step = (h - t) / (count - 1);
    const railD = rails ? 0.02 : 0;
    for (let i = 0; i < count; i++) {
      const y = i * step;
      boxes.add(wood, w, t, d - railD, 0, y + t / 2, railD / 2);
      addThings(group, boxes, w, y + t, i < count - 1 ? step - t : (item.headroom ?? 0.3), d - railD, i);
    }
    if (rails) {
      const metal = iron();
      const inset = Math.min(0.15, w * 0.12);
      const spans = Math.max(1, Math.ceil((w - inset * 2) / 0.8));
      for (let r = 0; r <= spans; r++) {
        const x = -w / 2 + inset + ((w - inset * 2) * r) / spans;
        boxes.add(metal, 0.025, h, railD, x, h / 2, -d / 2 + railD / 2);
        for (let i = 0; i < count; i++) boxes.add(metal, 0.012, 0.022, d - 0.05, x, Math.max(0.011, i * step - 0.011), -0.015);
      }
    }
    boxes.drawInto(group);
    return group;
  };

/** Short boards that step left and right on the way up */
function buildStaggered(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const wood = finish(colorHex);
  const t = JOINERY.wallBoard;
  const count = Math.max(2, shelvesOf(item, 3));
  const step = (h - t) / (count - 1);
  const boardW = w * 0.6;
  for (let i = 0; i < count; i++) {
    const x = (i % 2 ? 1 : -1) * ((w - boardW) / 2);
    boxes.add(wood, boardW, t, d, x, i * step + t / 2, 0);
    addThings(group, boxes, boardW, i * step + t, i < count - 1 ? step - t : (item.headroom ?? 0.3), d, i, x);
  }
  boxes.drawInto(group);
  return group;
}

function buildOpen(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const mat = finish(colorHex);
  addFrame(boxes, { w, y: 0, h, z: 0, d, mat, back: finish(colorHex) });
  addShelves(group, boxes, {
    x: 0, w: w - BOARD * 2, y: BOARD, top: h - BOARD, z: 0.002, d: d - 0.012, shelves: shelvesOf(item, 0), mat,
  });
  boxes.drawInto(group);
  return group;
}

function buildDoors(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const sideW = w * 0.32;
  const midW = w - sideW * 2;
  for (const s of [-1, 1]) {
    const x = s * (w / 2 - sideW / 2);
    boxes.add(makeMat(shadeHex(colorHex, -0.04), 0.5), sideW, h, d - DOOR, x, h / 2, -DOOR / 2);
    const row = new THREE.Group();
    row.position.x = x;
    addDoorRow(row, { w: sideW, y: 0, h, z: d / 2 - DOOR, count: Math.max(1, Math.round(sideW / 0.5)), mat: paint });
    group.add(row);
  }
  addFrame(boxes, { w: midW, y: 0, h, z: 0, d, mat: wood, back: wood });
  addShelves(group, boxes, {
    x: 0, w: midW - BOARD * 2, y: BOARD, top: h - BOARD, z: 0.002, d: d - 0.012, shelves: shelvesOf(item, 0), mat: wood,
  });
  addLed(group, [w - 0.08, 0.004, 0.014], [0, 0.001, -d / 2 + 0.06], 2);
  boxes.drawInto(group);
  return group;
}

function buildMetal(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const wood = finish(colorHex);
  const metal = iron();
  const post = 0.02;
  const low = 0.1;
  const frames = w > 1.2 ? [-1, 0, 1] : [-1, 1];
  for (const s of frames) {
    const x = s * (w / 2 - post / 2);
    for (const sz of [-1, 1]) boxes.add(metal, post, h, post, x, h / 2, sz * (d / 2 - post / 2));
    for (const y of [low - 0.01, h - BOARD - 0.01]) boxes.add(metal, post, post, d - post * 2, x, y, 0);
  }
  const boardD = d - 0.004;
  const boardW = w - post * 2;
  boxes.add(wood, boardW, BOARD, boardD, 0, low + BOARD / 2, 0);
  boxes.add(wood, boardW, BOARD, boardD, 0, h - BOARD / 2, 0);
  addShelves(group, boxes, {
    x: 0, w: boardW, y: low + BOARD, top: h - BOARD, z: 0, d: boardD, shelves: shelvesOf(item, 3), mat: wood, dividers: false, seed: 2,
  });
  boxes.drawInto(group);
  return group;
}

export const SHELF_CABINET_BUILDERS: Record<string, ProceduralBuilderFn> = {
  wall_shelf_single: buildSingle(false),
  wall_shelf_led: buildSingle(true),
  wall_shelf_multi: buildStack(false),
  wall_shelf_bracket: buildStack(true),
  wall_shelf_staggered: buildStaggered,
  wall_cabinet_open: buildOpen,
  wall_cabinet_doors: buildDoors,
  shelf_metal: buildMetal,
};
