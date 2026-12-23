import * as THREE from 'three';
import type { FurnitureCatalogItem } from '../types/model';

export type ProceduralBuilderFn = (
  item: FurnitureCatalogItem,
  colorHex: string
) => THREE.Group;

// ---------------------------------------------------------------------------
// Cached Procedural Textures (created once, shared across meshes)
// ---------------------------------------------------------------------------

let cachedOakTexture: THREE.CanvasTexture | null = null;
let cachedFabricTexture: THREE.CanvasTexture | null = null;
let cachedRugTexture: THREE.CanvasTexture | null = null;

function createOakTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedOakTexture) return cachedOakTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#E6CFAF';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle horizontal pale oak grain streaks
  for (let i = 0; i < 90; i++) {
    const y = (i / 90) * 256;
    const alpha = 0.03 + ((i * 37) % 10) * 0.008;
    ctx.fillStyle = i % 2 === 0 ? `rgba(155, 118, 74, ${alpha})` : `rgba(255, 248, 236, ${alpha * 0.7})`;
    ctx.fillRect(0, y, 256, 1.5 + ((i * 13) % 3));
  }
  // Fine cathedral pores
  ctx.strokeStyle = 'rgba(138, 102, 62, 0.08)';
  ctx.lineWidth = 1;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    const baseY = (i * 17) % 256;
    ctx.moveTo(0, baseY);
    ctx.bezierCurveTo(85, baseY + 6, 170, baseY - 6, 256, baseY);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedOakTexture = tex;
  return tex;
}

function createFabricTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedFabricTexture) return cachedFabricTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 128, 128);

  // Soft bouclé / linen cross-weave micro-texture
  for (let y = 0; y < 128; y += 4) {
    ctx.fillStyle = 'rgba(120, 105, 88, 0.06)';
    ctx.fillRect(0, y, 128, 1);
  }
  for (let x = 0; x < 128; x += 4) {
    ctx.fillStyle = 'rgba(120, 105, 88, 0.05)';
    ctx.fillRect(x, 0, 1, 128);
  }
  for (let i = 0; i < 320; i++) {
    const x = (i * 53) % 128;
    const y = (i * 29) % 128;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(90, 76, 62, 0.05)' : 'rgba(255, 255, 255, 0.14)';
    ctx.fillRect(x, y, 2, 2);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedFabricTexture = tex;
  return tex;
}

function createRugTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  if (cachedRugTexture) return cachedRugTexture;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, 256, 256);

  // Flatweave ribbed texture
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(130, 115, 95, 0.11)' : 'rgba(180, 168, 150, 0.05)';
    ctx.fillRect(0, y, 256, 1.5);
  }
  for (let x = 0; x < 256; x += 6) {
    ctx.fillStyle = 'rgba(110, 95, 78, 0.06)';
    ctx.fillRect(x, 0, 1.2, 256);
  }
  // Subtle woven border band
  ctx.strokeStyle = 'rgba(145, 130, 110, 0.22)';
  ctx.lineWidth = 10;
  ctx.strokeRect(10, 10, 236, 236);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  cachedRugTexture = tex;
  return tex;
}

// ---------------------------------------------------------------------------
// Material & Geometry Helpers
// ---------------------------------------------------------------------------

export function makeMat(
  color: string | number,
  roughness = 0.72,
  metalness = 0.02,
  opts?: {
    map?: THREE.Texture | null;
    emissive?: string;
    emissiveIntensity?: number;
    transparent?: boolean;
    opacity?: number;
  }
): THREE.MeshStandardMaterial {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    map: opts?.map ?? null,
    transparent: opts?.transparent ?? false,
    opacity: opts?.opacity ?? 1,
  });
  if (opts?.emissive) {
    mat.emissive = new THREE.Color(opts.emissive);
    mat.emissiveIntensity = opts.emissiveIntensity ?? 0.5;
  }
  return mat;
}

export function makeFabricMat(colorHex: string, roughness = 0.92): THREE.MeshStandardMaterial {
  const tex = createFabricTexture();
  return makeMat(colorHex, roughness, 0.0, { map: tex });
}

export function makeOakMat(colorHex = '#DEC19A', roughness = 0.54): THREE.MeshStandardMaterial {
  const tex = createOakTexture();
  return makeMat(colorHex, roughness, 0.04, { map: tex });
}

export function shadeHex(hex: string, factor: number): string {
  const c = new THREE.Color(hex);
  if (factor >= 0) {
    c.lerp(new THREE.Color('#FFFFFF'), Math.min(1, factor));
  } else {
    c.lerp(new THREE.Color('#2B221A'), Math.min(1, -factor));
  }
  return `#${c.getHexString()}`;
}

export function addMesh(
  parent: THREE.Object3D,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  pos: [number, number, number] = [0, 0, 0],
  rot: [number, number, number] = [0, 0, 0],
  castShadow = true,
  receiveShadow = true
): THREE.Mesh {
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(pos[0], pos[1], pos[2]);
  mesh.rotation.set(rot[0], rot[1], rot[2]);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);
  return mesh;
}

/**
 * Creates a rounded rectangle Shape centered at (0, 0) in XY plane.
 */
function createRoundedRectShape(w: number, d: number, radius: number): THREE.Shape {
  const r = Math.min(radius, w * 0.48, d * 0.48);
  const hw = w * 0.5;
  const hd = d * 0.5;
  const s = new THREE.Shape();
  s.moveTo(-hw + r, -hd);
  s.lineTo(hw - r, -hd);
  s.quadraticCurveTo(hw, -hd, hw, -hd + r);
  s.lineTo(hw, hd - r);
  s.quadraticCurveTo(hw, hd, hw - r, hd);
  s.lineTo(-hw + r, hd);
  s.quadraticCurveTo(-hw, hd, -hw, hd - r);
  s.lineTo(-hw, -hd + r);
  s.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
  return s;
}

/**
 * Extrudes a rounded horizontal slab grounded at local y = 0..height.
 */
export function createRoundedSlabGeo(
  w: number,
  h: number,
  d: number,
  cornerRadius: number,
  bevel = 0.012
): THREE.BufferGeometry {
  const b = Math.min(bevel, h * 0.3, cornerRadius * 0.45);
  const shape = createRoundedRectShape(
    Math.max(0.02, w - b * 2),
    Math.max(0.02, d - b * 2),
    Math.max(0.005, cornerRadius - b)
  );
  const depth = Math.max(0.005, h - b * 2);
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: b > 0.001,
    bevelSegments: 3,
    steps: 1,
    bevelSize: b,
    bevelThickness: b,
    curveSegments: 14,
  });
  // Rotate so extrusion goes along +Y and ground at y = 0
  geo.rotateX(-Math.PI / 2);
  geo.computeBoundingBox();
  if (geo.boundingBox) {
    geo.translate(0, -geo.boundingBox.min.y, 0);
  }
  geo.computeVertexNormals();
  return geo;
}

/**
 * Soft plush throw pillow built from a squashed sphere with pinched proportions.
 */
export function addThrowPillow(
  parent: THREE.Object3D,
  w: number,
  h: number,
  d: number,
  colorHex: string,
  pos: [number, number, number],
  rot: [number, number, number]
): void {
  const geo = new THREE.SphereGeometry(0.5, 18, 14);
  geo.scale(w, h, d);
  const mat = makeFabricMat(colorHex, 0.94);
  addMesh(parent, geo, mat, pos, rot, true, true);
}

/**
 * Helper to add a slim wall-mounted OLED TV above TV consoles, sized cleanly
 * to fit inside the 960 mm Center TV Bay (X = 3.205..4.165) below the 1.94 m
 * overhead 3-door hanging cabinet with zero side/top clipping.
 */
function addWallMountedTV(
  parent: THREE.Object3D,
  consoleW: number,
  consoleH: number,
  consoleD: number
): void {
  const tvW = Math.min(0.86, Math.max(0.76, consoleW * 0.9));
  const tvH = tvW * 0.5625; // 16:9 aspect (~0.476m for 0.846m width)
  const tvD = 0.024;
  // Keeps TV bottom cleanly above console/vases and TV top strictly <= 1.68 m world Y
  const tvCenterY = Math.min(consoleH + 0.54, 1.4 - tvH * 0.5);
  const tvZ = -consoleD * 0.5 + 0.035;

  const bezelMat = makeMat('#1D1B1A', 0.36, 0.45);
  const screenMat = makeMat('#121316', 0.14, 0.25);
  const mountMat = makeMat('#2A2826', 0.5, 0.5);

  // Recessed rear bracket
  addMesh(
    parent,
    new THREE.BoxGeometry(tvW * 0.45, tvH * 0.42, 0.02),
    mountMat,
    [0, tvCenterY, tvZ - 0.02],
    [0, 0, 0],
    true,
    false
  );
  // Slim matte black frame
  addMesh(
    parent,
    new THREE.BoxGeometry(tvW, tvH, tvD),
    bezelMat,
    [0, tvCenterY, tvZ],
    [0, 0, 0],
    true,
    true
  );
  // Glossy dark OLED display plane
  addMesh(
    parent,
    new THREE.BoxGeometry(tvW - 0.024, tvH - 0.024, 0.004),
    screenMat,
    [0, tvCenterY, tvZ + tvD * 0.5 + 0.001],
    [0, 0, 0],
    false,
    true
  );
}

