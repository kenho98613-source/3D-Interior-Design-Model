import * as THREE from 'three';
import type { FurnitureCatalogItem } from '../types/model';
import { JOINERY } from '../data/joineryCatalog';
import { DOOR, addDoorRow, addLed, box, finish, oak, steel } from './builtInItemBuilders';
import { decor } from './entryCabinetBuilders';
import { BOARD, Boxes, addFrame, addPlinth, addShelves } from './joineryParts';
import { addMesh, makeMat, shadeHex, type ProceduralBuilderFn } from './proceduralBuilders';
import { buildFoldDown } from './tableCabinetBuilders';

/** Desks with cabinets above, for the bedrooms. +Z is the side one sits at, y = 0 the floor. */

const DESK = JOINERY.desk;
const TOP = 0.03;
/** The upper cabinets stay shallow, so that nobody bumps their head */
const UPPER_D = 0.35;

const inside = (hex: string) => makeMat(shadeHex(hex, -0.04), 0.5);

interface DeskPart {
  x: number;
  w: number;
  d: number;
  /** Which ends stand on a side panel; the other end rests on a cabinet */
  panels: readonly (-1 | 1)[];
}

/** Desk top on side panels, with a flat drawer that leaves room for the knees */
function addDesk(group: THREE.Group, boxes: Boxes, paint: THREE.Material, wood: THREE.Material, { x, w, d, panels }: DeskPart) {
  boxes.add(wood, w, TOP, d, x, DESK - TOP / 2, 0);
  const panelT = 0.025;
  for (const s of panels) {
    boxes.add(paint, panelT, DESK - TOP, d - 0.02, x + s * (w / 2 - panelT / 2), (DESK - TOP) / 2, -0.01);
  }
  // Stretcher at the back keeps the panels square
  boxes.add(paint, w - panelT * 2, 0.3, 0.018, x, DESK - TOP - 0.15, -d / 2 + 0.03);
  const drawerH = 0.09;
  const drawers = w >= 1.5 ? 2 : 1;
  const drawerW = Math.min(0.6, (w - 0.1) / drawers);
  for (let i = 0; i < drawers; i++) {
    const dx = x + (i - (drawers - 1) / 2) * (drawerW + 0.01);
    boxes.add(paint, drawerW, drawerH, d - 0.12, dx, DESK - TOP - drawerH / 2, 0.02);
    addMesh(group, box(0.12, 0.008, 0.012), steel(), [dx, DESK - TOP - drawerH + 0.02, d / 2 - 0.036]);
  }
}

/** Laptop, lamp and a tray, so that the size of the desk can be read at a glance */
function addDeskThings(group: THREE.Group, x: number, w: number, z: number) {
  const alu = makeMat('#CFCAC2', 0.35, 0.5);
  addMesh(group, box(0.32, 0.014, 0.22), alu, [x, DESK + 0.007, z]);
  const lid = new THREE.Group();
  lid.position.set(x, DESK + 0.014, z - 0.11);
  lid.rotation.x = -0.28;
  addMesh(lid, box(0.32, 0.21, 0.008), alu, [0, 0.105, 0]);
  addMesh(lid, box(0.3, 0.19, 0.002), makeMat('#2F2B28', 0.2, 0.1), [0, 0.107, 0.005]);
  group.add(lid);

  const lampX = x + w / 2 - 0.16;
  const brass = makeMat('#B98F5E', 0.35, 0.55);
  addMesh(group, new THREE.CylinderGeometry(0.06, 0.065, 0.014, 28), brass, [lampX, DESK + 0.007, z - 0.06]);
  addMesh(group, new THREE.CylinderGeometry(0.006, 0.006, 0.26, 12), brass, [lampX, DESK + 0.14, z - 0.06]);
  addMesh(group, new THREE.CylinderGeometry(0.045, 0.08, 0.1, 28), makeMat('#F6EBD8', 0.7, 0, { emissive: '#FFDFAC', emissiveIntensity: 0.5 }), [lampX, DESK + 0.3, z - 0.06]);
  decor.tray(group, [x - w / 2 + 0.17, DESK, z + 0.02]);
}

/** Cabinet with doors, its back on the wall and its light over the desk */
function addUpper(group: THREE.Group, boxes: Boxes, colorHex: string, x: number, w: number, y: number, h: number, d: number, light: boolean) {
  const z = -d / 2 + UPPER_D / 2;
  boxes.add(inside(colorHex), w, h, UPPER_D - DOOR, x, y + h / 2, z - DOOR / 2);
  const row = new THREE.Group();
  row.position.x = x;
  addDoorRow(row, { w, y, h, z: z + UPPER_D / 2 - DOOR, count: Math.max(2, Math.round(w / 0.45)), mat: finish(colorHex), pullY: 0.13 });
  group.add(row);
  if (light) addLed(group, [w - 0.1, 0.008, 0.016], [x, y - 0.004, z + UPPER_D / 2 - 0.07], 2);
}

