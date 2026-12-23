import * as THREE from 'three';
import type { FurnitureCatalogItem } from '../types/model';
import { DOOR, addDoorRow, addLed, box, finish, oak, shadow, steel } from './builtInItemBuilders';
import {
  addMesh,
  createRoundedSlabGeo,
  makeFabricMat,
  makeMat,
  shadeHex,
  type ProceduralBuilderFn,
} from './proceduralBuilders';

/** Entry cabinets that combine storage with a place for display. +Z is the front, y = 0 the floor. */

type Vec3 = [number, number, number];

const lathe = (points: [number, number][]) =>
  new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 24);

const carcass = (hex: string) => makeMat(shadeHex(hex, -0.04), 0.5);

/** Things to display; `at` is the middle of the underside. */
export const decor = {
  vase(g: THREE.Group, [x, y, z]: Vec3, scale = 1) {
    const v = new THREE.Group();
    addMesh(
      v,
      lathe([[0.001, 0], [0.032, 0], [0.05, 0.05], [0.042, 0.11], [0.02, 0.145], [0.025, 0.16], [0.018, 0.16]]),
      makeMat('#D9CBB8', 0.75)
    );
    const twig = makeMat('#8A6B4C', 0.8);
    const leaf = makeMat('#94A484', 0.8);
    for (const [lean, turn, len] of [[0.3, 0, 0.2], [0.24, 2.2, 0.17], [0.34, 4.1, 0.15]]) {
      const branch = new THREE.Group();
      branch.position.y = 0.14;
      branch.rotation.set(0, turn, lean);
      addMesh(branch, new THREE.CylinderGeometry(0.002, 0.003, len, 6), twig, [0, len / 2, 0]);
      for (let i = 0; i < 5; i++) {
        const l = addMesh(branch, new THREE.SphereGeometry(0.014, 8, 6), leaf, [
          i % 2 ? 0.013 : -0.013,
          len * (0.4 + i * 0.15),
          0,
        ]);
        l.scale.set(1, 0.55, 0.4);
      }
      v.add(branch);
    }
    v.scale.setScalar(scale);
    v.position.set(x, y, z);
    g.add(v);
  },
  books(g: THREE.Group, [x, y, z]: Vec3) {
    ['#C9B7A0', '#F4EFE8', '#A9B49C'].forEach((c, i) =>
      addMesh(g, box(0.17 - i * 0.015, 0.022, 0.12 - i * 0.008), makeMat(c, 0.7), [x + i * 0.004, y + 0.011 + i * 0.022, z])
    );
  },
  tray(g: THREE.Group, [x, y, z]: Vec3) {
    addMesh(g, createRoundedSlabGeo(0.2, 0.014, 0.12, 0.03, 0.004), makeMat('#8C5A3C', 0.6), [x, y, z]);
    addMesh(g, new THREE.TorusGeometry(0.014, 0.002, 8, 18), steel(), [x - 0.03, y + 0.017, z], [Math.PI / 2, 0, 0]);
    addMesh(g, box(0.04, 0.003, 0.01), steel(), [x + 0.004, y + 0.017, z + 0.004]);
  },
  frame(g: THREE.Group, [x, y, z]: Vec3) {
    const tilt: Vec3 = [-0.12, 0, 0];
    addMesh(g, box(0.15, 0.2, 0.012), oak(), [x, y + 0.101, z], tilt);
    addMesh(g, box(0.122, 0.172, 0.004), makeMat('#FBF8F3', 0.8), [x, y + 0.102, z + 0.007], tilt);
    addMesh(g, new THREE.CircleGeometry(0.032, 24), makeMat('#C98B62', 0.8), [x, y + 0.112, z + 0.0105], tilt);
  },
  bowl(g: THREE.Group, [x, y, z]: Vec3) {
    addMesh(g, lathe([[0.001, 0], [0.03, 0], [0.062, 0.04], [0.066, 0.05], [0.058, 0.046], [0.001, 0.012]]), makeMat('#EADFCF', 0.6), [x, y, z]);
  },
  orb(g: THREE.Group, [x, y, z]: Vec3) {
    addMesh(g, new THREE.TorusGeometry(0.05, 0.017, 14, 32), makeMat('#B96A42', 0.55), [x, y + 0.067, z], [0, 0.4, 0]);
  },
};

