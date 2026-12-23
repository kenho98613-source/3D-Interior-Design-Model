import * as THREE from 'three';
import type { FurnitureCatalogItem } from '../types/model';
import {
  addMesh,
  addThrowPillow,
  createRoundedSlabGeo,
  makeFabricMat,
  makeMat,
  makeOakMat,
  shadeHex,
  type ProceduralBuilderFn,
} from './proceduralBuilders';
import { addUltrawideMonitorSetup, makeReededGlassMat, makeWarmLedMat } from './expandedBuilders';

/**
 * 3D models for `data/builtInCatalog.ts`. Local axes: +Z is the front, y = 0 is the underside
 * (for ceiling cabinets that is the bottom edge, not the floor).
 */

const DOOR = 0.02;
const GAP = 0.004;

const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
const steel = () => makeMat('#BFB6AA', 0.28, 0.6);
const shadow = () => makeMat('#8D8173', 0.8);
const oak = () => makeOakMat('#DEC19A', 0.5);
const isOak = (hex: string) => hex.toLowerCase() === '#dfc39d';
/** The chosen colour as paint, or as wood grain when it is the oak swatch */
const finish = (hex: string) => (isOak(hex) ? makeOakMat(hex, 0.52) : makeMat(hex, 0.4, 0.02));

const addLed = (
  group: THREE.Group,
  size: [number, number, number],
  pos: [number, number, number],
  intensity = 1.5
) => addMesh(group, box(...size), makeWarmLedMat(intensity), pos, [0, 0, 0], false, false);

interface DoorRow {
  w: number;
  /** Bottom and height of the row */
  y: number;
  h: number;
  /** Front face of the carcass */
  z: number;
  count: number;
  mat: THREE.Material;
  /** Height of the pull above the row's bottom; omitted for doors without a pull */
  pullY?: number;
}

/** A row of flat doors with fine gaps; pulls sit in pairs along the meeting edges. */
function addDoorRow(group: THREE.Group, { w, y, h, z, count, mat, pullY }: DoorRow) {
  const pitch = w / count;
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + pitch * (i + 0.5);
    addMesh(group, box(pitch - GAP, h - GAP, DOOR), mat, [x, y + h / 2, z + DOOR / 2]);
    if (pullY === undefined) continue;
    const side = i % 2 === 0 && i < count - 1 ? 1 : -1;
    const pullH = Math.min(0.22, h * 0.3);
    addMesh(group, box(0.012, pullH, 0.014), steel(), [
      x + side * (pitch / 2 - 0.03),
      y + pullY,
      z + DOOR + 0.007,
    ]);
  }
}

// ---------------------------------------------------------------------------
// Fridges
// ---------------------------------------------------------------------------

function buildFridgeSlim(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const shell = makeMat(colorHex, 0.26, 0.1);
  const bodyD = d - 0.05;
  const foot = 0.05;
  const split = h * 0.4;

  addMesh(group, box(w - 0.04, foot, bodyD - 0.04), shadow(), [0, foot / 2, -0.02]);
  addMesh(group, box(w, h - foot, bodyD), makeMat(shadeHex(colorHex, -0.06), 0.4, 0.08), [
    0,
    foot + (h - foot) / 2,
    -0.025,
  ]);
  const door = (y: number, doorH: number) =>
    addMesh(group, createRoundedSlabGeo(w, doorH, 0.045, 0.014, 0.004), shell, [0, y, d / 2 - 0.0225]);
  door(foot, split - foot - 0.004);
  door(split + 0.004, h - split - 0.004);
  // Long recessed grips along the split
  for (const y of [split - 0.06, split + 0.18]) {
    addMesh(group, box(0.012, 0.2, 0.006), steel(), [w / 2 - 0.04, y, d / 2 + 0.002]);
  }
  // Inverter temperature display
  addMesh(group, box(0.09, 0.03, 0.003), makeMat('#3C3630', 0.2, 0.1), [0, h - 0.22, d / 2 + 0.001]);
  return group;
}