// ---------------------------------------------------------------------------
// 1. SOFAS
// ---------------------------------------------------------------------------

function buildSofaModular(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const fabricMain = makeFabricMat(colorHex, 0.93);
  const fabricCushion = makeFabricMat(shadeHex(colorHex, 0.06), 0.95);
  const plinthOak = makeOakMat('#CBA87E', 0.58);

  const plinthH = 0.055;
  const baseH = 0.18;
  const seatCushionH = 0.18;
  const armW = Math.min(0.18, w * 0.1);
  const backD = Math.min(0.18, d * 0.22);

  // Recessed wooden plinth
  addMesh(
    group,
    new THREE.BoxGeometry(w - 0.12, plinthH, d - 0.12),
    plinthOak,
    [0, plinthH * 0.5, 0]
  );

  // Lower upholstered chassis
  addMesh(
    group,
    createRoundedSlabGeo(w, baseH, d, 0.045, 0.012),
    fabricMain,
    [0, plinthH, 0]
  );

  // Back frame (along -Z)
  const backFrameH = Math.max(0.32, h - plinthH - baseH - 0.05);
  addMesh(
    group,
    createRoundedSlabGeo(w, backFrameH, backD, 0.045, 0.014),
    fabricMain,
    [0, plinthH + baseH - 0.02, -d * 0.5 + backD * 0.5]
  );

  // Left & Right low modern armrests
  const armH = Math.max(0.28, h * 0.62 - plinthH);
  addMesh(
    group,
    createRoundedSlabGeo(armW, armH, d - 0.02, 0.04, 0.012),
    fabricMain,
    [-w * 0.5 + armW * 0.5, plinthH + 0.04, 0.01]
  );
  addMesh(
    group,
    createRoundedSlabGeo(armW, armH, d - 0.02, 0.04, 0.012),
    fabricMain,
    [w * 0.5 - armW * 0.5, plinthH + 0.04, 0.01]
  );

  // 2 Modular plush seat cushions with center seam
  const innerW = w - armW * 2 - 0.02;
  const cushionW = innerW * 0.5 - 0.012;
  const seatD = d - backD + 0.02;
  const seatZ = backD * 0.5;
  for (const side of [-1, 1]) {
    addMesh(
      group,
      createRoundedSlabGeo(cushionW, seatCushionH, seatD, 0.055, 0.026),
      fabricCushion,
      [side * (cushionW * 0.5 + 0.008), plinthH + baseH - 0.01, seatZ]
    );
  }

  // 2 Plump angled back cushions
  const backCushionH = Math.max(0.3, h - (plinthH + baseH + seatCushionH) + 0.04);
  for (const side of [-1, 1]) {
    const bcGeo = createRoundedSlabGeo(cushionW * 0.98, backCushionH, 0.16, 0.05, 0.03);
    addMesh(
      group,
      bcGeo,
      fabricCushion,
      [side * (cushionW * 0.5 + 0.008), plinthH + baseH + seatCushionH - 0.04, -d * 0.5 + backD + 0.06],
      [-0.14, 0, 0]
    );
  }

  // Signature throw pillows matching image.png: Cognac hero (#6B3410) + oatmeal linen pillows
  const seatTopY = plinthH + baseH + seatCushionH;
  addThrowPillow(
    group,
    0.36,
    0.34,
    0.13,
    '#6B3410',
    [w * 0.16, seatTopY + 0.14, -d * 0.5 + backD + 0.16],
    [-0.22, -0.24, -0.06]
  );
  addThrowPillow(
    group,
    0.31,
    0.29,
    0.11,
    '#DFD5C7',
    [w * 0.34, seatTopY + 0.12, -d * 0.5 + backD + 0.21],
    [-0.18, -0.45, 0.12]
  );
  addThrowPillow(
    group,
    0.32,
    0.3,
    0.11,
    '#EDE6DC',
    [-w * 0.31, seatTopY + 0.13, -d * 0.5 + backD + 0.19],
    [-0.2, 0.36, -0.08]
  );

  return group;
}

function buildSofaCurved(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const boucleMat = makeFabricMat(colorHex, 0.96);
  const boucleSoft = makeFabricMat(shadeHex(colorHex, 0.05), 0.97);
  const oakFeetMat = makeOakMat('#C8A47A', 0.56);

  const footH = 0.05;
  const seatH = 0.36;

  // Recessed wooden bun feet
  const footGeo = new THREE.CylinderGeometry(0.035, 0.028, footH, 12);
  for (const fx of [-w * 0.36, w * 0.36]) {
    for (const fz of [-d * 0.28, d * 0.28]) {
      addMesh(group, footGeo, oakFeetMat, [fx, footH * 0.5, fz]);
    }
  }

  // Pill-shaped stadium seat base
  const seatGeo = createRoundedSlabGeo(w * 0.96, seatH, d * 0.94, d * 0.44, 0.045);
  addMesh(group, seatGeo, boucleSoft, [0, footH, 0.02]);

  // Sculptural sweeping curved backrest composed of softly overlapping rounded bolsters
  const backH = Math.max(0.32, h - footH - seatH * 0.55);
  const segments = 9;
  const rx = w * 0.43;
  const rz = d * 0.38;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments; // 0..1 across -PI..0 (rear arc from left arm to right arm)
    const angle = Math.PI + t * Math.PI; // PI -> 2*PI -> sin <= 0 (-Z rear)
    const cx = Math.cos(angle) * rx;
    const cz = Math.sin(angle) * rz - 0.02;
    // Slightly taller at center back, tapering smoothly toward arms
    const archFactor = 0.72 + 0.28 * Math.sin(t * Math.PI);
    const segH = backH * archFactor;
    const cylGeo = new THREE.CapsuleGeometry(0.115, Math.max(0.08, segH - 0.22), 8, 14);
    addMesh(
      group,
      cylGeo,
      boucleMat,
      [cx, footH + seatH * 0.52 + segH * 0.45, cz],
      [0, -angle, 0]
    );
  }

  // Accent pillows (cognac + cream round ball cushion)
  const seatTopY = footH + seatH;
  addThrowPillow(
    group,
    0.32,
    0.3,
    0.12,
    '#7A3B14',
    [-w * 0.2, seatTopY + 0.13, -d * 0.14],
    [-0.22, 0.3, -0.05]
  );
  addMesh(
    group,
    new THREE.SphereGeometry(0.14, 18, 14),
    makeFabricMat('#E4D9C8', 0.96),
    [w * 0.22, seatTopY + 0.12, -d * 0.1]
  );

  return group;
}

function buildSofaOakFrame(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const oakMat = makeOakMat('#D8B88F', 0.52);
  const cushionMat = makeFabricMat(colorHex, 0.91);

  const legH = 0.24;
  const railH = 0.055;
  const frameInset = 0.04;

  // 4 Tapered Nordic oak legs
  const legGeo = new THREE.CylinderGeometry(0.024, 0.017, legH, 12);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(
        group,
        legGeo,
        oakMat,
        [sx * (w * 0.5 - frameInset), legH * 0.5, sz * (d * 0.5 - frameInset)],
        [sz * 0.06, 0, -sx * 0.06]
      );
    }
  }

  // Oak base platform rail
  addMesh(
    group,
    createRoundedSlabGeo(w - 0.04, railH, d - 0.04, 0.03, 0.008),
    oakMat,
    [0, legH - 0.01, 0]
  );

  // Exposed wooden side armrests & vertical posts
  const armY = legH + 0.32;
  for (const sx of [-1, 1]) {
    const xPos = sx * (w * 0.5 - 0.035);
    addMesh(group, createRoundedSlabGeo(0.055, 0.035, d - 0.08, 0.02, 0.006), oakMat, [xPos, armY, 0]);
    for (const sz of [-0.34, 0, 0.34]) {
      addMesh(
        group,
        new THREE.CylinderGeometry(0.014, 0.014, armY - legH, 10),
        oakMat,
        [xPos, legH + (armY - legH) * 0.5, sz * d]
      );
    }
  }

  // Slatted oak rear backrest frame
  const backTopY = h - 0.04;
  addMesh(
    group,
    new THREE.BoxGeometry(w - 0.08, 0.04, 0.035),
    oakMat,
    [0, backTopY, -d * 0.5 + 0.05]
  );
  const slatCount = 7;
  for (let i = 0; i < slatCount; i++) {
    const x = -w * 0.4 + (i / (slatCount - 1)) * (w * 0.8);
    addMesh(
      group,
      new THREE.BoxGeometry(0.032, backTopY - legH, 0.02),
      oakMat,
      [x, legH + (backTopY - legH) * 0.5, -d * 0.5 + 0.05]
    );
  }

  // 2 Crisp seat cushions + 2 backrest cushions
  const seatCushionH = 0.16;
  const innerW = w - 0.16;
  const cw = innerW * 0.5 - 0.01;
  for (const side of [-1, 1]) {
    addMesh(
      group,
      createRoundedSlabGeo(cw, seatCushionH, d - 0.14, 0.045, 0.022),
      cushionMat,
      [side * (cw * 0.5 + 0.008), legH + railH - 0.01, 0.02]
    );
    addMesh(
      group,
      createRoundedSlabGeo(cw * 0.96, h - (legH + railH + seatCushionH) + 0.02, 0.15, 0.045, 0.024),
      cushionMat,
      [side * (cw * 0.5 + 0.008), legH + railH + seatCushionH - 0.03, -d * 0.5 + 0.16],
      [-0.14, 0, 0]
    );
  }

  // Accent pillow
  addThrowPillow(
    group,
    0.29,
    0.27,
    0.1,
    '#7A3B14',
    [-w * 0.24, legH + railH + seatCushionH + 0.12, -d * 0.16],
    [-0.2, 0.28, -0.06]
  );

  return group;
}