const DISPLAY_ORDER = [decor.vase, decor.books, decor.orb, decor.frame, decor.bowl] as const;

/** Display pieces side by side, as many as the width allows. */
function addDisplayRow(g: THREE.Group, w: number, y: number, z: number, start = 0) {
  const count = Math.max(1, Math.floor(w / 0.27));
  for (let i = 0; i < count; i++) {
    DISPLAY_ORDER[(start + i) % DISPLAY_ORDER.length](g, [-w / 2 + (w * (i + 0.5)) / count, y, z]);
  }
}

function addShoes(g: THREE.Group, [x, y, z]: Vec3, color: string) {
  for (const s of [-1, 1]) {
    addMesh(g, createRoundedSlabGeo(0.08, 0.05, 0.23, 0.036, 0.012), makeMat(color, 0.8), [x + s * 0.05, y, z]);
  }
}

/** Full-height cabinet: shoes below, open niche at hand height, long-term storage above. */
function buildTallNiche(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const legGap = 0.15;
  const nicheY = 0.95;
  const nicheTop = 1.45;
  const side = 0.02;
  const count = Math.max(2, Math.round(w / 0.45));
  const front = d / 2 - DOOR;

  // Open toe space for everyday slippers
  addMesh(group, box(w - 0.04, legGap, 0.02), shadow(), [0, legGap / 2, -d / 2 + 0.04]);
  for (const s of [-1, 1]) {
    addMesh(group, box(side, legGap, d - DOOR), paint, [s * (w / 2 - side / 2), legGap / 2, -DOOR / 2]);
  }
  addShoes(group, [-w / 4, 0, 0.02], '#D8C9B4');
  addLed(group, [w - 0.08, 0.006, 0.012], [0, legGap - 0.004, d / 2 - 0.06], 1.3);

  addMesh(group, box(w, nicheY - 0.024 - legGap, d - DOOR), carcass(colorHex), [
    0,
    (legGap + nicheY - 0.024) / 2,
    -DOOR / 2,
  ]);
  addDoorRow(group, { w, y: legGap, h: nicheY - 0.024 - legGap, z: front, count, mat: paint, pullY: 0.6 });

  addMesh(group, box(w, 0.024, d), wood, [0, nicheY - 0.012, 0]);
  addMesh(group, box(w - side * 2, nicheTop - nicheY, 0.014), wood, [0, (nicheY + nicheTop) / 2, -d / 2 + 0.007]);
  for (const s of [-1, 1]) {
    addMesh(group, box(side, nicheTop - nicheY, d - DOOR), wood, [
      s * (w / 2 - side / 2),
      (nicheY + nicheTop) / 2,
      -DOOR / 2,
    ]);
  }
  addLed(group, [w - 0.08, 0.008, 0.014], [0, nicheTop - 0.005, d / 2 - 0.07], 2);
  decor.tray(group, [-w / 2 + 0.17, nicheY, 0.04]);
  decor.vase(group, [w / 2 - 0.15, nicheY, -0.02], 1.15);
  if (w >= 0.8) decor.frame(group, [0.02, nicheY, -d / 2 + 0.07]);

  const topH = h - nicheTop;
  addMesh(group, box(w, topH, d - DOOR), carcass(colorHex), [0, nicheTop + topH / 2, -DOOR / 2]);
  addDoorRow(group, { w, y: nicheTop, h: topH, z: front, count, mat: paint, pullY: 0.16 });
  return group;
}