function buildFridgeFrench(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const shell = makeMat(colorHex, 0.24, 0.12);
  const foot = 0.05;
  const split = h * 0.38;

  addMesh(group, box(w - 0.04, foot, d - 0.1), shadow(), [0, foot / 2, -0.03]);
  addMesh(group, box(w, h - foot, d - 0.06), makeMat(shadeHex(colorHex, -0.06), 0.4, 0.08), [
    0,
    foot + (h - foot) / 2,
    -0.03,
  ]);
  const doorZ = d / 2 - 0.0275;
  for (const side of [-1, 1]) {
    addMesh(
      group,
      createRoundedSlabGeo(w / 2 - 0.003, h - split - 0.004, 0.055, 0.014, 0.004),
      shell,
      [(side * w) / 4, split + 0.004, doorZ]
    );
    addMesh(group, box(0.014, 0.46, 0.022), steel(), [side * 0.035, split + 0.36, d / 2 + 0.011]);
  }
  addMesh(group, createRoundedSlabGeo(w, split - foot - 0.004, 0.055, 0.014, 0.004), shell, [
    0,
    foot,
    doorZ,
  ]);
  addMesh(group, box(w * 0.62, 0.014, 0.022), steel(), [0, split - 0.07, d / 2 + 0.011]);
  return group;
}

function buildFridgeRetroMini(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const shell = makeMat(colorHex, 0.22, 0.06);
  const foot = 0.06;

  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(group, new THREE.CylinderGeometry(0.018, 0.014, foot, 12), steel(), [
        sx * (w / 2 - 0.06),
        foot / 2,
        sz * (d / 2 - 0.09),
      ]);
    }
  }
  addMesh(group, createRoundedSlabGeo(w, h - foot, d - 0.06, 0.07, 0.03), shell, [0, foot, -0.03]);
  // Pillowy door with a chrome lever
  addMesh(group, createRoundedSlabGeo(w - 0.02, h - foot - 0.05, 0.07, 0.03, 0.02), shell, [
    0,
    foot + 0.025,
    d / 2 - 0.035,
  ]);
  const chrome = makeMat('#D9D5CE', 0.16, 0.85);
  addMesh(group, new THREE.CylinderGeometry(0.011, 0.011, 0.15, 14), chrome, [
    w / 2 - 0.07,
    h * 0.68,
    d / 2 + 0.028,
  ]);
  addMesh(group, box(0.018, 0.03, 0.03), chrome, [w / 2 - 0.07, h * 0.68, d / 2 + 0.012]);
  addMesh(group, box(w * 0.5, 0.012, 0.006), chrome, [0, h - 0.13, d / 2 + 0.003]);
  return group;
}

// ---------------------------------------------------------------------------
// Cabinets hung from the ceiling
// ---------------------------------------------------------------------------

const ceilingDoorCount = (w: number) => Math.max(1, Math.round(w / 0.5));

function buildCeilingWardrobe(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const front = d / 2 - DOOR;
  addMesh(group, box(w, h, d - DOOR), makeMat(shadeHex(colorHex, -0.04), 0.5), [0, h / 2, -DOOR / 2]);
  addDoorRow(group, {
    w,
    y: 0,
    h,
    z: front,
    count: ceilingDoorCount(w),
    mat: finish(colorHex),
    pullY: 0.15,
  });
  // Oak underside, the face people see from the bed
  addMesh(group, box(w - 0.02, 0.006, d - 0.04), oak(), [0, -0.002, -0.01]);
  return group;
}

