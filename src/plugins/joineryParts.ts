import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { JOINERY, compartmentHeight } from '../data/joineryCatalog';
import { shadow } from './builtInItemBuilders';
import { decor } from './entryCabinetBuilders';
import { makeMat } from './proceduralBuilders';

/** Parts shared by the table cabinets, shelf cabinets and desk units. */

export const BOARD = JOINERY.board;
/** A shelf of this board sags when it spans more, so wider cabinets get a divider */
const MAX_SPAN = 0.8;

/** Collects boxes and draws all those of one material as a single mesh. */
export class Boxes {
  private readonly byMaterial = new Map<THREE.Material, THREE.BufferGeometry[]>();

  /** `x`, `y`, `z` is the middle of the box */
  add(mat: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
    if (w <= 0 || h <= 0 || d <= 0) return;
    const geo = new THREE.BoxGeometry(w, h, d).translate(x, y, z);
    const list = this.byMaterial.get(mat);
    if (list) list.push(geo);
    else this.byMaterial.set(mat, [geo]);
  }

  drawInto(group: THREE.Group) {
    for (const [mat, parts] of this.byMaterial) {
      const mesh = new THREE.Mesh(mergeGeometries(parts), mat);
      parts.forEach((p) => p.dispose());
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      group.add(mesh);
    }
    this.byMaterial.clear();
  }
}

export interface Bay {
  /** Middle and clear width */
  x: number;
  w: number;
}

/** Splits a clear width into bays no shelf sags over, with a divider board between them. */
export function baysOf(x: number, w: number): Bay[] {
  const count = Math.max(1, Math.ceil(w / MAX_SPAN));
  const bayW = (w - (count - 1) * BOARD) / count;
  return Array.from({ length: count }, (_, i) => ({
    x: x - w / 2 + bayW / 2 + i * (bayW + BOARD),
    w: bayW,
  }));
}

const BOOK_COLORS = ['#C9B7A0', '#F6F1E8', '#A9B49C', '#B9795A', '#8E9AA3'];
export const bookMats = () => BOOK_COLORS.map((c) => makeMat(c, 0.75));

/** Repeatable number from 0 to 1, so that a cabinet looks the same each time it is built */
const pick = (seed: number) => {
  const v = Math.sin(seed * 127.1 + 11.7) * 43758.5453;
  return v - Math.floor(v);
};

interface Compartment extends Bay {
  /** Top of the board the things stand on */
  y: number;
  clear: number;
  /** Middle and depth of the board */
  z: number;
  d: number;
  seed: number;
}

/** Upright books from the left end of a compartment, `w` wide */
function addBooks(boxes: Boxes, mats: THREE.Material[], c: Compartment, w: number) {
  const tallest = Math.min(0.27, c.clear - 0.03);
  if (tallest < 0.1) return;
  let x = c.x - c.w / 2 + 0.012;
  const end = x + w;
  for (let i = 0; ; i++) {
    const r = pick(c.seed * 31 + i);
    const thick = 0.018 + r * 0.022;
    if (x + thick > end) return;
    const h = tallest * (0.72 + 0.28 * pick(c.seed * 17 + i * 3));
    const d = Math.min(0.2, c.d - 0.05);
    boxes.add(mats[Math.floor(r * 97) % mats.length], thick - 0.002, h, d, x + thick / 2, c.y + h / 2, c.z);
    x += thick;
  }
}

/** Something to look at in one compartment: books, an ornament, a storage box, or a mix. */
export function furnish(group: THREE.Group, boxes: Boxes, mats: THREE.Material[], c: Compartment) {
  const ornament = (x: number, turn = 0) => {
    const fits = [
      ...(c.clear > 0.37 && c.d > 0.24 ? [decor.vase] : []),
      ...(c.clear > 0.23 ? [decor.frame] : []),
      ...(c.clear > 0.15 ? [decor.orb] : []),
      ...(c.clear > 0.09 ? [decor.books, decor.bowl] : []),
    ];
    if (fits.length > 0) fits[(c.seed + turn) % fits.length](group, [x, c.y, c.z]);
  };
  if (c.w < 0.3) {
    if (c.seed % 2) ornament(c.x);
    else addBooks(boxes, mats, c, c.w * 0.7);
    return;
  }
  switch (c.seed % 4) {
    case 0:
      addBooks(boxes, mats, c, c.w * 0.5);
      ornament(c.x + c.w * 0.3);
      break;
    case 1:
      ornament(c.x - c.w * 0.22);
      if (c.w > 0.5) ornament(c.x + c.w * 0.22, 1);
      break;
    case 2: {
      const h = Math.min(0.2, c.clear * 0.7);
      const count = Math.max(1, Math.floor(c.w / 0.36));
      for (let i = 0; i < count; i++) {
        const x = c.x - c.w / 2 + (c.w * (i + 0.5)) / count;
        boxes.add(mats[i % 2 ? 1 : 0], Math.min(0.3, c.w / count - 0.04), h, c.d - 0.06, x, c.y + h / 2, c.z);
      }
      break;
    }
    default:
      addBooks(boxes, mats, c, c.w * 0.85);
  }
}