function buildSofaLChaise(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = buildSofaModular(item, colorHex);
  const { width: w, depth: d } = item.dimensions;
  const fabricCushion = makeFabricMat(shadeHex(colorHex, 0.06), 0.95);
  const fabricMain = makeFabricMat(colorHex, 0.93);

  // Add front-left chaise ottoman extension seamlessly blended
  const chaiseW = w * 0.34;
  const chaiseExtD = d * 0.45;
  addMesh(
    group,
    createRoundedSlabGeo(chaiseW, 0.18, chaiseExtD, 0.045, 0.012),
    fabricMain,
    [-w * 0.5 + chaiseW * 0.5 + 0.04, 0.055, d * 0.5 + chaiseExtD * 0.35]
  );
  addMesh(
    group,
    createRoundedSlabGeo(chaiseW - 0.02, 0.18, chaiseExtD, 0.055, 0.024),
    fabricCushion,
    [-w * 0.5 + chaiseW * 0.5 + 0.04, 0.225, d * 0.5 + chaiseExtD * 0.35]
  );
  return group;
}

// ---------------------------------------------------------------------------
// 2. COFFEE TABLES
// ---------------------------------------------------------------------------

function buildTablePedestal(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const r = Math.min(w, d) * 0.5;

  const bodyMat = makeMat(colorHex, 0.42, 0.04);
  const legMat = makeMat(shadeHex(colorHex, -0.06), 0.46, 0.04);

  // Sculptural rounded drum-bowl upper top matching image.png (LatheGeometry)
  const bowlH = h * 0.52;
  const bowlBottomY = h - bowlH;
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, bowlBottomY),
    new THREE.Vector2(r * 0.56, bowlBottomY),
    new THREE.Vector2(r * 0.84, bowlBottomY + bowlH * 0.22),
    new THREE.Vector2(r * 0.97, bowlBottomY + bowlH * 0.54),
    new THREE.Vector2(r, bowlBottomY + bowlH * 0.88),
    new THREE.Vector2(r * 0.97, h),
    new THREE.Vector2(0.001, h),
  ];
  const bowlGeo = new THREE.LatheGeometry(pts, 32);
  addMesh(group, bowlGeo, bodyMat, [0, 0, 0]);

  // Lower sculptural pedestal core + 3 splayed rounded tripod legs matching image.png
  const pedH = bowlBottomY + 0.03;
  addMesh(
    group,
    new THREE.CylinderGeometry(r * 0.48, r * 0.62, pedH, 24),
    legMat,
    [0, pedH * 0.5, 0]
  );
  const legLen = Math.hypot(pedH, r * 0.24);
  const legGeo = new THREE.CylinderGeometry(0.036, 0.028, legLen, 14);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + Math.PI / 6;
    const lx = Math.cos(a) * r * 0.52;
    const lz = Math.sin(a) * r * 0.52;
    const legHolder = new THREE.Group();
    legHolder.position.set(lx, pedH * 0.48, lz);
    legHolder.rotation.y = -a;
    addMesh(legHolder, legGeo, legMat, [0, 0, 0], [0, 0, 0.28]);
    group.add(legHolder);
  }

  // Tabletop styling details matching image.png: art books + ceramic fruit bowl + amber glass
  // Stacked hardcover books
  addMesh(
    group,
    new THREE.BoxGeometry(0.22, 0.022, 0.16),
    makeMat('#F5EFE6', 0.65, 0.02),
    [-0.04, h + 0.011, 0.05],
    [0, 0.22, 0]
  );
  addMesh(
    group,
    new THREE.BoxGeometry(0.19, 0.018, 0.14),
    makeMat('#D8B5A0', 0.6, 0.02),
    [-0.03, h + 0.031, 0.045],
    [0, 0.14, 0]
  );
  // Shallow pale oak fruit boat bowl + 3 soft olive-green pears
  addMesh(
    group,
    new THREE.CylinderGeometry(0.11, 0.065, 0.036, 18),
    makeOakMat('#CAA274', 0.5),
    [0.08, h + 0.018, -0.07]
  );
  const pearMat = makeMat('#9BAE6E', 0.55, 0.02);
  addMesh(group, new THREE.SphereGeometry(0.03, 12, 10), pearMat, [0.055, h + 0.046, -0.075]);
  addMesh(group, new THREE.SphereGeometry(0.028, 12, 10), pearMat, [0.105, h + 0.044, -0.06]);
  addMesh(group, new THREE.SphereGeometry(0.026, 12, 10), makeMat('#C5CE7F', 0.55, 0.02), [0.08, h + 0.045, -0.095]);

  // Amber glass cup on book
  addMesh(
    group,
    new THREE.CylinderGeometry(0.032, 0.027, 0.055, 16),
    makeMat('#E5A645', 0.15, 0.05, { transparent: true, opacity: 0.78 }),
    [-0.02, h + 0.067, 0.04]
  );

  return group;
}

function buildTableOvalLift(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const topMat = makeOakMat(colorHex, 0.48);
  const apronMat = makeMat('#F3ECE2', 0.42, 0.02);
  const legMat = makeOakMat(shadeHex(colorHex, -0.08), 0.54);

  const topThick = 0.032;
  const apronH = 0.085;
  const legH = h - topThick - apronH + 0.02;

  // Oval/stadium top
  addMesh(
    group,
    createRoundedSlabGeo(w, topThick, d, d * 0.46, 0.008),
    topMat,
    [0, h - topThick, 0]
  );
  // Subtle lift-top seam line
  addMesh(
    group,
    new THREE.BoxGeometry(w * 0.82, 0.003, 0.004),
    makeMat('#8C7254', 0.7, 0.05),
    [0, h + 0.0005, -0.02],
    [0, 0, 0],
    false,
    false
  );
  // Under-table cream storage apron
  addMesh(
    group,
    createRoundedSlabGeo(w * 0.84, apronH, d * 0.76, d * 0.34, 0.006),
    apronMat,
    [0, h - topThick - apronH + 0.005, 0]
  );

  // 4 Splayed tapered oak legs
  const legGeo = new THREE.CylinderGeometry(0.024, 0.015, legH, 12);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(
        group,
        legGeo,
        legMat,
        [sx * w * 0.34, legH * 0.5, sz * d * 0.28],
        [sz * 0.09, 0, -sx * 0.09]
      );
    }
  }

  // Ceramic tray + mug
  addMesh(
    group,
    new THREE.CylinderGeometry(0.1, 0.095, 0.012, 20),
    makeMat('#EFE8DE', 0.35, 0.02),
    [w * 0.16, h + 0.006, 0.02]
  );
  addMesh(
    group,
    new THREE.CylinderGeometry(0.032, 0.03, 0.06, 14),
    makeMat('#D8C8B4', 0.45, 0.02),
    [w * 0.15, h + 0.042, 0.02]
  );

  return group;
}