function buildCeilingWardrobeReeded(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const side = 0.02;
  const innerD = d - DOOR;

  // Painted outside, oak inside
  addMesh(group, box(w, h, 0.008), paint, [0, h / 2, -d / 2 + 0.004]);
  addMesh(group, box(w - side * 2, h - side * 2, 0.006), wood, [0, h / 2, -d / 2 + 0.011]);
  for (const s of [-1, 1]) {
    addMesh(group, box(side, h, innerD), paint, [s * (w / 2 - side / 2), h / 2, -DOOR / 2]);
  }
  for (const y of [side / 2, h - side / 2]) {
    addMesh(group, box(w - side * 2, side, innerD), paint, [0, y, -DOOR / 2]);
  }

  // One shelf, a rail and a few clothes behind the glass
  const shelfY = h * 0.78;
  addMesh(group, box(w - side * 2, 0.018, innerD - 0.03), wood, [0, shelfY, -0.02]);
  addMesh(
    group,
    new THREE.CylinderGeometry(0.01, 0.01, w - side * 2, 10),
    steel(),
    [0, shelfY - 0.07, -0.02],
    [0, 0, Math.PI / 2]
  );
  const clothes = ['#EFE9DF', '#DDD0BE', '#C9B7A0', '#E8DFD3', '#D3C6B4'];
  const count = Math.max(2, Math.floor(w / 0.2));
  const clothH = Math.min(0.86, shelfY - 0.16);
  for (let i = 0; i < count; i++) {
    const x = -w / 2 + (w * (i + 0.5)) / count;
    addMesh(group, box(0.05, clothH, innerD * 0.72), makeFabricMat(clothes[i % clothes.length]), [
      x,
      shelfY - 0.1 - clothH / 2,
      -0.02,
    ]);
  }
  addLed(group, [w - 0.08, 0.008, 0.012], [0, h - side - 0.005, d / 2 - 0.06]);

  // Framed reeded glass doors
  const doors = ceilingDoorCount(w);
  const pitch = w / doors;
  const glass = makeReededGlassMat();
  const rib = makeMat('#FFFFFF', 0.22, 0.05, { transparent: true, opacity: 0.22 });
  const frame = steel();
  const z = d / 2 - DOOR / 2;
  for (let i = 0; i < doors; i++) {
    const x = -w / 2 + pitch * (i + 0.5);
    const paneW = pitch - 0.044;
    addMesh(group, box(paneW, h - 0.04, 0.006), glass, [x, h / 2, z], [0, 0, 0], false, true);
    for (const s of [-1, 1]) {
      addMesh(group, box(0.02, h - GAP, DOOR), frame, [x + s * (pitch / 2 - 0.012), h / 2, z]);
      addMesh(group, box(pitch - GAP, 0.02, DOOR), frame, [x, h / 2 + s * (h / 2 - 0.012), z]);
    }
    const ribs = Math.round(paneW / 0.05);
    for (let r = 1; r < ribs; r++) {
      addMesh(
        group,
        new THREE.CylinderGeometry(0.005, 0.005, h - 0.05, 6),
        rib,
        [x - paneW / 2 + (paneW * r) / ribs, h / 2, z + 0.004],
        [0, 0, 0],
        false,
        false
      );
    }
  }
  return group;
}

function buildCeilingCabinetDesk(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = buildCeilingWardrobe(item, colorHex);
  const { width: w, depth: d } = item.dimensions;
  // 3000K task light let into the underside, towards the front so the desk top is lit
  addMesh(group, box(w - 0.06, 0.012, 0.05), steel(), [0, -0.008, d * 0.18]);
  addLed(group, [w - 0.09, 0.008, 0.03], [0, -0.013, d * 0.18], 2.4);
  return group;
}

// ---------------------------------------------------------------------------
// Master bedroom tatami suite
// ---------------------------------------------------------------------------

const PLATFORM_H = 0.42;
const MATTRESS_H = 0.22;
const FOOT_CABINET_D = 0.2;
/** Top of the vanity part, high enough for drawers that open above the duvet */
const VANITY_TOP = 0.86;
/** Part at the tatami end whose top is level with the underside of the joined desk */
const DESK_LINK_W = 0.6;
const JOINED_DESK_TOP = 0.76;
const JOINED_DESK_SLAB = 0.025;
/** Corner of the platform's foot end left open for the drawer steps */
const STEP_BAY_W = 0.55;

/** Arched mirror with an LED halo; `pos` is the middle of its bottom edge. */
function addArchMirror(group: THREE.Group, w: number, h: number, [x, y, z]: [number, number, number]) {
  const arch = (mw: number, mh: number) => {
    const s = new THREE.Shape();
    s.moveTo(-mw / 2, 0);
    s.lineTo(-mw / 2, mh - mw / 2);
    s.absarc(0, mh - mw / 2, mw / 2, Math.PI, 0, true);
    s.lineTo(mw / 2, 0);
    s.closePath();
    return new THREE.ExtrudeGeometry(s, { depth: 0.008, bevelEnabled: false, curveSegments: 24 });
  };
  addMesh(group, arch(w + 0.03, h + 0.015), makeWarmLedMat(1.9), [x, y, z], [0, 0, 0], false, false);
  addMesh(group, arch(w + 0.034, h + 0.017), oak(), [x, y, z - 0.009]);
  addMesh(group, arch(w, h), makeMat('#DCE3E4', 0.06, 0.92), [x, y, z + 0.003]);
}