interface ShelfStack {
  x: number;
  w: number;
  /** Bottom and top of the clear space the shelves split up */
  y: number;
  top: number;
  z: number;
  d: number;
  shelves: number;
  mat: THREE.Material;
  /** Set for a cabinet with a back and sides; a rack has neither, and needs no dividers */
  dividers?: boolean;
  seed?: number;
}

/** Evenly spaced shelves with things on them. Returns the underside of each shelf. */
export function addShelves(
  group: THREE.Group,
  boxes: Boxes,
  { x, w, y, top, z, d, shelves, mat, dividers = true, seed = 0 }: ShelfStack
): number[] {
  const clear = compartmentHeight(top - y, shelves);
  const bays = dividers ? baysOf(x, w) : [{ x, w }];
  const mats = bookMats();
  bays.slice(1).forEach((bay) => boxes.add(mat, BOARD, top - y, d, bay.x - bay.w / 2 - BOARD / 2, (y + top) / 2, z));
  const undersides: number[] = [];
  for (let level = 0; level <= shelves; level++) {
    const floor = y + level * (clear + BOARD);
    bays.forEach((bay, b) => {
      if (level > 0) boxes.add(mat, bay.w, BOARD, d, bay.x, floor - BOARD / 2, z);
      furnish(group, boxes, mats, { ...bay, y: floor, clear, z, d, seed: seed + level * 3 + b * 2 });
    });
    if (level > 0) undersides.push(floor - BOARD);
  }
  return undersides;
}

interface Frame {
  x?: number;
  w: number;
  y: number;
  h: number;
  z: number;
  d: number;
  mat: THREE.Material;
  back: THREE.Material;
}

/** An open box: two sides, top, bottom and a thin back. */
export function addFrame(boxes: Boxes, { x = 0, w, y, h, z, d, mat, back }: Frame) {
  for (const s of [-1, 1]) boxes.add(mat, BOARD, h, d, x + s * (w / 2 - BOARD / 2), y + h / 2, z);
  for (const cy of [y + BOARD / 2, y + h - BOARD / 2]) boxes.add(mat, w - BOARD * 2, BOARD, d, x, cy, z);
  boxes.add(back, w - BOARD * 2, h - BOARD * 2, 0.008, x, y + h / 2, z - d / 2 + 0.004);
}

/** Dark recessed kick board under a cabinet */
export function addPlinth(boxes: Boxes, w: number, h: number, d: number, x = 0, z = 0) {
  boxes.add(shadow(), w - 0.03, h, d - 0.05, x, h / 2, z - 0.02);
}

/** Plates, bowls and glasses for the lit shelf behind or beside a dining table */
export function addCrockery(group: THREE.Group, x: number, w: number, y: number, z: number) {
  const white = makeMat('#FBF8F2', 0.35);
  const clay = makeMat('#C98B62', 0.6);
  const glass = makeMat('#DDEAEC', 0.1, 0.05, { transparent: true, opacity: 0.45 });
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, px: number, py: number) => {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(px, py, z);
    mesh.castShadow = true;
    group.add(mesh);
  };
  const left = x - w / 2;
  for (let i = 0; i < 5; i++) {
    put(new THREE.CylinderGeometry(0.075, 0.05, 0.009, 28), i === 4 ? clay : white, left + w * 0.2, y + 0.006 + i * 0.01);
  }
  for (let i = 0; i < 3; i++) {
    put(new THREE.CylinderGeometry(0.052, 0.03, 0.035, 24), i % 2 ? clay : white, left + w * 0.5, y + 0.018 + i * 0.016);
  }
  for (const dx of [0.72, 0.86]) {
    put(new THREE.CylinderGeometry(0.03, 0.026, 0.1, 20), glass, left + w * dx, y + 0.05);
  }
}