/** Shoe bench with drawers, coat pegs on an oak back, and a cabinet on top. */
function buildBench(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const seatY = 0.42;
  const topH = 0.38;
  const topY = h - topH;
  const topD = Math.min(0.3, d);
  const topZ = (topD - d) / 2;
  const count = Math.max(2, Math.round(w / 0.5));

  addMesh(group, box(w - 0.03, 0.06, d - 0.06), shadow(), [0, 0.03, -0.03]);
  addMesh(group, box(w, seatY - 0.084, d - DOOR), carcass(colorHex), [0, 0.06 + (seatY - 0.084) / 2, -DOOR / 2]);
  addDoorRow(group, { w, y: 0.06, h: seatY - 0.1, z: d / 2 - DOOR, count, mat: paint });
  addMesh(group, box(w, 0.024, d), wood, [0, seatY - 0.012, 0]);
  addMesh(group, createRoundedSlabGeo(w - 0.04, 0.055, d - 0.05, 0.03, 0.014), makeFabricMat('#E4D8C7'), [0, seatY, 0.015]);

  // Slatted oak back with pegs
  const backH = topY - seatY;
  const backZ = -d / 2;
  addMesh(group, box(w, backH, 0.01), makeMat('#C9A77D', 0.7), [0, seatY + backH / 2, backZ + 0.005]);
  const slats = Math.max(6, Math.round(w / 0.06));
  for (let i = 0; i < slats; i++) {
    addMesh(group, box(w / slats - 0.012, backH, 0.012), wood, [
      -w / 2 + (w * (i + 0.5)) / slats,
      seatY + backH / 2,
      backZ + 0.016,
    ]);
  }
  const pegY = topY - 0.17;
  const pegs = Math.max(3, Math.round(w / 0.24));
  const pegX = (i: number) => -w / 2 + (w * (i + 0.5)) / pegs;
  for (let i = 0; i < pegs; i++) {
    addMesh(group, new THREE.CylinderGeometry(0.012, 0.012, 0.07, 14), steel(), [pegX(i), pegY, backZ + 0.055], [Math.PI / 2, 0, 0]);
  }
  // A coat and a tote bag, kept within the width
  const coatX = Math.max(pegX(0), -w / 2 + 0.18);
  const coat = makeFabricMat('#C6B39A');
  addMesh(group, createRoundedSlabGeo(0.25, 0.64, 0.07, 0.03, 0.02), coat, [coatX, pegY - 0.66, backZ + 0.075]);
  for (const s of [-1, 1]) {
    addMesh(group, new THREE.CapsuleGeometry(0.03, 0.42, 6, 10), coat, [coatX + s * 0.135, pegY - 0.29, backZ + 0.07], [0, 0, s * 0.08]);
  }
  const bagX = pegX(pegs - 1);
  addMesh(group, new THREE.TorusGeometry(0.075, 0.005, 8, 24, Math.PI), makeMat('#8C5A3C', 0.6), [bagX, pegY - 0.08, backZ + 0.07]);
  addMesh(group, createRoundedSlabGeo(0.24, 0.24, 0.07, 0.02, 0.01), makeFabricMat('#F1EADF'), [bagX, pegY - 0.32, backZ + 0.07]);

  addMesh(group, box(w, topH, topD - DOOR), carcass(colorHex), [0, topY + topH / 2, topZ - DOOR / 2]);
  addDoorRow(group, { w, y: topY + 0.012, h: topH - 0.012, z: topZ + topD / 2 - DOOR, count, mat: paint });
  addLed(group, [w - 0.06, 0.008, 0.014], [0, topY - 0.004, topZ + topD / 2 - 0.07], 1.8);
  return group;
}