function buildTableNesting(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const stoneMain = makeMat(colorHex, 0.3, 0.05);
  const stoneSub = makeMat(shadeHex(colorHex, -0.1), 0.38, 0.04);
  const metalMat = makeMat('#6E5B4B', 0.35, 0.55);

  const r1 = Math.min(w, d) * 0.38;
  const r2 = r1 * 0.76;
  const h1 = h;
  const h2 = h * 0.8;

  // Larger taller round table (left-back)
  const x1 = -w * 0.13;
  const z1 = -d * 0.08;
  addMesh(group, new THREE.CylinderGeometry(r1, r1, 0.024, 28), stoneMain, [x1, h1 - 0.012, z1]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2;
    addMesh(
      group,
      new THREE.CylinderGeometry(0.011, 0.01, h1 - 0.024, 10),
      metalMat,
      [x1 + Math.cos(a) * r1 * 0.78, (h1 - 0.024) * 0.5, z1 + Math.sin(a) * r1 * 0.78]
    );
  }
  addMesh(
    group,
    new THREE.TorusGeometry(r1 * 0.78, 0.008, 8, 28),
    metalMat,
    [x1, 0.06, z1],
    [Math.PI / 2, 0, 0]
  );

  // Smaller nested lower table (right-front)
  const x2 = w * 0.2;
  const z2 = d * 0.14;
  addMesh(group, new THREE.CylinderGeometry(r2, r2, 0.022, 24), stoneSub, [x2, h2 - 0.011, z2]);
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.5;
    addMesh(
      group,
      new THREE.CylinderGeometry(0.01, 0.009, h2 - 0.022, 10),
      metalMat,
      [x2 + Math.cos(a) * r2 * 0.76, (h2 - 0.022) * 0.5, z2 + Math.sin(a) * r2 * 0.76]
    );
  }

  // Scented candle jar on main table
  addMesh(
    group,
    new THREE.CylinderGeometry(0.036, 0.036, 0.065, 16),
    makeMat('#E6DDD1', 0.4, 0.02),
    [x1 + 0.03, h1 + 0.032, z1 - 0.02]
  );

  return group;
}

// ---------------------------------------------------------------------------
// 3. TV CONSOLES & MEDIA
// ---------------------------------------------------------------------------

function buildTvFloatingRounded(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const bodyMat = makeMat(colorHex, 0.36, 0.03);
  const oakTopMat = makeOakMat('#DEC19A', 0.48);
  const grooveMat = makeMat('#B8AA98', 0.7, 0.02);
  const ledMat = makeMat('#FFF0D4', 0.2, 0.0, {
    emissive: '#FFE0B0',
    emissiveIntensity: 1.1,
  });

  const topThick = 0.034;
  const bodyH = h - topThick;

  // Rounded-corner floating cabinet body (R60 curves matching image.png)
  addMesh(
    group,
    createRoundedSlabGeo(w, bodyH, d, 0.065, 0.008),
    bodyMat,
    [0, 0, 0]
  );

  // Pale oak top slab matching image.png
  addMesh(
    group,
    createRoundedSlabGeo(w + 0.006, topThick, d + 0.006, 0.068, 0.006),
    oakTopMat,
    [0, bodyH - 0.002, 0]
  );

  // Crisp vertical drawer reveal shadow-gaps across front (+Z)
  for (const frac of [-0.18, 0.18]) {
    addMesh(
      group,
      new THREE.BoxGeometry(0.005, bodyH - 0.03, 0.006),
      grooveMat,
      [w * frac, bodyH * 0.5, d * 0.5 - 0.001],
      [0, 0, 0],
      false,
      false
    );
  }
  // Subtle horizontal shadow reveal directly under oak top
  addMesh(
    group,
    new THREE.BoxGeometry(w - 0.14, 0.006, 0.006),
    grooveMat,
    [0, bodyH - 0.006, d * 0.5 - 0.001],
    [0, 0, 0],
    false,
    false
  );

  // Subtle recessed warm 3000K under-cabinet LED light bar
  addMesh(
    group,
    new THREE.BoxGeometry(w - 0.2, 0.006, 0.018),
    ledMat,
    [0, 0.002, -d * 0.22],
    [0, 0, 0],
    false,
    false
  );

  // Matte ceramic vases on right side matching image.png
  const vaseMat1 = makeMat('#C8BDB0', 0.62, 0.02);
  const vaseMat2 = makeMat('#D9CFC2', 0.65, 0.02);
  const vasePts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.042, 0),
    new THREE.Vector2(0.056, 0.065),
    new THREE.Vector2(0.044, 0.14),
    new THREE.Vector2(0.024, 0.175),
    new THREE.Vector2(0.028, 0.195),
    new THREE.Vector2(0.001, 0.195),
  ];
  addMesh(
    group,
    new THREE.LatheGeometry(vasePts, 20),
    vaseMat1,
    [w * 0.34, h, -0.02]
  );
  addMesh(
    group,
    new THREE.SphereGeometry(0.042, 16, 12),
    vaseMat2,
    [w * 0.27, h + 0.036, 0.03]
  );

  // Wall-mounted slim black 55" TV directly above console
  addWallMountedTV(group, w, h, d);

  return group;
}

function buildTvSlattedLow(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const oakMat = makeOakMat(colorHex, 0.54);
  const slatMat = makeOakMat(shadeHex(colorHex, -0.08), 0.56);
  const darkBackMat = makeMat('#3B3128', 0.8, 0.05);
  const topMat = makeMat('#F2ECE3', 0.38, 0.02);

  const legH = 0.11;
  const cabH = h - legH;

  // 4 Tapered legs + center support
  const legGeo = new THREE.CylinderGeometry(0.02, 0.014, legH, 10);
  for (const sx of [-w * 0.44, 0, w * 0.44]) {
    for (const sz of [-d * 0.36, d * 0.36]) {
      addMesh(group, legGeo, slatMat, [sx, legH * 0.5, sz]);
    }
  }

  // Cabinet carcass
  addMesh(group, createRoundedSlabGeo(w, cabH, d, 0.035, 0.006), oakMat, [0, legH, 0]);
  // Cream top inlay
  addMesh(group, createRoundedSlabGeo(w - 0.02, 0.018, d - 0.02, 0.03, 0.004), topMat, [0, h - 0.014, 0]);
  // Dark recessed backing behind front slats
  addMesh(
    group,
    new THREE.BoxGeometry(w - 0.09, cabH - 0.05, 0.012),
    darkBackMat,
    [0, legH + cabH * 0.5, d * 0.5 - 0.014],
    [0, 0, 0],
    false,
    true
  );

  // Vertical breathable oak slats across front
  const span = Math.max(0.2, w - 0.11);
  const slats = Math.max(12, Math.round(span / 0.048));
  for (let i = 0; i < slats; i++) {
    const x = -span * 0.5 + (i / (slats - 1)) * span;
    addMesh(
      group,
      new THREE.BoxGeometry(0.02, cabH - 0.048, 0.014),
      slatMat,
      [x, legH + cabH * 0.5, d * 0.5 - 0.002]
    );
  }

  // Minimalist cream soundbar on top
  addMesh(
    group,
    createRoundedSlabGeo(Math.min(0.76, w * 0.5), 0.055, 0.085, 0.024, 0.006),
    makeMat('#E6DFD5', 0.6, 0.05),
    [0, h + 0.002, 0.02]
  );

  addWallMountedTV(group, w, h, d);
  return group;
}

// ---------------------------------------------------------------------------
// 4. RUGS (elevated slightly at y = 0.004 to prevent z-fighting)
// ---------------------------------------------------------------------------

function buildRugRect(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const thick = Math.max(0.006, Math.min(0.014, h));
  const tex = createRugTexture();

  const mat = makeMat(colorHex, 0.96, 0.0, { map: tex });
  addMesh(
    group,
    createRoundedSlabGeo(w, thick, d, 0.03, 0.003),
    mat,
    [0, 0.004, 0],
    [0, 0, 0],
    false,
    true
  );
  return group;
}

function buildRugRound(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const r = Math.min(w, d) * 0.5;
  const thick = Math.max(0.006, Math.min(0.016, h));
  const tex = createRugTexture();

  const mat = makeMat(colorHex, 0.97, 0.0, { map: tex });
  addMesh(
    group,
    new THREE.CylinderGeometry(r, r * 1.008, thick, 40),
    mat,
    [0, 0.004 + thick * 0.5, 0],
    [0, 0, 0],
    false,
    true
  );
  return group;
}

// ---------------------------------------------------------------------------
// 5. BEDS
// ---------------------------------------------------------------------------