function addPegboard(group: THREE.Group, boxes: Boxes, wood: THREE.Material, x: number, w: number, y: number, h: number, wallZ: number) {
  boxes.add(wood, w, h, 0.012, x, y + h / 2, wallZ + 0.016);
  const columns = Math.floor((w - 0.06) / 0.075);
  const rows = Math.floor((h - 0.06) / 0.075);
  const holes = new THREE.InstancedMesh(new THREE.CircleGeometry(0.006, 10), makeMat('#7A5F45', 0.9), columns * rows);
  const at = new THREE.Matrix4();
  for (let i = 0; i < columns * rows; i++) {
    const c = i % columns;
    const r = Math.floor(i / columns);
    at.makeTranslation(x + (c - (columns - 1) / 2) * 0.075, y + h / 2 + (r - (rows - 1) / 2) * 0.075, wallZ + 0.0228);
    holes.setMatrixAt(i, at);
  }
  group.add(holes);
  // A ledge with a frame, and headphones on a peg
  boxes.add(wood, 0.36, 0.014, 0.1, x - w * 0.22, y + h * 0.42, wallZ + 0.07);
  decor.frame(group, [x - w * 0.22, y + h * 0.42 + 0.007, wallZ + 0.07]);
  const pegX = x + w * 0.24;
  const pegY = y + h * 0.72;
  addMesh(group, new THREE.CylinderGeometry(0.008, 0.008, 0.07, 12), steel(), [pegX, pegY, wallZ + 0.055], [Math.PI / 2, 0, 0]);
  const band = makeMat('#4A4039', 0.5, 0.1);
  addMesh(group, new THREE.TorusGeometry(0.075, 0.008, 10, 28, Math.PI), band, [pegX, pegY - 0.06, wallZ + 0.06]);
  for (const s of [-1, 1]) {
    addMesh(group, new THREE.CylinderGeometry(0.034, 0.034, 0.03, 20), band, [pegX + s * 0.072, pegY - 0.08, wallZ + 0.06], [0, 0, Math.PI / 2]);
  }
}

function buildBridge(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const upperY = 1.45;
  addDesk(group, boxes, paint, wood, { x: 0, w, d, panels: [-1, 1] });
  // Side panels carry the upper cabinet down to the desk
  for (const s of [-1, 1]) {
    boxes.add(paint, BOARD, upperY - DESK, UPPER_D - DOOR, s * (w / 2 - BOARD / 2), (DESK + upperY) / 2, -d / 2 + (UPPER_D - DOOR) / 2);
  }
  addPegboard(group, boxes, wood, 0, w - BOARD * 2, DESK, upperY - DESK, -d / 2);
  addUpper(group, boxes, colorHex, 0, w, upperY, h - upperY, d, true);
  addDeskThings(group, 0, w, 0.08);
  boxes.drawInto(group);
  return group;
}

function buildShelves(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const shelfY = DESK + JOINERY.deskClear;
  const upperY = h - JOINERY.deskTopCabinet;
  const shelfD = UPPER_D - DOOR;
  const z = -d / 2 + shelfD / 2;
  addDesk(group, boxes, paint, wood, { x: 0, w, d, panels: [-1, 1] });
  for (const s of [-1, 1]) {
    boxes.add(paint, BOARD, upperY - DESK, shelfD, s * (w / 2 - BOARD / 2), (DESK + upperY) / 2, z);
  }
  boxes.add(wood, w - BOARD * 2, upperY - DESK, 0.01, 0, (DESK + upperY) / 2, -d / 2 + 0.005);
  boxes.add(wood, w - BOARD * 2, BOARD, shelfD - 0.012, 0, shelfY + BOARD / 2, z + 0.004);
  addShelves(group, boxes, {
    x: 0, w: w - BOARD * 2, y: shelfY + BOARD, top: upperY, z: z + 0.004, d: shelfD - 0.012, shelves: item.optionValues?.shelves ?? 1, mat: wood, seed: 3,
  });
  addLed(group, [w - 0.1, 0.008, 0.016], [0, shelfY - 0.004, z + shelfD / 2 - 0.06], 2);
  addUpper(group, boxes, colorHex, 0, w, upperY, h - upperY, d, false);
  addDeskThings(group, 0, w, 0.08);
  boxes.drawInto(group);
  return group;
}

const TOWER_W = 0.45;