/** Low cabinet under a see-through oak screen: divides the entry without blocking the light. */
function buildScreenDivider(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const topY = 0.88;
  const post = 0.03;
  const count = Math.max(2, Math.round(w / 0.42));

  addMesh(group, box(w - 0.03, 0.07, d - 0.06), shadow(), [0, 0.035, 0]);
  addMesh(group, box(w, topY - 0.095, d - DOOR), paint, [0, 0.07 + (topY - 0.095) / 2, -DOOR / 2]);
  addDoorRow(group, { w, y: 0.07, h: topY - 0.095, z: d / 2 - DOOR, count, mat: paint, pullY: 0.52 });
  addMesh(group, box(w, 0.025, d), wood, [0, topY - 0.0125, 0]);

  // Frame; slats fill one side and open shelves the other
  const upH = h - topY;
  const shelfW = Math.min(0.5, w * 0.46);
  const splitX = w / 2 - shelfW;
  for (const x of [-w / 2 + post / 2, splitX, w / 2 - post / 2]) {
    addMesh(group, box(post, upH - post, post), wood, [x, topY + (upH - post) / 2, 0]);
  }
  addMesh(group, box(w, post, post), wood, [0, h - post / 2, 0]);
  const slatW = splitX - post / 2 - (-w / 2 + post);
  const slats = Math.max(3, Math.round(slatW / 0.055));
  for (let i = 0; i < slats; i++) {
    addMesh(group, box(0.018, upH - post, 0.024), wood, [
      -w / 2 + post + (slatW * (i + 0.5)) / slats,
      topY + (upH - post) / 2,
      0,
    ]);
  }
  const innerW = shelfW - post * 1.5;
  const shelfX = splitX + post / 2 + innerW / 2;
  const shelfD = Math.min(0.2, d);
  const shelves = Math.max(1, Math.round(upH / 0.4) - 1);
  for (let i = 0; i <= shelves; i++) {
    const y = topY + ((upH - post) * i) / (shelves + 1);
    if (i > 0) addMesh(group, box(innerW, 0.018, shelfD), wood, [shelfX, y - 0.009, 0]);
    DISPLAY_ORDER[(i * 2) % DISPLAY_ORDER.length](group, [shelfX, y, 0]);
  }
  decor.bowl(group, [-w / 4, topY, d / 2 - 0.08]);
  return group;
}

/** Very shallow cabinet whose flaps tip forward, with a ledge for display. */
function buildSlimFlip(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const foot = 0.1;
  const top = h - 0.022;
  const rows = Math.max(2, Math.round((top - foot) / 0.38));
  const columns = Math.max(1, Math.round(w / 0.5));
  const rowH = (top - foot) / rows;

  for (const s of [-1, 1]) {
    addMesh(group, box(0.022, foot, d - 0.03), oak(), [s * (w / 2 - 0.05), foot / 2, -0.01]);
  }
  addMesh(group, box(w, top - foot, d - DOOR), carcass(colorHex), [0, (foot + top) / 2, -DOOR / 2]);
  for (let r = 0; r < rows; r++) {
    // The gap above each flap is its finger pull
    addDoorRow(group, { w, y: foot + r * rowH, h: rowH - 0.012, z: d / 2 - DOOR, count: columns, mat: paint });
  }
  addMesh(group, createRoundedSlabGeo(w + 0.004, 0.022, d + 0.004, 0.012, 0.004), oak(), [0, top, 0]);
  addDisplayRow(group, w - 0.06, h, -0.005);
  return group;
}

/** Arched, lit display niche above closed doors. */
function buildArchDisplay(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const paint = finish(colorHex);
  const wood = oak();
  const baseY = 0.78;
  const side = 0.02;
  const upH = h - baseY;
  const midY = baseY + upH / 2;
  const front = d / 2 - DOOR;

  addMesh(group, box(w - 0.03, 0.06, d - 0.05), shadow(), [0, 0.03, -0.02]);
  addMesh(group, box(w, baseY - 0.06, d - DOOR), carcass(colorHex), [0, (0.06 + baseY) / 2, -DOOR / 2]);
  addDoorRow(group, { w, y: 0.06, h: baseY - 0.06, z: front, count: 2, mat: paint, pullY: 0.46 });

  addMesh(group, box(w - side * 2, upH - side, 0.014), wood, [0, midY - side / 2, -d / 2 + 0.007]);
  for (const s of [-1, 1]) {
    addMesh(group, box(side, upH, d - DOOR), paint, [s * (w / 2 - side / 2), midY, -DOOR / 2]);
  }
  addMesh(group, box(w - side * 2, side, d - DOOR), paint, [0, h - side / 2, -DOOR / 2]);

  // Front panel with the arch cut out
  const rim = 0.065;
  const r = w / 2 - rim;
  const spring = h - rim - r;
  const panel = new THREE.Shape();
  panel.moveTo(-w / 2, baseY);
  panel.lineTo(w / 2, baseY);
  panel.lineTo(w / 2, h);
  panel.lineTo(-w / 2, h);
  panel.closePath();
  const arch = new THREE.Path();
  arch.moveTo(-r, baseY + 0.03);
  arch.lineTo(-r, spring);
  arch.absarc(0, spring, r, Math.PI, 0, true);
  arch.lineTo(r, baseY + 0.03);
  arch.closePath();
  panel.holes.push(arch);
  addMesh(group, new THREE.ExtrudeGeometry(panel, { depth: DOOR, bevelEnabled: false, curveSegments: 28 }), paint, [0, 0, front]);

  addMesh(group, box(w - side * 2, 0.03, d - DOOR - 0.014), wood, [0, baseY + 0.015, -DOOR / 2 + 0.007]);
  const floorY = baseY + 0.03;
  const tiers = Math.max(2, Math.round((h - rim - floorY) / 0.38));
  for (let i = 0; i < tiers; i++) {
    const y = floorY + ((h - rim - floorY) * i) / tiers;
    if (i > 0) {
      addMesh(group, box(w - side * 2, 0.018, d - 0.07), wood, [0, y - 0.009, -0.021]);
      addLed(group, [w - side * 2 - 0.06, 0.006, 0.01], [0, y - 0.021, -d / 2 + 0.03], 1.8);
    }
    addDisplayRow(group, r * 2 - 0.02, y, -0.01, i * 2);
  }
  addLed(group, [w * 0.5, 0.006, 0.01], [0, h - side - 0.004, -d / 2 + 0.03], 1.8);
  return group;
}