function buildBedPlatformMaster(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const oakMat = makeOakMat('#D8B88F', 0.52);
  const headboardMat = makeFabricMat(shadeHex(colorHex, 0.04), 0.94);
  const sheetMat = makeFabricMat('#F8F5F0', 0.92);
  const duvetMat = makeFabricMat(colorHex, 0.93);
  const throwMat = makeFabricMat('#C6B39A', 0.95);

  const plinthH = 0.05;
  const platformH = 0.28;
  const mattressH = 0.21;
  const headD = 0.1;

  // Recessed shadow plinth + oak storage platform base
  addMesh(group, new THREE.BoxGeometry(w - 0.1, plinthH, d - 0.1), makeOakMat('#B8966E', 0.6), [0, plinthH * 0.5, 0]);
  addMesh(
    group,
    createRoundedSlabGeo(w, platformH, d - headD * 0.4, 0.035, 0.008),
    oakMat,
    [0, plinthH, headD * 0.2]
  );

  // Upholstered vertical-channel cream headboard at -Z
  addMesh(
    group,
    createRoundedSlabGeo(w, h, headD, 0.04, 0.015),
    headboardMat,
    [0, 0, -d * 0.5 + headD * 0.5]
  );
  // Subtle vertical channel tufting pads on headboard face
  const channels = 5;
  const chW = (w - 0.08) / channels;
  for (let i = 0; i < channels; i++) {
    const cx = -(w - 0.08) * 0.5 + chW * (i + 0.5);
    addMesh(
      group,
      createRoundedSlabGeo(chW - 0.012, h - 0.42, 0.032, 0.02, 0.01),
      headboardMat,
      [cx, 0.36, -d * 0.5 + headD]
    );
  }

  // Mattress
  const matW = w - 0.06;
  const matD = d - headD - 0.06;
  const matY = plinthH + platformH - 0.02;
  const matZ = headD * 0.5;
  addMesh(group, createRoundedSlabGeo(matW, mattressH, matD, 0.06, 0.025), sheetMat, [0, matY, matZ]);

  // Layered cream duvet covering lower 70% of mattress
  const duvetD = matD * 0.72;
  const duvetZ = matZ + matD * 0.5 - duvetD * 0.5 + 0.01;
  addMesh(
    group,
    createRoundedSlabGeo(matW + 0.03, mattressH * 0.65, duvetD, 0.065, 0.03),
    duvetMat,
    [0, matY + mattressH * 0.48, duvetZ]
  );
  // Folded-back duvet cuff
  addMesh(
    group,
    createRoundedSlabGeo(matW + 0.035, 0.055, 0.16, 0.035, 0.018),
    sheetMat,
    [0, matY + mattressH * 1.05, duvetZ - duvetD * 0.5 + 0.07]
  );

  // Knitted oatmeal bed runner across foot of bed
  addMesh(
    group,
    createRoundedSlabGeo(matW + 0.05, 0.038, 0.34, 0.03, 0.014),
    throwMat,
    [0, matY + mattressH * 1.1, matZ + matD * 0.3]
  );

  // Two plush sleeping pillows + warm caramel lumbar pillow
  const pillowY = matY + mattressH + 0.07;
  const pillowZ = -d * 0.5 + headD + 0.22;
  for (const sx of [-1, 1]) {
    addThrowPillow(group, matW * 0.42, 0.14, 0.3, '#F6F2EB', [sx * matW * 0.24, pillowY, pillowZ], [-0.25, 0, 0]);
  }
  addThrowPillow(group, matW * 0.44, 0.13, 0.18, '#B8835A', [0, pillowY + 0.02, pillowZ + 0.2], [-0.32, 0, 0]);

  return group;
}

function buildBedCloudMaster(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const cloudMat = makeFabricMat(colorHex, 0.96);
  const sheetMat = makeFabricMat('#FAF7F2', 0.92);
  const duvetMat = makeFabricMat(shadeHex(colorHex, -0.04), 0.94);

  const railH = 0.3;
  const mattressH = 0.22;
  const headD = 0.18;

  // Softly puffed rounded upholstered perimeter base
  addMesh(group, createRoundedSlabGeo(w, railH, d - 0.04, 0.11, 0.04), cloudMat, [0, 0.02, 0.02]);
  // Twin oversized cloud headboard pillows at -Z
  const padW = (w - 0.06) * 0.5;
  for (const sx of [-1, 1]) {
    addMesh(
      group,
      createRoundedSlabGeo(padW, h - 0.16, headD, 0.08, 0.045),
      cloudMat,
      [sx * (padW * 0.5 + 0.008), 0.16, -d * 0.5 + headD * 0.5]
    );
  }

  // Mattress & plush cloud duvet
  const matW = w - 0.12;
  const matD = d - headD - 0.08;
  const matY = railH - 0.04;
  const matZ = headD * 0.5;
  addMesh(group, createRoundedSlabGeo(matW, mattressH, matD, 0.07, 0.028), sheetMat, [0, matY, matZ]);
  addMesh(
    group,
    createRoundedSlabGeo(matW + 0.05, mattressH * 0.72, matD * 0.7, 0.08, 0.036),
    duvetMat,
    [0, matY + mattressH * 0.46, matZ + matD * 0.15]
  );

  // Pillows
  const pillowY = matY + mattressH + 0.07;
  const pillowZ = -d * 0.5 + headD + 0.22;
  for (const sx of [-1, 1]) {
    addThrowPillow(group, matW * 0.42, 0.15, 0.28, '#F8F4ED', [sx * matW * 0.24, pillowY, pillowZ], [-0.28, 0, 0]);
  }
  addThrowPillow(group, matW * 0.32, 0.16, 0.14, '#7A3B14', [0, pillowY + 0.03, pillowZ + 0.19], [-0.25, 0.08, 0]);

  return group;
}

function buildBedSingleStorage(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamCab = makeMat('#F3ECE2', 0.42, 0.02);
  const oakTrim = makeOakMat('#D8B88F', 0.54);
  const sheetMat = makeFabricMat('#F8F5EF', 0.92);
  const duvetMat = makeFabricMat(colorHex, 0.93);
  const grooveMat = makeMat('#B5A695', 0.7, 0.02);

  const baseH = 0.34;
  const mattressH = 0.18;
  const headD = 0.075;

  // Storage bed base
  addMesh(group, createRoundedSlabGeo(w, baseH, d - headD * 0.5, 0.025, 0.006), creamCab, [0, 0, headD * 0.25]);
  // 3 Drawer seam lines on both sides
  for (const side of [-1, 1]) {
    for (const zFrac of [-0.16, 0.18]) {
      addMesh(
        group,
        new THREE.BoxGeometry(0.006, baseH - 0.06, 0.005),
        grooveMat,
        [side * (w * 0.5 + 0.001), baseH * 0.5, zFrac * d],
        [0, 0, 0],
        false,
        false
      );
    }
  }

  // Slim oak-framed cream headboard at -Z
  addMesh(group, createRoundedSlabGeo(w, h, headD, 0.035, 0.01), oakTrim, [0, 0, -d * 0.5 + headD * 0.5]);
  addMesh(
    group,
    createRoundedSlabGeo(w - 0.07, h - 0.36, 0.035, 0.025, 0.01),
    makeFabricMat('#F2ECE3', 0.93),
    [0, 0.32, -d * 0.5 + headD]
  );

  // Mattress + folded duvet
  const matW = w - 0.05;
  const matD = d - headD - 0.05;
  const matZ = headD * 0.5;
  addMesh(group, createRoundedSlabGeo(matW, mattressH, matD, 0.05, 0.02), sheetMat, [0, baseH - 0.01, matZ]);
  addMesh(
    group,
    createRoundedSlabGeo(matW + 0.02, mattressH * 0.64, matD * 0.68, 0.055, 0.025),
    duvetMat,
    [0, baseH + mattressH * 0.45, matZ + matD * 0.16]
  );

  // Single sleeping pillow + bolster
  addThrowPillow(group, matW * 0.68, 0.13, 0.28, '#F8F4ED', [0, baseH + mattressH + 0.05, -d * 0.5 + headD + 0.2], [-0.22, 0, 0]);
  addThrowPillow(group, matW * 0.42, 0.13, 0.16, '#C89B6E', [0.06, baseH + mattressH + 0.07, -d * 0.5 + headD + 0.37], [-0.3, -0.15, 0]);

  return group;
}

function buildBedSingleDaybed(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const oakMat = makeOakMat(colorHex, 0.52);
  const mattressMat = makeFabricMat('#EFE9DF', 0.93);
  const throwMat = makeFabricMat('#D9CCBA', 0.95);

  const legH = 0.2;
  const railH = 0.12;
  const mattressH = 0.18;
  const railThick = 0.045;

  // 4 Corner posts rising to daybed surround height
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const postH = sz < 0 ? h : h * 0.88;
      addMesh(
        group,
        new THREE.BoxGeometry(0.045, postH, 0.045),
        oakMat,
        [sx * (w * 0.5 - 0.025), postH * 0.5, sz * (d * 0.5 - 0.025)]
      );
    }
  }
  // Base surround
  addMesh(group, createRoundedSlabGeo(w - 0.02, railH, d - 0.02, 0.02, 0.005), oakMat, [0, legH, 0]);
  // 3-sided backrest & end-rail panels (left side -X, head -Z, foot +Z)
  addMesh(group, new THREE.BoxGeometry(w - 0.04, h - legH - 0.06, railThick), oakMat, [0, legH + (h - legH) * 0.5, -d * 0.5 + 0.025]);
  addMesh(group, new THREE.BoxGeometry(w - 0.04, h * 0.88 - legH - 0.06, railThick), oakMat, [0, legH + (h * 0.88 - legH) * 0.5, d * 0.5 - 0.025]);
  // Slatted long backrest along -X side (doubles as sofa-bed)
  addMesh(group, new THREE.BoxGeometry(railThick, 0.045, d - 0.06), oakMat, [-w * 0.5 + 0.025, h - 0.04, 0]);
  for (let i = 0; i < 8; i++) {
    const z = -d * 0.4 + (i / 7) * (d * 0.8);
    addMesh(group, new THREE.BoxGeometry(0.02, h - legH - 0.08, 0.03), oakMat, [-w * 0.5 + 0.025, legH + (h - legH) * 0.5, z]);
  }

  // Mattress & sofa-bed cushions
  addMesh(group, createRoundedSlabGeo(w - 0.09, mattressH, d - 0.09, 0.045, 0.02), mattressMat, [0.015, legH + railH - 0.01, 0]);
  addMesh(group, createRoundedSlabGeo(w - 0.06, 0.04, 0.42, 0.025, 0.01), throwMat, [0.015, legH + railH + mattressH - 0.01, d * 0.22]);

  // Two backrest cushions along -X rail
  const cushY = legH + railH + mattressH + 0.14;
  addThrowPillow(group, 0.15, 0.3, 0.44, '#F5EFE6', [-w * 0.5 + 0.15, cushY, -d * 0.2], [0, 0, -0.18]);
  addThrowPillow(group, 0.15, 0.3, 0.44, '#E8DFD2', [-w * 0.5 + 0.15, cushY, d * 0.14], [0, 0, -0.18]);
  addThrowPillow(group, 0.12, 0.24, 0.24, '#7A3B14', [-w * 0.5 + 0.22, cushY - 0.02, -d * 0.02], [0, 0.2, -0.22]);

  return group;
}