/**
 * Long cabinet standing on the platform at the foot of the mattress, open to both sides.
 * Local -Z is the bed, +Z the room, +X the tatami end:
 * - vanity part: jewellery drawers towards the bed (above the duvet), cupboards towards the room
 *   below them, and a glass guard on the room side of its top;
 * - tatami end: a cupboard towards the tatami, under the joined desk.
 */
function addFootVanity(group: THREE.Group, w: number, x: number, backZ: number) {
  const unit = new THREE.Group();
  const d = FOOT_CABINET_D;
  const paint = makeMat('#F4EFE8', 0.4, 0.02);
  const carcass = makeMat(shadeHex('#F4EFE8', -0.04), 0.5);
  const top = 0.025;
  const front = d / 2 - DOOR;

  const vanityW = w - DESK_LINK_W;
  const vanityX = -DESK_LINK_W / 2;
  const vanityTop = VANITY_TOP - PLATFORM_H;
  const vanityBody = vanityTop - top;
  const linkX = (w - DESK_LINK_W) / 2;
  const linkH = JOINED_DESK_TOP - JOINED_DESK_SLAB - PLATFORM_H;

  addMesh(unit, box(vanityW, vanityBody, d - 2 * DOOR), carcass, [vanityX, vanityBody / 2, 0]);
  addMesh(unit, createRoundedSlabGeo(vanityW, top, d, 0.008, 0.003), oak(), [vanityX, vanityBody, 0]);
  addMesh(unit, box(DESK_LINK_W, linkH, d - 2 * DOOR), carcass, [linkX, linkH / 2, 0]);

  // Lowest height at which a front on the bed side clears the duvet
  const clear = MATTRESS_H + 0.03;

  // Room side: cupboards below, plain panels above and in the desk's knee space
  addMesh(unit, box(DESK_LINK_W, linkH, DOOR), paint, [linkX, linkH / 2, front + DOOR / 2]);
  addMesh(unit, box(vanityW, vanityBody - clear, DOOR), paint, [
    vanityX,
    (vanityBody + clear) / 2,
    front + DOOR / 2,
  ]);
  const roomSide = new THREE.Group();
  roomSide.position.x = vanityX;
  addDoorRow(roomSide, { w: vanityW, y: 0, h: clear, z: front, count: 2, mat: paint, pullY: clear - 0.06 });
  unit.add(roomSide);

  // Bed side
  addMesh(unit, box(vanityW, clear, DOOR), paint, [vanityX, clear / 2, -front - DOOR / 2]);
  const bedSide = new THREE.Group();
  bedSide.rotation.y = Math.PI;
  bedSide.position.x = vanityX;
  const rowH = (vanityBody - clear) / 2;
  const columns = Math.max(1, Math.round(vanityW / 0.4));
  for (let row = 0; row < 2; row++) {
    const y = clear + row * rowH;
    addDoorRow(bedSide, { w: vanityW, y, h: rowH, z: front, count: columns, mat: paint });
    for (let i = 0; i < columns; i++) {
      addMesh(bedSide, box(0.08, 0.008, 0.012), steel(), [
        -vanityW / 2 + (vanityW * (i + 0.5)) / columns,
        y + rowH - 0.022,
        d / 2 + 0.006,
      ]);
    }
  }
  unit.add(bedSide);
  const tatamiSide = new THREE.Group();
  tatamiSide.rotation.y = Math.PI;
  // A filler strip where the mattress would stop a door from opening
  const filler = 0.06;
  addMesh(unit, box(filler, linkH, DOOR), paint, [linkX - (DESK_LINK_W - filler) / 2, linkH / 2, -front - DOOR / 2]);
  tatamiSide.position.x = linkX + filler / 2;
  addDoorRow(tatamiSide, { w: DESK_LINK_W - filler, y: 0, h: linkH, z: front, count: 2, mat: paint, pullY: linkH - 0.08 });
  unit.add(tatamiSide);

  // Glass guard on the room side, held by small clips
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#DCEBE6',
    roughness: 0.05,
    transparent: true,
    opacity: 0.32,
  });
  const glassZ = d / 2 - 0.012;
  addMesh(unit, box(vanityW - 0.02, 0.12, 0.008), glass, [vanityX, vanityTop + 0.06, glassZ], [0, 0, 0], false, false);
  addMesh(unit, box(vanityW - 0.02, 0.003, 0.009), makeMat('#A9CCC1', 0.1), [vanityX, vanityTop + 0.1215, glassZ]);
  for (const s of [-1, 1]) {
    addMesh(unit, box(0.03, 0.022, 0.018), steel(), [
      vanityX + s * (vanityW / 2 - 0.08),
      vanityTop + 0.011,
      glassZ,
    ]);
  }

  // Tray, perfume and a ring dish
  addMesh(unit, box(0.18, 0.008, 0.09), oak(), [vanityX + 0.12, vanityTop + 0.004, -0.02]);
  addMesh(unit, new THREE.CylinderGeometry(0.014, 0.014, 0.07, 14), makeMat('#D9C2A3', 0.2, 0.1), [
    vanityX + 0.07,
    vanityTop + 0.043,
    -0.02,
  ]);
  addMesh(unit, box(0.03, 0.05, 0.03), makeMat('#EFE3D6', 0.15, 0.05), [
    vanityX + 0.15,
    vanityTop + 0.033,
    -0.02,
  ]);
  addMesh(unit, new THREE.CylinderGeometry(0.04, 0.028, 0.018, 20), makeMat('#C9B7A0', 0.6), [
    vanityX - 0.16,
    vanityTop + 0.009,
    -0.02,
  ]);

  unit.position.set(x, PLATFORM_H, backZ + d / 2);
  group.add(unit);
}