/** Wall-hung console with drawers, a shoe shelf below and a round lit mirror above. */
function buildConsoleMirror(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const wood = oak();
  const topY = 0.86;
  const boxH = 0.2;
  const count = w >= 0.9 ? 2 : 1;

  addMesh(group, box(w, boxH, d - DOOR), carcass(colorHex), [0, topY - 0.024 - boxH / 2, -DOOR / 2]);
  addDoorRow(group, { w, y: topY - 0.024 - boxH, h: boxH - 0.012, z: d / 2 - DOOR, count, mat: finish(colorHex) });
  addMesh(group, createRoundedSlabGeo(w + 0.006, 0.024, d + 0.004, 0.02, 0.005), wood, [0, topY - 0.024, 0]);
  addLed(group, [w - 0.1, 0.006, 0.014], [0, topY - 0.024 - boxH - 0.003, -d / 2 + 0.06], 1.6);

  addMesh(group, createRoundedSlabGeo(w, 0.028, d - 0.02, 0.02, 0.005), wood, [0, 0.2, -0.01]);
  addShoes(group, [-w / 4, 0.228, 0], '#E9E0D3');
  addShoes(group, [w / 4, 0.228, 0], '#9A7B5E');

  // Mirror on the wall, its top at the height of the piece
  const r = Math.min(0.34, w * 0.36);
  const y = h - r - 0.012;
  const flat: Vec3 = [Math.PI / 2, 0, 0];
  const wallZ = -d / 2;
  addMesh(group, new THREE.CylinderGeometry(r - 0.03, r - 0.03, 0.02, 48), shadow(), [0, y, wallZ + 0.01], flat);
  const halo = addMesh(group, new THREE.TorusGeometry(r - 0.012, 0.009, 10, 56), makeMat('#FFF3DB', 0.2, 0, { emissive: '#FFDFAC', emissiveIntensity: 1.9 }), [0, y, wallZ + 0.014]);
  halo.castShadow = false;
  addMesh(group, new THREE.CylinderGeometry(r, r, 0.012, 56), makeMat('#DDE6E8', 0.08, 0.3), [0, y, wallZ + 0.03], flat);
  addMesh(group, new THREE.TorusGeometry(r, 0.01, 12, 64), wood, [0, y, wallZ + 0.03]);

  decor.tray(group, [-w / 2 + 0.17, topY, 0.02]);
  decor.vase(group, [w / 2 - 0.14, topY, 0], 1.1);
  return group;
}

export const ENTRY_CABINET_BUILDERS: Record<string, ProceduralBuilderFn> = {
  entry_tall_niche: buildTallNiche,
  entry_bench: buildBench,
  entry_screen_divider: buildScreenDivider,
  entry_slim_flip: buildSlimFlip,
  entry_arch_display: buildArchDisplay,
  entry_console_mirror: buildConsoleMirror,
};