// ---------------------------------------------------------------------------
// 6. WARDROBES & STORAGE
// ---------------------------------------------------------------------------

function buildWardrobeFlush(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const doorMat = makeMat(colorHex, 0.35, 0.02);
  const grooveMat = makeMat('#B5A898', 0.72, 0.03);
  const oakNicheMat = makeOakMat('#DEC19A', 0.5);
  const ledMat = makeMat('#FFF2D6', 0.2, 0.0, { emissive: '#FFE4B5', emissiveIntensity: 1.2 });

  const plinthH = 0.06;
  const bodyH = h - plinthH;
  const nicheW = Math.min(0.36, w * 0.24);
  const mainW = w - nicheW;

  // Recessed kickplate
  addMesh(group, new THREE.BoxGeometry(w - 0.03, plinthH, d - 0.05), makeMat('#D9D0C5', 0.55), [0, plinthH * 0.5, -0.02]);

  // Main flush handleless cabinet section (left)
  const mainX = -nicheW * 0.5;
  addMesh(group, new THREE.BoxGeometry(mainW, bodyH, d), doorMat, [mainX, plinthH + bodyH * 0.5, 0]);

  // Crisp vertical shadow-gap door reveals (2 or 3 doors)
  const doorCount = mainW > 1.05 ? 3 : 2;
  for (let i = 1; i < doorCount; i++) {
    const gx = mainX - mainW * 0.5 + (i / doorCount) * mainW;
    addMesh(
      group,
      new THREE.BoxGeometry(0.006, bodyH - 0.02, 0.008),
      grooveMat,
      [gx, plinthH + bodyH * 0.5, d * 0.5 + 0.001],
      [0, 0, 0],
      false,
      false
    );
  }
  // Subtle recessed vertical finger-pull bevel channels
  for (let i = 0; i < doorCount; i++) {
    const cx = mainX - mainW * 0.5 + ((i + 0.5) / doorCount) * mainW;
    const edgeOffset = i % 2 === 0 ? (mainW / doorCount) * 0.42 : -(mainW / doorCount) * 0.42;
    addMesh(
      group,
      new THREE.BoxGeometry(0.012, 0.28, 0.008),
      oakNicheMat,
      [cx + edgeOffset, 1.08, d * 0.5 + 0.001],
      [0, 0, 0],
      false,
      false
    );
  }

  // Right-side column with closed upper/lower doors and inset warm oak display niche
  const nicheX = mainW * 0.5;
  const nicheStartY = 0.88;
  const nicheEndY = 1.62;
  // Lower cabinet under niche
  addMesh(group, new THREE.BoxGeometry(nicheW, nicheStartY - plinthH, d), doorMat, [nicheX, plinthH + (nicheStartY - plinthH) * 0.5, 0]);
  // Upper cabinet above niche
  addMesh(group, new THREE.BoxGeometry(nicheW, h - nicheEndY, d), doorMat, [nicheX, nicheEndY + (h - nicheEndY) * 0.5, 0]);
  // Oak-lined open niche back, floor, ceiling, sides
  const nH = nicheEndY - nicheStartY;
  addMesh(group, new THREE.BoxGeometry(nicheW - 0.02, nH, 0.025), oakNicheMat, [nicheX, nicheStartY + nH * 0.5, -d * 0.5 + 0.02]);
  addMesh(group, new THREE.BoxGeometry(nicheW, 0.024, d), oakNicheMat, [nicheX, nicheStartY + 0.012, 0]);
  addMesh(group, new THREE.BoxGeometry(nicheW, 0.024, d), oakNicheMat, [nicheX, nicheEndY - 0.012, 0]);
  addMesh(group, new THREE.BoxGeometry(0.022, nH, d), oakNicheMat, [nicheX + nicheW * 0.5 - 0.011, nicheStartY + nH * 0.5, 0]);
  // Mid shelf inside niche + LED strip
  addMesh(group, new THREE.BoxGeometry(nicheW - 0.03, 0.018, d - 0.04), oakNicheMat, [nicheX, nicheStartY + nH * 0.5, -0.01]);
  addMesh(group, new THREE.BoxGeometry(nicheW - 0.06, 0.008, 0.015), ledMat, [nicheX, nicheEndY - 0.028, d * 0.3], [0, 0, 0], false, false);
  // Minimal storage basket & ceramic vase inside niche
  addMesh(group, new THREE.BoxGeometry(nicheW * 0.65, 0.14, d * 0.55), makeFabricMat('#E4D9C8', 0.92), [nicheX, nicheStartY + 0.09, 0.02]);
  addMesh(group, new THREE.CylinderGeometry(0.035, 0.045, 0.16, 14), makeMat('#EFE9E0', 0.45), [nicheX - 0.03, nicheStartY + nH * 0.5 + 0.09, 0.02]);

  return group;
}

function buildWardrobeReeded(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const frameMat = makeMat(colorHex, 0.38, 0.02);
  const oakInterior = makeOakMat('#DEC19A', 0.52);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#F5F0E8',
    roughness: 0.25,
    metalness: 0.0,
    transparent: true,
    opacity: 0.42,
    transmission: 0.25,
  });
  const ledMat = makeMat('#FFF2D6', 0.2, 0.0, { emissive: '#FFE2AE', emissiveIntensity: 1.1 });

  const plinthH = 0.06;
  const bodyH = h - plinthH;
  const halfW = w * 0.5;

  // Plinth
  addMesh(group, new THREE.BoxGeometry(w - 0.02, plinthH, d - 0.04), makeMat('#D5CCC0', 0.55), [0, plinthH * 0.5, -0.015]);

  // Left solid handleless door section
  addMesh(group, new THREE.BoxGeometry(halfW - 0.004, bodyH, d), frameMat, [-halfW * 0.5, plinthH + bodyH * 0.5, 0]);

  // Right reeded-glass display wardrobe section
  const rx = halfW * 0.5;
  // Carcass back, top, bottom, right wall, stopping behind the door so faces do not coincide
  const shellD = d - 0.022;
  const shellZ = -0.011;
  addMesh(group, new THREE.BoxGeometry(halfW - 0.022, bodyH, 0.022), oakInterior, [rx - 0.011, plinthH + bodyH * 0.5, -d * 0.5 + 0.011]);
  addMesh(group, new THREE.BoxGeometry(halfW - 0.022, 0.025, shellD), frameMat, [rx - 0.011, h - 0.0125, shellZ]);
  addMesh(group, new THREE.BoxGeometry(halfW - 0.022, 0.025, shellD), frameMat, [rx - 0.011, plinthH + 0.0125, shellZ]);
  addMesh(group, new THREE.BoxGeometry(0.022, bodyH, shellD), frameMat, [w * 0.5 - 0.011, plinthH + bodyH * 0.5, shellZ]);
  // Interior shelves & brass hanging rod + warm LED
  addMesh(group, new THREE.BoxGeometry(halfW - 0.03, 0.02, d - 0.05), oakInterior, [rx, 0.65, -0.01]);
  addMesh(group, new THREE.BoxGeometry(halfW - 0.03, 0.02, d - 0.05), oakInterior, [rx, h - 0.42, -0.01]);
  addMesh(
    group,
    new THREE.CylinderGeometry(0.01, 0.01, halfW - 0.05, 10),
    makeMat('#BFA074', 0.3, 0.7),
    [rx, h - 0.5, 0],
    [0, 0, Math.PI / 2]
  );
  addMesh(group, new THREE.BoxGeometry(halfW - 0.08, 0.008, 0.015), ledMat, [rx, h - 0.44, d * 0.25], [0, 0, 0], false, false);

  // Reeded glass front door + slim oak perimeter frame
  const doorZ = d * 0.5 - 0.01;
  addMesh(group, new THREE.BoxGeometry(halfW - 0.04, bodyH - 0.06, 0.008), glassMat, [rx, plinthH + bodyH * 0.5, doorZ], [0, 0, 0], false, true);
  // Vertical reed ribs for tactile reeded glass look
  const reeds = 9;
  for (let i = 0; i < reeds; i++) {
    const fx = rx - (halfW - 0.07) * 0.5 + (i / (reeds - 1)) * (halfW - 0.07);
    addMesh(
      group,
      new THREE.CylinderGeometry(0.006, 0.006, bodyH - 0.08, 6),
      makeMat('#FFFFFF', 0.25, 0.05, { transparent: true, opacity: 0.22 }),
      [fx, plinthH + bodyH * 0.5, doorZ + 0.004],
      [0, 0, 0],
      false,
      false
    );
  }
  // Slim door stiles
  addMesh(group, new THREE.BoxGeometry(0.024, bodyH - 0.01, 0.02), oakInterior, [0.015, plinthH + bodyH * 0.5, doorZ]);
  addMesh(group, new THREE.BoxGeometry(0.024, bodyH - 0.01, 0.02), oakInterior, [w * 0.5 - 0.015, plinthH + bodyH * 0.5, doorZ]);

  return group;
}