/** Legless desk: its left end rests on the bed's foot cabinet, the back and right end on walls. */
function buildJoinedDesk(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;
  const underside = JOINED_DESK_TOP - JOINED_DESK_SLAB;
  const open = w - FOOT_CABINET_D;
  const openX = FOOT_CABINET_D / 2;

  addMesh(group, createRoundedSlabGeo(w, JOINED_DESK_SLAB, d, 0.008, 0.003), finish(colorHex), [0, underside, 0]);
  // Wall cleats along the back and the right end
  addMesh(group, box(open, 0.05, 0.022), steel(), [openX, underside - 0.025, -d / 2 + 0.011]);
  addMesh(group, box(0.022, 0.05, d - 0.06), steel(), [w / 2 - 0.011, underside - 0.025, 0]);

  // Shallow drawer, and the computer hung at the wall end clear of the knees
  const drawerW = Math.min(0.5, open - 0.3);
  const drawerX = openX - open / 2 + 0.05 + drawerW / 2;
  addMesh(group, box(drawerW, 0.07, d * 0.7), makeMat('#F4EFE8', 0.4, 0.02), [drawerX, underside - 0.035, 0.03]);
  addMesh(group, box(0.1, 0.01, 0.012), steel(), [drawerX, underside - 0.03, 0.03 + d * 0.35 + 0.006]);
  addMesh(group, createRoundedSlabGeo(0.14, 0.3, 0.3, 0.018, 0.004), makeMat('#F3EFE9', 0.36, 0.12), [
    w / 2 - 0.1,
    underside - 0.31,
    -d / 2 + 0.2,
  ]);

  // The monitor stands at the wall end so it stays clear of the fixed window W3
  addUltrawideMonitorSetup(group, JOINED_DESK_TOP, w, d, w / 2 - 0.37, false);
  return group;
}

/**
 * Head towards -Z; the mattress sits on the -X side and leaves a tatami strip on +X. The foot
 * end carries the vanity cabinet, except at the -X corner, which is cut back for the steps.
 */