function buildTower(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const towerX = w / 2 - TOWER_W / 2;
  const deskW = w - TOWER_W;
  const deskX = -w / 2 + deskW / 2;
  const upperY = 1.55;

  // Tall cabinet, as deep as the desk below and as the bridge above
  const lowTop = JOINERY.shelfDoors;
  const plinth = JOINERY.shelfPlinth;
  addPlinth(boxes, TOWER_W, plinth, d, towerX);
  boxes.add(inside(colorHex), TOWER_W, lowTop - plinth, d - DOOR, towerX, (plinth + lowTop) / 2, -DOOR / 2);
  const doors = new THREE.Group();
  doors.position.x = towerX;
  addDoorRow(doors, { w: TOWER_W, y: plinth, h: lowTop - plinth, z: d / 2 - DOOR, count: 1, mat: paint, pullY: 0.52 });
  group.add(doors);
  const z = -d / 2 + UPPER_D / 2;
  addFrame(boxes, { x: towerX, w: TOWER_W, y: lowTop, h: h - lowTop, z, d: UPPER_D, mat: paint, back: wood });
  // The cabinet top in front of the shallower shelves
  boxes.add(wood, TOWER_W, BOARD, d - UPPER_D, towerX, lowTop + BOARD / 2, d / 2 - (d - UPPER_D) / 2);
  const undersides = addShelves(group, boxes, {
    x: towerX, w: TOWER_W - BOARD * 2, y: lowTop + BOARD, top: h - BOARD, z: z - 0.004, d: UPPER_D - 0.026, shelves: item.optionValues?.shelves ?? 3, mat: wood, seed: 1,
  });
  for (const under of [...undersides, h - BOARD]) {
    addLed(group, [TOWER_W - 0.08, 0.006, 0.01], [towerX, under - 0.004, -d / 2 + 0.03], 1.5);
  }

  addDesk(group, boxes, paint, wood, { x: deskX, w: deskW, d, panels: [-1] });
  boxes.add(wood, deskW, upperY - DESK, 0.014, deskX, (DESK + upperY) / 2, -d / 2 + 0.007);
  addUpper(group, boxes, colorHex, deskX, deskW, upperY, h - upperY, d, true);
  addDeskThings(group, deskX, deskW, 0.08);
  boxes.drawInto(group);
  return group;
}

const buildFold: ProceduralBuilderFn = (item, colorHex) =>
  buildFoldDown(item, colorHex, {
    leaf: 0.55 + DOOR,
    nicheShelves: 1,
    support: 'stays',
    fill: (g, x, w, y, z, level) => {
      if (level === 0) {
        decor.books(g, [x - w * 0.28, y, z]);
        decor.orb(g, [x + w * 0.3, y, z]);
      } else {
        decor.frame(g, [x - w * 0.25, y, z]);
        decor.bowl(g, [x + w * 0.22, y, z]);
      }
    },
  });

function buildHutch(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const boxes = new Boxes();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const y = DESK + JOINERY.deskClear;
  const hutchD = 0.28;
  const z = -d / 2 + hutchD / 2;
  addDesk(group, boxes, paint, wood, { x: 0, w, d, panels: [-1, 1] });
  for (const s of [-1, 1]) boxes.add(paint, BOARD, y - DESK, hutchD, s * (w / 2 - BOARD / 2), (DESK + y) / 2, z);
  boxes.add(wood, w - BOARD * 2, y - DESK, 0.01, 0, (DESK + y) / 2, -d / 2 + 0.005);
  addFrame(boxes, { w, y, h: h - y, z, d: hutchD, mat: paint, back: wood });
  // Doors on the left half, open shelves on the right
  const inner = w - BOARD * 2;
  const doorW = inner / 2;
  const doors = new THREE.Group();
  doors.position.x = -inner / 4;
  const innerH = h - y - BOARD * 2;
  addDoorRow(doors, { w: doorW, y: y + BOARD, h: innerH, z: z + hutchD / 2 - DOOR, count: doorW > 0.55 ? 2 : 1, mat: paint, pullY: 0.1 });
  group.add(doors);
  boxes.add(inside(colorHex), doorW, innerH, hutchD - DOOR - 0.01, -inner / 4, y + BOARD + innerH / 2, z - DOOR / 2 + 0.004);
  addShelves(group, boxes, {
    x: inner / 4, w: doorW, y: y + BOARD, top: h - BOARD, z: z - 0.002, d: hutchD - 0.024, shelves: item.optionValues?.shelves ?? 1, mat: wood, seed: 3,
  });
  addLed(group, [w - 0.1, 0.008, 0.016], [0, y - 0.004, z + hutchD / 2 - 0.06], 2);
  addDeskThings(group, 0, w, 0.09);
  boxes.drawInto(group);
  return group;
}

export const DESK_UNIT_BUILDERS: Record<string, ProceduralBuilderFn> = {
  desk_bridge: buildBridge,
  desk_shelves: buildShelves,
  desk_tower: buildTower,
  desk_fold: buildFold,
  desk_hutch: buildHutch,
};