// ---------------------------------------------------------------------------
// 7. DESKS, CHAIRS, NIGHTSTANDS & DINING
// ---------------------------------------------------------------------------

function buildDeskOak(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const oakMat = makeOakMat(colorHex, 0.5);
  const drawerMat = makeMat('#F4EFE8', 0.38, 0.02);
  const legMat = makeOakMat(shadeHex(colorHex, -0.07), 0.55);

  const topThick = 0.032;
  const apronH = 0.09;
  const legH = h - topThick;

  // Rounded desktop
  addMesh(group, createRoundedSlabGeo(w, topThick, d, 0.035, 0.006), oakMat, [0, h - topThick, 0]);
  // Under-desk cream drawer box
  addMesh(group, new THREE.BoxGeometry(w - 0.14, apronH, d - 0.08), drawerMat, [0, h - topThick - apronH * 0.5, -0.01]);
  // Recessed oak finger-pull handle
  addMesh(group, new THREE.BoxGeometry(0.14, 0.014, 0.012), legMat, [0, h - topThick - apronH * 0.5, d * 0.5 - 0.042]);

  // 4 Tapered splayed oak legs
  const legGeo = new THREE.CylinderGeometry(0.02, 0.014, legH, 10);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(
        group,
        legGeo,
        legMat,
        [sx * (w * 0.5 - 0.06), legH * 0.5, sz * (d * 0.5 - 0.06)],
        [sz * 0.05, 0, -sx * 0.05]
      );
    }
  }

  // Minimalist closed laptop + warm cream cup prop on desk
  addMesh(group, createRoundedSlabGeo(0.31, 0.014, 0.21, 0.012, 0.002), makeMat('#DAD4CC', 0.25, 0.6), [-0.08, h + 0.001, 0.02]);
  addMesh(group, new THREE.CylinderGeometry(0.032, 0.028, 0.075, 14), makeMat('#EFE8DC', 0.45), [w * 0.34, h + 0.038, -0.06]);

  return group;
}

function buildChairBoucle(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const boucleMat = makeFabricMat(colorHex, 0.95);
  const oakMat = makeOakMat('#D4B288', 0.52);

  const seatY = h * 0.56;
  const seatR = Math.min(w, d) * 0.45;

  // 4 Gracefully splayed pale oak legs + cross stretcher
  const legGeo = new THREE.CylinderGeometry(0.017, 0.012, seatY, 10);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(
        group,
        legGeo,
        oakMat,
        [sx * seatR * 0.66, seatY * 0.5, sz * seatR * 0.66],
        [sz * 0.1, 0, -sx * 0.1]
      );
    }
  }
  addMesh(group, new THREE.BoxGeometry(seatR * 1.1, 0.022, 0.022), oakMat, [0, seatY - 0.04, 0]);
  addMesh(group, new THREE.BoxGeometry(0.022, 0.022, seatR * 1.1), oakMat, [0, seatY - 0.04, 0]);

  // Plump round bouclé seat cushion
  addMesh(group, new THREE.CylinderGeometry(seatR, seatR * 0.96, 0.085, 24), boucleMat, [0, seatY + 0.02, 0.01]);

  // Curved embracing half-moon bouclé backrest along -Z
  const backH = h - seatY - 0.08;
  const segs = 7;
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const angle = Math.PI + t * Math.PI;
    const bx = Math.cos(angle) * (seatR * 0.92);
    const bz = Math.sin(angle) * (seatR * 0.88) + 0.02;
    const arch = 0.72 + 0.28 * Math.sin(t * Math.PI);
    addMesh(
      group,
      new THREE.CapsuleGeometry(0.048, Math.max(0.04, backH * arch - 0.08), 8, 12),
      boucleMat,
      [bx, seatY + 0.06 + (backH * arch) * 0.45, bz]
    );
  }

  return group;
}

function buildNightstandRounded(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const bodyMat = makeMat(colorHex, 0.38, 0.02);
  const oakMat = makeOakMat('#DEC19A', 0.5);
  const legH = 0.11;
  const cabH = h - legH;

  // 4 Tapered oak legs
  const legGeo = new THREE.CylinderGeometry(0.016, 0.011, legH, 10);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(group, legGeo, oakMat, [sx * (w * 0.38), legH * 0.5, sz * (d * 0.36)]);
    }
  }

  // Rounded body + oak top tray
  addMesh(group, createRoundedSlabGeo(w, cabH - 0.02, d, 0.05, 0.008), bodyMat, [0, legH, 0]);
  addMesh(group, createRoundedSlabGeo(w + 0.006, 0.022, d + 0.006, 0.052, 0.005), oakMat, [0, h - 0.02, 0]);

  // Drawer face reveal & oak knob on front (+Z)
  addMesh(group, new THREE.BoxGeometry(w - 0.08, 0.005, 0.006), makeMat('#BEB1A1', 0.7), [0, legH + cabH * 0.48, d * 0.5 + 0.001], [0, 0, 0], false, false);
  addMesh(group, new THREE.SphereGeometry(0.012, 10, 8), oakMat, [0, legH + cabH * 0.72, d * 0.5 + 0.01]);

  // Warm mushroom dome bedside lamp on top
  const lampX = w * 0.14;
  const lampZ = -d * 0.08;
  addMesh(group, new THREE.CylinderGeometry(0.032, 0.042, 0.11, 14), makeMat('#EFE8DC', 0.4), [lampX, h + 0.055, lampZ]);
  addMesh(
    group,
    new THREE.SphereGeometry(0.075, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.58),
    makeMat('#FFF5E6', 0.35, 0.02, { emissive: '#FFE2B3', emissiveIntensity: 0.75 }),
    [lampX, h + 0.105, lampZ]
  );

  return group;
}

function buildDiningFoldable(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const topMat = makeOakMat(colorHex, 0.48);
  const legMat = makeOakMat(shadeHex(colorHex, -0.08), 0.54);
  const seatMat = makeFabricMat('#EFE9E0', 0.92);

  const topThick = 0.03;
  const legH = h - topThick;

  // Rounded dining table top with subtle drop-leaf seam
  addMesh(group, createRoundedSlabGeo(w, topThick, d, 0.055, 0.007), topMat, [0, h - topThick, 0]);
  addMesh(group, new THREE.BoxGeometry(0.004, 0.003, d * 0.88), makeMat('#9B8265', 0.7), [-w * 0.25, h + 0.001, 0], [0, 0, 0], false, false);
  addMesh(group, new THREE.BoxGeometry(0.004, 0.003, d * 0.88), makeMat('#9B8265', 0.7), [w * 0.25, h + 0.001, 0], [0, 0, 0], false, false);

  // Sturdy oak frame apron + 4 legs
  addMesh(group, new THREE.BoxGeometry(w * 0.76, 0.055, d * 0.72), legMat, [0, h - topThick - 0.028, 0]);
  const legGeo = new THREE.CylinderGeometry(0.022, 0.016, legH, 10);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(group, legGeo, legMat, [sx * w * 0.36, legH * 0.5, sz * d * 0.34]);
    }
  }

  // 2 Compact Nordic dining chairs neatly tucked under front/back edges within footprint
  const chairSeatY = 0.44;
  for (const sz of [-1, 1]) {
    const cz = sz * (d * 0.31);
    addMesh(group, new THREE.CylinderGeometry(0.16, 0.15, 0.04, 18), seatMat, [0, chairSeatY, cz]);
    for (const lx of [-0.11, 0.11]) {
      for (const lz of [-0.11, 0.11]) {
        addMesh(group, new THREE.CylinderGeometry(0.012, 0.01, chairSeatY, 8), legMat, [lx, chairSeatY * 0.5, cz + lz]);
      }
    }
    // Curved oak backrest rail
    addMesh(
      group,
      createRoundedSlabGeo(0.32, 0.16, 0.028, 0.02, 0.005),
      legMat,
      [0, chairSeatY + 0.18, cz + sz * 0.14]
    );
  }

  // Minimal tabletop ceramic fruit bowl
  addMesh(group, new THREE.CylinderGeometry(0.095, 0.06, 0.042, 18), makeMat('#EFE8DC', 0.4), [0, h + 0.021, 0]);

  return group;
}