function buildTatamiPlatform(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;
  const wood = finish(colorHex);
  const edge = finish(shadeHex(colorHex, -0.08));
  const top = 0.03;
  const mainD = d - FOOT_CABINET_D;
  const mainFront = d / 2 - FOOT_CABINET_D;
  const mainZ = -FOOT_CABINET_D / 2;
  const footW = w - STEP_BAY_W;
  const footX = STEP_BAY_W / 2;
  const bodyH = PLATFORM_H - 0.05 - top;
  const bodyY = 0.05 + bodyH / 2;

  // Main deck, then the narrower deck under the cabinet
  addMesh(group, box(w - 0.03, 0.05, mainD - 0.05), shadow(), [0, 0.025, mainZ]);
  addMesh(group, box(w, bodyH, mainD), edge, [0, bodyY, mainZ]);
  addMesh(group, box(w, top, mainD), wood, [0, PLATFORM_H - top / 2, mainZ]);
  const footD = FOOT_CABINET_D;
  const footZ = mainFront + footD / 2;
  addMesh(group, box(footW - 0.03, 0.05, footD), shadow(), [footX, 0.025, footZ - 0.03]);
  addMesh(group, box(footW, bodyH, footD - DOOR), edge, [footX, bodyY, footZ - DOOR / 2]);
  addMesh(group, box(footW, top, footD), wood, [footX, PLATFORM_H - top / 2, footZ]);

  // Deep drawers under the cabinet
  const drawers = new THREE.Group();
  addDoorRow(drawers, { w: footW, y: 0.055, h: PLATFORM_H - 0.055 - top, z: d / 2 - DOOR, count: 2, mat: wood });
  for (const s of [-1, 1]) {
    addMesh(drawers, box(0.14, 0.014, 0.004), shadow(), [(s * footW) / 4, PLATFORM_H - 0.07, d / 2 + 0.002]);
  }
  drawers.position.x = footX;
  group.add(drawers);

  addFootVanity(group, footW, footX, mainFront);

  const mattressW = Math.min(1.37, w - 0.1);
  const mattressD = mainD - 0.025;
  const mattressX = -w / 2 + 0.02 + mattressW / 2;
  const mattressZ = -d / 2 + 0.01 + mattressD / 2;
  const mattressTop = PLATFORM_H + MATTRESS_H;

  // Lift-up storage lids finished as tatami mats
  const stripW = w - mattressW - 0.06;
  if (stripW > 0.2) {
    const stripX = w / 2 - 0.02 - stripW / 2;
    const mat = makeFabricMat('#CFC79C', 0.95);
    const binding = makeMat('#6F6A4C', 0.9);
    for (const side of [-1, 1]) {
      const lidD = mainD / 2 - 0.02;
      const z = mainZ + (side * mainD) / 4;
      addMesh(group, box(stripW, 0.012, lidD), mat, [stripX, PLATFORM_H + 0.006, z]);
      for (const s of [-1, 1]) {
        addMesh(group, box(0.022, 0.014, lidD), binding, [
          stripX + s * (stripW / 2 - 0.011),
          PLATFORM_H + 0.007,
          z,
        ]);
      }
    }
  }

  addMesh(group, createRoundedSlabGeo(mattressW, MATTRESS_H, mattressD, 0.05, 0.02), makeFabricMat('#F8F4ED'), [
    mattressX,
    PLATFORM_H,
    mattressZ,
  ]);
  const duvetD = mattressD * 0.66;
  addMesh(
    group,
    createRoundedSlabGeo(mattressW + 0.02, 0.05, duvetD, 0.05, 0.02),
    makeFabricMat('#E8DFD3', 0.94),
    [mattressX, mattressTop - 0.025, mattressZ + (mattressD - duvetD) / 2]
  );
  for (const s of [-1, 1]) {
    addThrowPillow(
      group,
      mattressW * 0.42,
      0.12,
      0.34,
      s < 0 ? '#FAF6F0' : '#EFE6DA',
      [mattressX + s * mattressW * 0.235, mattressTop + 0.05, -d / 2 + 0.25],
      [-0.12, 0, 0]
    );
  }
  return group;
}

