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
import { makeReededGlassMat, makeWarmLedMat } from './expandedBuilders';

/**
 * 3D models for `data/builtInCatalog.ts`. Local axes: +Z is the front, y = 0 is the underside
 * (for ceiling cabinets that is the bottom edge, not the floor).
 */

export const DOOR = 0.02;
export const GAP = 0.004;

export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const steel = () => makeMat('#BFB6AA', 0.28, 0.6);
export const shadow = () => makeMat('#8D8173', 0.8);
export const oak = () => makeOakMat('#DEC19A', 0.5);
const isOak = (hex: string) => hex.toLowerCase() === '#dfc39d';
/** The chosen colour as paint, or as wood grain when it is the oak swatch */
export const finish = (hex: string) => (isOak(hex) ? makeOakMat(hex, 0.52) : makeMat(hex, 0.4, 0.02));

export const addLed = (
  group: THREE.Group,
  size: [number, number, number],
  pos: [number, number, number],
  intensity = 1.5
) => addMesh(group, box(...size), makeWarmLedMat(intensity), pos, [0, 0, 0], false, false);

export interface DoorRow {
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
export function addDoorRow(group: THREE.Group, { w, y, h, z, count, mat, pullY }: DoorRow) {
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
const MATTRESS_H = 0.18;
/** Depth of the vanity cabinet and of the deck that carries it, beyond the mattress */
const FOOT_D = 0.205;
/** Tread depth of the steps, which stand further out than the cabinet to stay safe to use */
const STEP_D = 0.285;
/** Part of the foot end given to the two steps, half each */
const STEP_BAY_W = 0.6;
/** Shadow gap under tops, used as a finger pull instead of handles */
const GROOVE = 0.015;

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

const COUNTER_TOP = 0.76;
const COUNTER_T = 0.025;
const COUNTER_DESK_D = 0.6;
/** Lowest front that still opens above the duvet */
const FRONT_LINE = PLATFORM_H + MATTRESS_H + 0.03;

/**
 * Two monitors on folding arms that share one wall rail; nothing touches the counter. `right` is
 * the side wall. The 27-inch screen sits in front of the seat and the 24-inch one turns in from
 * its left. The rail stays right of the fixed window W3.
 */
function addWallMonitorArms(group: THREE.Group, right: number, y: number, wallZ: number) {
  const metal = makeMat('#D6D0C7', 0.28, 0.72);
  const LINK = 0.21;
  const tube = (from: THREE.Vector3, to: THREE.Vector3) => {
    const mesh = addMesh(group, new THREE.CylinderGeometry(0.014, 0.014, from.distanceTo(to), 14), metal, [0, 0, 0]);
    mesh.position.copy(from).lerp(to, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize());
  };
  const joint = (p: THREE.Vector3) =>
    addMesh(group, new THREE.CylinderGeometry(0.022, 0.022, 0.05, 16), metal, [p.x, p.y, p.z]);

  /** `bend` picks the side the elbow folds to */
  const arm = (shoulderX: number, x: number, z: number, turn: number, w: number, h: number, bend: 1 | -1) => {
    const shoulder = new THREE.Vector3(shoulderX, y, wallZ + 0.045);
    const mount = new THREE.Vector3(x - Math.sin(turn) * 0.05, y, z - Math.cos(turn) * 0.05);
    const reach = mount.clone().sub(shoulder);
    const half = reach.length() / 2;
    const out = Math.sqrt(Math.max(0, LINK * LINK - half * half));
    const elbow = shoulder
      .clone()
      .lerp(mount, 0.5)
      .add(new THREE.Vector3(reach.z, 0, -reach.x).normalize().multiplyScalar(out * bend));
    tube(shoulder, elbow);
    tube(elbow, mount);
    [shoulder, elbow, mount].forEach(joint);

    const monitor = new THREE.Group();
    monitor.position.set(x, y, z);
    monitor.rotation.y = turn;
    addMesh(monitor, box(0.1, 0.1, 0.03), metal, [0, 0, -0.024]);
    addMesh(monitor, box(w, h, 0.02), makeMat('#242220', 0.38, 0.45), [0, 0, 0]);
    addMesh(
      monitor,
      box(w - 0.016, h - 0.016, 0.004),
      makeMat('#2C333B', 0.18, 0.15, { emissive: '#3D4C5C', emissiveIntensity: 0.45 }),
      [0, 0, 0.011],
      [0, 0, 0],
      false,
      false
    );
    group.add(monitor);
  };

  addMesh(group, box(0.46, 0.09, 0.025), metal, [right - 0.45, y, wallZ + 0.0125]);
  const mainW = 0.614;
  const mainX = right - mainW / 2 - 0.012;
  const mainZ = wallZ + 0.27;
  arm(right - 0.3, mainX, mainZ, 0, mainW, 0.365, 1);
  const sideW = 0.54;
  const turn = 0.48;
  const hingeX = mainX - mainW / 2 - 0.012;
  arm(
    right - 0.62,
    hingeX - (Math.cos(turn) * sideW) / 2,
    mainZ + (Math.sin(turn) * sideW) / 2,
    turn,
    sideW,
    0.32,
    1
  );
}

/**
 * One L-shaped unit: a legless desk along the back wall and a vanity cabinet along the foot of
 * the bed, under a single counter. Local -Z is the back wall and -X the bed. The cabinet stands
 * on the platform's foot end. Every compartment opens one way only: five equal modules face the
 * bed (two cupboards at the tatami, two jewellery drawers and a lift-up box), and the side
 * towards the room is a plain panel.
 */
function buildBedDeskUnit(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;
  const paint = finish(colorHex);
  const underside = COUNTER_TOP - COUNTER_T;
  const frontTop = underside - GROOVE;
  const left = -w / 2;
  const back = -d / 2;
  const roomX = left + FOOT_D;
  const deskFront = back + COUNTER_DESK_D;

  // Counter in one piece, with a small radius at the inner corner
  const r = 0.03;
  const outline = new THREE.Shape();
  outline.moveTo(left, -back);
  outline.lineTo(left, -d / 2);
  outline.lineTo(roomX, -d / 2);
  outline.lineTo(roomX, -deskFront - r);
  outline.absarc(roomX + r, -deskFront - r, r, Math.PI, Math.PI / 2, true);
  outline.lineTo(w / 2, -deskFront);
  outline.lineTo(w / 2, -back);
  outline.closePath();
  const counter = new THREE.ExtrudeGeometry(outline, { depth: COUNTER_T, bevelEnabled: false, curveSegments: 12 });
  counter.rotateX(-Math.PI / 2);
  addMesh(group, counter, oak(), [0, underside, 0]);

  // Cabinet carcass, its plain room side and its end towards the steps
  const cabinetH = frontTop - PLATFORM_H;
  const cabinetY = PLATFORM_H + cabinetH / 2;
  const midX = left + FOOT_D / 2;
  addMesh(group, box(FOOT_D - 2 * DOOR, underside - PLATFORM_H, d - 2 * DOOR), shadow(), [
    midX,
    (underside + PLATFORM_H) / 2,
    0,
  ]);
  addMesh(group, box(DOOR, cabinetH, d), paint, [roomX - DOOR / 2, cabinetY, 0]);
  addMesh(group, box(FOOT_D, cabinetH, DOOR), paint, [midX, cabinetY, d / 2 - DOOR / 2]);

  // Bed side, five equal modules; in this group +X runs from the back wall towards the steps
  const bedSide = new THREE.Group();
  bedSide.position.x = midX;
  bedSide.rotation.y = -Math.PI / 2;
  const pitch = d / 5;
  const row = (first: number, count: number, y: number, h: number) => {
    const fronts = new THREE.Group();
    fronts.position.x = -d / 2 + pitch * (first + count / 2);
    addDoorRow(fronts, { w: pitch * count, y, h, z: FOOT_D / 2 - DOOR, count, mat: paint });
    bedSide.add(fronts);
  };
  row(0, 2, PLATFORM_H, cabinetH);
  row(2, 3, FRONT_LINE, frontTop - FRONT_LINE);
  // Fixed panel behind the mattress
  addMesh(bedSide, box(pitch * 3, FRONT_LINE - PLATFORM_H, DOOR), paint, [
    d / 2 - pitch * 1.5,
    (PLATFORM_H + FRONT_LINE) / 2,
    FOOT_D / 2 - DOOR / 2,
  ]);
  group.add(bedSide);

  // Lift-up lid of the last module: a fine seam and a finger notch in the counter
  const seam = makeMat('#8A6B47', 0.8);
  const lidZ = d / 2 - pitch / 2;
  const lidW = FOOT_D - 0.05;
  const lidD = pitch - 0.03;
  for (const s of [-1, 1]) {
    addMesh(group, box(lidW, 0.001, 0.003), seam, [midX - 0.006, COUNTER_TOP + 0.0005, lidZ + (s * lidD) / 2]);
    addMesh(group, box(0.003, 0.001, lidD), seam, [midX - 0.006 + (s * lidW) / 2, COUNTER_TOP + 0.0005, lidZ]);
  }
  addMesh(group, box(0.012, 0.001, 0.07), shadow(), [midX - lidW / 2 + 0.006, COUNTER_TOP + 0.001, lidZ]);

  // Desk apron on the same lines as the drawers: two equal shallow drawers
  const deskW = w - FOOT_D;
  const deskX = roomX + deskW / 2;
  const apronH = frontTop - FRONT_LINE;
  addMesh(group, box(deskW, underside - FRONT_LINE, COUNTER_DESK_D * 0.62), shadow(), [
    deskX,
    (underside + FRONT_LINE) / 2,
    deskFront - DOOR - COUNTER_DESK_D * 0.31,
  ]);
  const apron = new THREE.Group();
  apron.position.x = deskX;
  addDoorRow(apron, { w: deskW, y: FRONT_LINE, h: apronH, z: deskFront - DOOR, count: 2, mat: paint });
  group.add(apron);
  // Wall cleats, cable tray and a small computer hung at the wall end, clear of the knees
  addMesh(group, box(deskW, 0.05, 0.022), steel(), [deskX, underside - 0.025, back + 0.011]);
  addMesh(group, box(deskW - 0.3, 0.05, 0.09), steel(), [deskX - 0.1, FRONT_LINE - 0.02, back + 0.08]);
  addMesh(group, createRoundedSlabGeo(0.1, 0.27, 0.26, 0.014, 0.004), makeMat('#F3EFE9', 0.36, 0.12), [
    w / 2 - 0.06,
    FRONT_LINE - 0.275,
    back + 0.2,
  ]);

  // Glass guard on the room side of the vanity, held by small clips
  const glassW = d - COUNTER_DESK_D - 0.04;
  const glassX = roomX - 0.012;
  const glassZ = d / 2 - 0.01 - glassW / 2;
  const glass = new THREE.MeshPhysicalMaterial({
    color: '#DCEBE6',
    roughness: 0.05,
    transparent: true,
    opacity: 0.32,
  });
  addMesh(group, box(0.008, 0.12, glassW), glass, [glassX, COUNTER_TOP + 0.06, glassZ], [0, 0, 0], false, false);
  addMesh(group, box(0.009, 0.003, glassW), makeMat('#A9CCC1', 0.1), [glassX, COUNTER_TOP + 0.1215, glassZ]);
  for (const s of [-1, 1]) {
    addMesh(group, box(0.018, 0.022, 0.03), steel(), [
      glassX,
      COUNTER_TOP + 0.011,
      glassZ + s * (glassW / 2 - 0.07),
    ]);
  }

  // The unit stands 20 mm off the wall face
  addWallMonitorArms(group, w / 2, COUNTER_TOP + 0.36, back - 0.02);

  // Keyboard, mouse, and a tray with perfume on the vanity
  const seatX = deskX;
  const topAt = (dy: number) => COUNTER_TOP + dy;
  addMesh(group, createRoundedSlabGeo(0.62, 0.004, 0.27, 0.014, 0.001), makeFabricMat('#9D9489', 0.96), [
    seatX,
    COUNTER_TOP,
    deskFront - 0.17,
  ]);
  addMesh(group, createRoundedSlabGeo(0.32, 0.02, 0.115, 0.01, 0.003), makeMat('#F2ECE3', 0.45), [
    seatX - 0.06,
    topAt(0.004),
    deskFront - 0.16,
  ]);
  const mouse = new THREE.SphereGeometry(0.032, 12, 10);
  mouse.scale(0.85, 0.58, 1.35);
  addMesh(group, mouse, makeMat('#EFE9E0', 0.36), [seatX + 0.19, topAt(0.018), deskFront - 0.15]);
  const trayZ = deskFront + 0.2;
  addMesh(group, box(0.1, 0.008, 0.2), makeMat('#F2ECE3', 0.5), [midX, topAt(0.004), trayZ]);
  addMesh(group, new THREE.CylinderGeometry(0.016, 0.016, 0.08, 16), makeMat('#D9C2A3', 0.2, 0.1), [
    midX,
    topAt(0.048),
    trayZ - 0.05,
  ]);
  addMesh(group, box(0.034, 0.055, 0.034), makeMat('#EFE3D6', 0.15, 0.05), [midX, topAt(0.0355), trayZ + 0.04]);
  return group;
}

/**
 * Head towards -Z; the mattress sits on the -X side and leaves a tatami strip on +X. The foot
 * end beyond the mattress is a deck for the L-shaped unit and, at the -X corner, two steps with
 * equal risers side by side: up one, turn, up the second, which is level with the tatami.
 */
function buildTatamiPlatform(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;
  const wood = finish(colorHex);
  const edge = finish(shadeHex(colorHex, -0.08));
  const top = 0.025;
  const plinth = 0.05;
  const mainD = d - STEP_D;
  const mainFront = d / 2 - STEP_D;
  const mainZ = -STEP_D / 2;

  // Main deck under the mattress and tatami
  addMesh(group, box(w - 0.03, plinth, mainD - 0.05), shadow(), [0, plinth / 2, mainZ]);
  addMesh(group, box(w, PLATFORM_H - plinth - top, mainD), edge, [0, (plinth + PLATFORM_H - top) / 2, mainZ]);
  addMesh(group, box(w, top, mainD), wood, [0, PLATFORM_H - top / 2, mainZ]);

  /** A block of the foot end: tread or deck on top, equal drawers with finger grooves in front. */
  const block = (x: number, bw: number, depth: number, h: number, columns: number, rows: number) => {
    const z = mainFront + depth / 2;
    const front = mainFront + depth;
    const unit = new THREE.Group();
    unit.position.x = x;
    addMesh(unit, box(bw - 0.01, plinth, depth - 0.04), shadow(), [0, plinth / 2, z - 0.02]);
    addMesh(unit, box(bw, h - plinth - top, depth - DOOR), edge, [0, (plinth + h - top) / 2, z - DOOR / 2]);
    addMesh(unit, box(bw, top, depth), wood, [0, h - top / 2, z]);
    const rise = h / rows;
    for (let i = 0; i < rows; i++) {
      const y = i === 0 ? plinth : rise * i;
      const frontH = rise * (i + 1) - top - GROOVE - y;
      addDoorRow(unit, { w: bw, y, h: frontH, z: front - DOOR, count: columns, mat: wood });
      addMesh(unit, box(bw - 0.01, GROOVE, 0.004), shadow(), [0, y + frontH + GROOVE / 2, front - DOOR + 0.002]);
    }
    group.add(unit);
  };
  const stepW = STEP_BAY_W / 2;
  block(STEP_BAY_W / 2, w - STEP_BAY_W, FOOT_D, PLATFORM_H, 2, 1);
  block(-w / 2 + stepW * 1.5, stepW, STEP_D, PLATFORM_H / 2, 1, 1);
  block(-w / 2 + stepW * 0.5, stepW, STEP_D, PLATFORM_H, 1, 2);
  // Anti-slip strips on both treads
  for (const [x, y] of [
    [-w / 2 + stepW * 1.5, PLATFORM_H / 2],
    [-w / 2 + stepW * 0.5, PLATFORM_H],
  ]) {
    addMesh(group, box(stepW - 0.06, 0.003, 0.012), makeMat('#A98E6B', 0.95), [x, y + 0.001, d / 2 - 0.03]);
  }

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
  bed_desk_unit: buildBedDeskUnit,
  entry_shoe_niche: buildEntryShoeNiche,
  under_loft_wardrobe: buildUnderLoftWardrobe,
};