// ---------------------------------------------------------------------------
// 8. LIGHTING & DECOR
// ---------------------------------------------------------------------------

function buildLampFloorPleated(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, height: h } = item.dimensions;
  const baseR = Math.min(0.16, w * 0.42);

  const brassMat = makeMat('#C8AE86', 0.28, 0.72);
  const baseMat = makeMat('#EFE8DC', 0.45, 0.05);
  const shadeMat = makeMat(colorHex, 0.78, 0.0, {
    emissive: '#FFE2AE',
    emissiveIntensity: 0.75,
  });

  // Weighted cream travertine-style circular base
  addMesh(group, new THREE.CylinderGeometry(baseR, baseR * 1.04, 0.032, 24), baseMat, [0, 0.016, 0]);

  // Slender brushed champagne-gold vertical stem with gentle top arc
  const stemH = h - 0.34;
  addMesh(group, new THREE.CylinderGeometry(0.01, 0.012, stemH, 12), brassMat, [-0.04, 0.032 + stemH * 0.5, 0]);
  // Graceful curved neck arm
  const curve = new THREE.QuadraticBezierCurve3(
    new THREE.Vector3(-0.04, 0.032 + stemH, 0),
    new THREE.Vector3(-0.04, h - 0.04, 0),
    new THREE.Vector3(0.08, h - 0.12, 0)
  );
  addMesh(group, new THREE.TubeGeometry(curve, 16, 0.009, 10, false), brassMat);

  // Pleated cream conical fabric lampshade (16 flutes)
  const shadeY = h - 0.25;
  const shadeH = 0.24;
  addMesh(
    group,
    new THREE.CylinderGeometry(0.085, 0.175, shadeH, 18, 1, false),
    shadeMat,
    [0.08, shadeY, 0]
  );
  // Warm glowing bulb core underneath
  addMesh(
    group,
    new THREE.SphereGeometry(0.042, 12, 10),
    makeMat('#FFF8E7', 0.1, 0.0, { emissive: '#FFDFA3', emissiveIntensity: 1.6 }),
    [0.08, shadeY - 0.04, 0],
    [0, 0, 0],
    false,
    false
  );

  return group;
}

function buildPlantOlive(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, height: h } = item.dimensions;

  const potR = Math.min(0.16, w * 0.42);
  const potH = Math.min(0.36, h * 0.28);

  const potMat = makeMat('#EFE9DF', 0.58, 0.02);
  const soilMat = makeMat('#5A4A3C', 0.95, 0.0);
  const trunkMat = makeMat('#7B6550', 0.85, 0.0);
  const leafMain = makeMat(colorHex, 0.8, 0.0);
  const leafLight = makeMat(shadeHex(colorHex, 0.18), 0.82, 0.0);
  const leafDeep = makeMat(shadeHex(colorHex, -0.15), 0.82, 0.0);

  // Sculptural matte cream ceramic planter pot (LatheGeometry)
  const potPts: THREE.Vector2[] = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(potR * 0.72, 0),
    new THREE.Vector2(potR, potH * 0.55),
    new THREE.Vector2(potR * 0.92, potH),
    new THREE.Vector2(potR * 0.84, potH),
    new THREE.Vector2(potR * 0.84, potH * 0.85),
    new THREE.Vector2(0.001, potH * 0.85),
  ];
  addMesh(group, new THREE.LatheGeometry(potPts, 22), potMat);
  addMesh(group, new THREE.CylinderGeometry(potR * 0.84, potR * 0.84, 0.02, 18), soilMat, [0, potH * 0.86, 0]);

  // Slender branching olive trunk
  const trunkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, potH * 0.85, 0),
    new THREE.Vector3(0.02, potH + (h - potH) * 0.28, 0.015),
    new THREE.Vector3(-0.015, potH + (h - potH) * 0.58, -0.01),
    new THREE.Vector3(0.01, h * 0.88, 0.01),
  ]);
  addMesh(group, new THREE.TubeGeometry(trunkCurve, 14, 0.015, 8, false), trunkMat);

  // Secondary branches + soft foliage clusters
  const branches: Array<{ pos: [number, number, number]; r: number; mat: THREE.Material }> = [
    { pos: [0.0, h * 0.88, 0.0], r: 0.145, mat: leafMain },
    { pos: [0.11, h * 0.78, 0.06], r: 0.12, mat: leafLight },
    { pos: [-0.12, h * 0.74, -0.05], r: 0.125, mat: leafDeep },
    { pos: [0.07, h * 0.66, -0.1], r: 0.11, mat: leafMain },
    { pos: [-0.08, h * 0.62, 0.09], r: 0.115, mat: leafLight },
    { pos: [0.02, h * 0.94, -0.05], r: 0.095, mat: leafLight },
    { pos: [-0.05, h * 0.83, 0.08], r: 0.105, mat: leafMain },
  ];

  const stemMid = new THREE.Vector3(0, potH + (h - potH) * 0.45, 0);
  for (const b of branches) {
    const bCurve = new THREE.LineCurve3(stemMid, new THREE.Vector3(b.pos[0], b.pos[1], b.pos[2]));
    addMesh(group, new THREE.TubeGeometry(bCurve, 4, 0.006, 6, false), trunkMat);
    const foliageGeo = new THREE.IcosahedronGeometry(b.r, 1);
    foliageGeo.scale(1.15, 0.78, 1.05);
    addMesh(group, foliageGeo, b.mat, b.pos, [b.pos[0] * 4, b.pos[2] * 5, 0]);
  }

  return group;
}

function buildEspressoBar(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.28, 0.12);
  const chromeMat = makeMat('#CFC9C0', 0.2, 0.85);
  const darkMat = makeMat('#2A2420', 0.45, 0.2);

  // Cream minimalist espresso machine body matching image.png coffee niche
  addMesh(group, createRoundedSlabGeo(w, h * 0.12, d, 0.02, 0.004), darkMat, [0, 0, 0]);
  addMesh(group, createRoundedSlabGeo(w * 0.94, h * 0.86, d * 0.62, 0.025, 0.006), creamMat, [0, h * 0.12, -d * 0.18]);
  addMesh(group, createRoundedSlabGeo(w * 0.92, h * 0.26, d * 0.36, 0.02, 0.005), creamMat, [0, h * 0.72, d * 0.24]);
  // Grouphead & portafilter
  addMesh(group, new THREE.CylinderGeometry(0.036, 0.032, 0.04, 14), chromeMat, [0, h * 0.65, d * 0.22]);
  addMesh(group, new THREE.CylinderGeometry(0.01, 0.012, 0.11, 8), darkMat, [0.05, h * 0.63, d * 0.36], [Math.PI / 2, 0, -0.4]);
  // Ceramic espresso cup on drip tray
  addMesh(group, new THREE.CylinderGeometry(0.026, 0.022, 0.05, 14), makeMat('#F5EFE6', 0.4), [0, h * 0.12 + 0.025, d * 0.22]);

  return group;
}

// ---------------------------------------------------------------------------
// Export Complete Procedural Builder Registry Map
// ---------------------------------------------------------------------------

export const BUILTIN_PROCEDURAL_BUILDERS: Record<string, ProceduralBuilderFn> = {
  // Sofas
  sofa_modular: buildSofaModular,
  sofa_curved: buildSofaCurved,
  sofa_oak_frame: buildSofaOakFrame,
  sofa_l_chaise: buildSofaLChaise,

  // Coffee Tables
  table_pedestal: buildTablePedestal,
  table_oval_lift: buildTableOvalLift,
  table_nesting: buildTableNesting,

  // TV Consoles
  tv_floating_rounded: buildTvFloatingRounded,
  tv_slatted_low: buildTvSlattedLow,

  // Rugs
  rug_rect: buildRugRect,
  rug_round: buildRugRound,

  // Beds
  bed_platform_master: buildBedPlatformMaster,
  bed_cloud_master: buildBedCloudMaster,
  bed_single_storage: buildBedSingleStorage,
  bed_single_daybed: buildBedSingleDaybed,

  // Wardrobes
  wardrobe_flush: buildWardrobeFlush,
  wardrobe_reeded: buildWardrobeReeded,

  // Desk, Chair & Nightstand
  desk_oak: buildDeskOak,
  chair_boucle: buildChairBoucle,
  nightstand_rounded: buildNightstandRounded,

  // Dining
  dining_foldable: buildDiningFoldable,

  // Lighting & Decor
  lamp_floor_pleated: buildLampFloorPleated,
  plant_olive: buildPlantOlive,
  espresso_bar: buildEspressoBar,
};