/** Two 140 mm risers, each a pull-out drawer; the platform is behind (-Z). */
function buildTatamiSteps(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const wood = finish(colorHex);
  const riser = h / 2;
  const tread = d / 2;
  for (let i = 0; i < 2; i++) {
    const stepD = d - i * tread;
    const z = -d / 2 + stepD / 2;
    const y = i * riser;
    const frontZ = -d / 2 + stepD;
    addMesh(group, box(w, riser - 0.022, stepD - DOOR), finish(shadeHex(colorHex, -0.08)), [
      0,
      y + (riser - 0.022) / 2,
      z - DOOR / 2,
    ]);
    addMesh(group, box(w, 0.022, stepD), wood, [0, y + riser - 0.011, z]);
    addMesh(group, box(w - 0.02, riser - 0.034, DOOR), wood, [
      0,
      y + (riser - 0.022) / 2,
      frontZ - DOOR / 2,
    ]);
    addMesh(group, box(0.14, 0.016, 0.004), shadow(), [0, y + riser - 0.045, frontZ + 0.001]);
    addMesh(group, box(w - 0.06, 0.004, 0.012), makeMat('#A98E6B', 0.95), [
      0,
      y + riser + 0.001,
      frontZ - 0.03,
    ]);
  }
  return group;
}

/** Low cabinet between bed and desk; its top is a vanity with an arched, lit mirror at the back. */
function buildVanityDivider(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const front = d / 2 - DOOR;

  addMesh(group, box(w - 0.03, 0.05, d - 0.05), shadow(), [0, 0.025, -0.01]);
  addMesh(group, box(w, h - 0.075, d - DOOR), makeMat(shadeHex(colorHex, -0.04), 0.5), [
    0,
    0.05 + (h - 0.075) / 2,
    -DOOR / 2,
  ]);
  const count = Math.max(1, Math.round(w / 0.45));
  addDoorRow(group, { w, y: 0.05, h: h - 0.235, z: front, count, mat: paint, pullY: h - 0.38 });
  addDoorRow(group, { w, y: h - 0.185, h: 0.16, z: front, count: 1, mat: paint });
  addMesh(group, box(0.12, 0.012, 0.014), steel(), [0, h - 0.105, d / 2 + 0.007]);
  addMesh(group, createRoundedSlabGeo(w + 0.01, 0.025, d, 0.012, 0.004), oak(), [0, h - 0.025, 0]);

  addArchMirror(group, Math.min(0.42, w * 0.72), 0.52, [0, h, -d / 2 + 0.02]);

  // Tray, bottles and a brush pot
  const topZ = d * 0.16;
  addMesh(group, box(0.13, 0.008, 0.08), oak(), [w / 2 - 0.1, h + 0.004, topZ]);
  addMesh(group, new THREE.CylinderGeometry(0.014, 0.014, 0.07, 14), makeMat('#D9C2A3', 0.2, 0.1), [
    w / 2 - 0.13,
    h + 0.043,
    topZ,
  ]);
  addMesh(group, box(0.03, 0.05, 0.03), makeMat('#EFE3D6', 0.15, 0.05), [w / 2 - 0.08, h + 0.033, topZ]);
  addMesh(group, new THREE.CylinderGeometry(0.024, 0.022, 0.06, 16), makeMat('#C9B7A0', 0.7), [
    -w / 2 + 0.06,
    h + 0.03,
    topZ,
  ]);
  return group;
}

// ---------------------------------------------------------------------------
// Entry and under-loft storage
// ---------------------------------------------------------------------------

const NICHE_Y = 0.86;

