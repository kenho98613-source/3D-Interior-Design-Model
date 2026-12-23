import * as THREE from 'three';
import type { FurnitureCatalogItem } from '../types/model';
import { JOINERY } from '../data/joineryCatalog';
import { DOOR, addDoorRow, addLed, box, finish, oak } from './builtInItemBuilders';
import { BOARD, Boxes, addFrame, addPlinth, addShelves } from './joineryParts';
import { addMesh, makeMat, shadeHex, type ProceduralBuilderFn } from './proceduralBuilders';

/** Cabinets whose number of shelves the user chooses. +Z is the front, y = 0 the underside. */

const shelvesOf = (item: FurnitureCatalogItem, fallback: number) =>
  item.optionValues?.shelves ?? fallback;

function buildOpen(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const mat = finish(colorHex);
  const y = JOINERY.shelfPlinth;
  addPlinth(boxes, w, y, d);
  addFrame(boxes, { w, y, h: h - y, z: 0, d, mat, back: finish(colorHex) });
  addShelves(group, boxes, {
    x: 0, w: w - BOARD * 2, y: y + BOARD, top: h - BOARD, z: 0.002, d: d - 0.012, shelves: shelvesOf(item, 4), mat,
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
  const y = JOINERY.shelfPlinth;
  const top = JOINERY.shelfDoors;
  addPlinth(boxes, w, y, d);
  boxes.add(makeMat(shadeHex(colorHex, -0.04), 0.5), w, top - y, d - DOOR, 0, (y + top) / 2, -DOOR / 2);
  addDoorRow(group, { w, y, h: top - y, z: d / 2 - DOOR, count: Math.max(2, Math.round(w / 0.45)), mat: paint, pullY: 0.52 });
  addFrame(boxes, { w, y: top, h: h - top, z: 0, d, mat: paint, back: wood });
  const inner = w - BOARD * 2;
  const undersides = addShelves(group, boxes, {
    x: 0, w: inner, y: top + BOARD, top: h - BOARD, z: -0.01, d: d - 0.036, shelves: shelvesOf(item, 3), mat: wood,
  });
  for (const under of [...undersides, h - BOARD]) {
    addLed(group, [inner - 0.04, 0.006, 0.01], [0, under - 0.004, -d / 2 + 0.03], 1.6);
  }
  boxes.drawInto(group);
  return group;
}

function buildGlass(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const y = JOINERY.shelfPlinth;
  const boxD = d - DOOR;
  addPlinth(boxes, w, y, d);
  addFrame(boxes, { w, y, h: h - y, z: -DOOR / 2, d: boxD, mat: paint, back: wood });
  const inner = w - BOARD * 2;
  addShelves(group, boxes, {
    x: 0, w: inner, y: y + BOARD, top: h - BOARD, z: -DOOR / 2 - 0.01, d: boxD - 0.04, shelves: shelvesOf(item, 4), mat: wood, seed: 1,
  });
  for (const s of [-1, 1]) {
    addLed(group, [0.006, h - y - 0.08, 0.01], [s * (inner / 2 - 0.004), (y + h) / 2, d / 2 - DOOR - 0.016], 1.5);
  }
  // Painted door frames around clear glass
  const doors = Math.max(1, Math.round(w / 0.5));
  const pitch = w / doors;
  const doorH = h - y - 0.004;
  const rail = 0.035;
  const glass = makeMat('#EAF3F4', 0.06, 0.05, { transparent: true, opacity: 0.16 });
  for (let i = 0; i < doors; i++) {
    const x = -w / 2 + pitch * (i + 0.5);
    const z = d / 2 - DOOR / 2;
    const doorW = pitch - 0.004;
    for (const s of [-1, 1]) {
      boxes.add(paint, rail, doorH, DOOR, x + s * (doorW / 2 - rail / 2), y + doorH / 2, z);
      boxes.add(paint, doorW - rail * 2, rail, DOOR, x, y + doorH / 2 + s * (doorH / 2 - rail / 2), z);
    }
    addMesh(group, box(doorW - rail * 2, doorH - rail * 2, 0.005), glass, [x, y + doorH / 2, z], [0, 0, 0], false, false);
  }
  boxes.drawInto(group);
  return group;
}

function buildMetal(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const wood = finish(colorHex);
  const iron = makeMat('#4A3D33', 0.45, 0.55);
  const post = 0.02;
  const low = 0.1;
  const frames = w > 1.2 ? [-1, 0, 1] : [-1, 1];
  for (const s of frames) {
    const x = s * (w / 2 - post / 2);
    for (const sz of [-1, 1]) boxes.add(iron, post, h, post, x, h / 2, sz * (d / 2 - post / 2));
    for (const y of [low - 0.01, h - BOARD - 0.01]) boxes.add(iron, post, post, d - post * 2, x, y, 0);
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

function buildCeiling(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const mat = finish(colorHex);
  addFrame(boxes, { w, y: 0, h, z: 0, d, mat, back: finish(colorHex) });
  addShelves(group, boxes, {
    x: 0, w: w - BOARD * 2, y: BOARD, top: h - BOARD, z: 0.002, d: d - 0.012, shelves: shelvesOf(item, 1), mat,
  });
  addLed(group, [w - 0.08, 0.006, 0.014], [0, -0.003, d / 2 - 0.06], 1.8);
  boxes.drawInto(group);
  return group;
}

export const SHELF_CABINET_BUILDERS: Record<string, ProceduralBuilderFn> = {
  shelf_open: buildOpen,
  shelf_doors: buildDoors,
  shelf_glass: buildGlass,
  shelf_metal: buildMetal,
  ceiling_shelf: buildCeiling,
};