function buildEntryShoeNiche(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const side = 0.02;

  // Shoe cabinet, lifted for everyday slippers, with louvred doors
  const legGap = 0.12;
  const bodyH = NICHE_Y - legGap - 0.024;
  addMesh(group, box(w, bodyH, d - DOOR), makeMat(shadeHex(colorHex, -0.04), 0.5), [
    0,
    legGap + bodyH / 2,
    -DOOR / 2,
  ]);
  addMesh(group, box(w - 0.04, legGap, 0.02), shadow(), [0, legGap / 2, -d / 2 + 0.05]);
  addLed(group, [w - 0.08, 0.006, 0.012], [0, legGap - 0.004, d / 2 - 0.05], 1.1);
  const doors = Math.max(2, Math.round(w / 0.35));
  addDoorRow(group, {
    w,
    y: legGap,
    h: bodyH,
    z: d / 2 - DOOR,
    count: doors,
    mat: paint,
    pullY: NICHE_Y - legGap - 0.18,
  });
  for (let i = 0; i < doors; i++) {
    for (let v = 0; v < 3; v++) {
      addMesh(group, box(0.12, 0.006, 0.003), shadow(), [
        -w / 2 + (w * (i + 0.5)) / doors,
        legGap + 0.06 + v * 0.018,
        d / 2 + 0.001,
      ]);
    }
  }

  // Open pale-oak niche, reached from the front door
  addMesh(group, box(w, 0.024, d), wood, [0, NICHE_Y - 0.012, 0]);
  addMesh(group, box(w, h - NICHE_Y, 0.014), wood, [0, (NICHE_Y + h) / 2, -d / 2 + 0.007]);
  for (const s of [-1, 1]) {
    addMesh(group, box(side, h - NICHE_Y, d), wood, [s * (w / 2 - side / 2), (NICHE_Y + h) / 2, 0]);
  }
  addMesh(group, box(w, 0.024, d), wood, [0, h - 0.012, 0]);
  addLed(group, [w - 0.07, 0.008, 0.014], [0, h - 0.029, d / 2 - 0.05], 2.2);

  // Light switches on the niche's inner side panel at the corridor-wall end, by the front door
  const backZ = -d / 2 + 0.016;
  const switchX = -w / 2 + side + 0.004;
  const switchY = 1.22;
  const switchZ = 0.02;
  addMesh(group, box(0.008, 0.086, 0.146), makeMat('#FBF9F5', 0.35), [switchX, switchY, switchZ]);
  for (let i = 0; i < 3; i++) {
    addMesh(group, box(0.006, 0.062, 0.036), makeMat('#EDE8E0', 0.3), [
      switchX + 0.005,
      switchY,
      switchZ + (i - 1) * 0.042,
    ]);
  }

  // Key hooks, tray, wallet and post
  for (let i = 0; i < 4; i++) {
    const x = 0.02 + i * 0.07;
    addMesh(
      group,
      new THREE.CylinderGeometry(0.005, 0.005, 0.03, 8),
      steel(),
      [x, 1.2, backZ + 0.012],
      [Math.PI / 2, 0, 0]
    );
    if (i < 2) addMesh(group, box(0.012, 0.06, 0.004), steel(), [x, 1.165, backZ + 0.022]);
  }
  addMesh(group, createRoundedSlabGeo(0.24, 0.016, 0.15, 0.03, 0.004), makeMat('#EADFCF', 0.7), [
    -0.06,
    NICHE_Y,
    0.03,
  ]);
  addMesh(group, box(0.1, 0.02, 0.075), makeMat('#8C5A3C', 0.6), [-0.09, NICHE_Y + 0.026, 0.03]);
  addMesh(group, new THREE.CylinderGeometry(0.045, 0.035, 0.09, 20), makeMat('#D9CBB8', 0.8), [
    w / 2 - 0.12,
    NICHE_Y + 0.045,
    0,
  ]);
  return group;
}

function buildUnderLoftWardrobe(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const plinth = 0.05;
  addMesh(group, box(w - 0.02, plinth, d - 0.05), shadow(), [0, plinth / 2, -0.02]);
  addMesh(group, box(w, h - plinth, d - DOOR), makeMat(shadeHex(colorHex, -0.04), 0.5), [
    0,
    plinth + (h - plinth) / 2,
    -DOOR / 2,
  ]);
  addDoorRow(group, {
    w,
    y: plinth,
    h: h - plinth,
    z: d / 2 - DOOR,
    count: 3,
    mat: finish(colorHex),
    pullY: 0.78,
  });
  return group;
}

export const BUILT_IN_ITEM_BUILDERS: Record<string, ProceduralBuilderFn> = {
  fridge_slim: buildFridgeSlim,
  fridge_french: buildFridgeFrench,
  fridge_retro_mini: buildFridgeRetroMini,
  ceiling_wardrobe: buildCeilingWardrobe,
  ceiling_wardrobe_reeded: buildCeilingWardrobeReeded,
  ceiling_cabinet_desk: buildCeilingCabinetDesk,
  tatami_platform: buildTatamiPlatform,
  tatami_steps: buildTatamiSteps,
  vanity_divider: buildVanityDivider,
  desk_joined: buildJoinedDesk,
  entry_shoe_niche: buildEntryShoeNiche,
  under_loft_wardrobe: buildUnderLoftWardrobe,
};
