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

export function makeWarmLedMat(intensity = 1.35): THREE.MeshStandardMaterial {
  return makeMat('#FFF3DB', 0.2, 0.0, {
    emissive: '#FFDFAC',
    emissiveIntensity: intensity,
  });
}

export function makeReededGlassMat(): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color: '#F5F0E8',
    roughness: 0.24,
    metalness: 0.0,
    transparent: true,
    opacity: 0.4,
    transmission: 0.25,
  });
}

// ---------------------------------------------------------------------------
// 1. L-SHAPE SOFAS (plugin-l-sofas)
// ---------------------------------------------------------------------------

function buildSofaLShape(
  item: FurnitureCatalogItem,
  colorHex: string,
  chaiseSide: 1 | -1, // +1 = local +X (left when facing sofa rotated PI), -1 = local -X
  exposedOakFrame = false
): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const fabricColor = exposedOakFrame ? '#EAE2D8' : colorHex;
  const fabricMain = makeFabricMat(fabricColor, 0.93);
  const fabricCushion = makeFabricMat(shadeHex(fabricColor, 0.05), 0.95);
  const oakMat = makeOakMat(exposedOakFrame ? colorHex : '#CCA97F', 0.54);

  const plinthH = exposedOakFrame ? 0.14 : 0.055;
  const baseH = exposedOakFrame ? 0.1 : 0.18;
  const seatCushionH = 0.18;
  const armW = Math.min(0.17, w * 0.085);
  const backD = Math.min(0.18, d * 0.15);

  const mainD = Math.min(0.84, d * 0.6);
  const mainCenterZ = -d * 0.5 + mainD * 0.5;
  const chaiseW = Math.min(0.68, w * 0.33);
  const chaiseCenterX = chaiseSide * (w * 0.5 - chaiseW * 0.5);
  const mainBodyW = w - chaiseW;
  const mainBodyCenterX = -chaiseSide * (chaiseW * 0.5);

  // Plinth or exposed Nordic oak legs + frame
  if (exposedOakFrame) {
    const legGeo = new THREE.CylinderGeometry(0.022, 0.016, plinthH, 10);
    for (const lx of [-w * 0.45, 0, w * 0.45]) {
      addMesh(group, legGeo, oakMat, [lx, plinthH * 0.5, -d * 0.5 + 0.08]);
    }
    addMesh(group, legGeo, oakMat, [-chaiseSide * (w * 0.45), plinthH * 0.5, mainCenterZ + mainD * 0.42]);
    addMesh(group, legGeo, oakMat, [chaiseCenterX - chaiseSide * (chaiseW * 0.36), plinthH * 0.5, d * 0.5 - 0.08]);
    addMesh(group, legGeo, oakMat, [chaiseCenterX + chaiseSide * (chaiseW * 0.36), plinthH * 0.5, d * 0.5 - 0.08]);
    // Exposed oak deck rails
    addMesh(group, createRoundedSlabGeo(w, baseH, mainD, 0.035, 0.008), oakMat, [0, plinthH, mainCenterZ]);
    addMesh(group, createRoundedSlabGeo(chaiseW, baseH, d, 0.035, 0.008), oakMat, [chaiseCenterX, plinthH, 0]);
  } else {
    // Recessed oak plinths under main + chaise
    addMesh(group, new THREE.BoxGeometry(w - 0.12, plinthH, mainD - 0.12), oakMat, [0, plinthH * 0.5, mainCenterZ]);
    addMesh(group, new THREE.BoxGeometry(chaiseW - 0.1, plinthH, d - 0.12), oakMat, [chaiseCenterX, plinthH * 0.5, 0]);
    // Lower upholstered chassis
    addMesh(group, createRoundedSlabGeo(w, baseH, mainD, 0.045, 0.012), fabricMain, [0, plinthH, mainCenterZ]);
    addMesh(group, createRoundedSlabGeo(chaiseW, baseH, d, 0.045, 0.012), fabricMain, [chaiseCenterX, plinthH, 0]);
  }

  // Full-width low modern backrest along -Z
  const backFrameH = Math.max(0.32, h - plinthH - baseH - 0.04);
  addMesh(
    group,
    createRoundedSlabGeo(w, backFrameH, backD, 0.045, 0.014),
    exposedOakFrame ? oakMat : fabricMain,
    [0, plinthH + baseH - 0.02, -d * 0.5 + backD * 0.5]
  );

  // Outer armrests on left & right ends
  const armH = Math.max(0.28, h * 0.62 - plinthH);
  addMesh(
    group,
    createRoundedSlabGeo(armW, armH, mainD - 0.02, 0.04, 0.012),
    exposedOakFrame ? oakMat : fabricMain,
    [-chaiseSide * (w * 0.5 - armW * 0.5), plinthH + 0.04, mainCenterZ]
  );
  addMesh(
    group,
    createRoundedSlabGeo(armW, armH, d * 0.72, 0.04, 0.012),
    exposedOakFrame ? oakMat : fabricMain,
    [chaiseSide * (w * 0.5 - armW * 0.5), plinthH + 0.04, -d * 0.5 + d * 0.36]
  );

  // Main sofa plush seat cushions (2 seats along mainBodyW)
  const seatY = plinthH + baseH - 0.01;
  const mainInnerW = mainBodyW - armW - 0.02;
  const seatCushW = mainInnerW * 0.5 - 0.01;
  const mainSeatD = mainD - backD + 0.02;
  const mainSeatZ = -d * 0.5 + backD + mainSeatD * 0.5 - 0.01;
  const mainStartX = mainBodyCenterX - chaiseSide * (armW * 0.5);

  for (const idx of [-0.5, 0.5]) {
    const cx = mainStartX + idx * (seatCushW + 0.016);
    addMesh(
      group,
      createRoundedSlabGeo(seatCushW, seatCushionH, mainSeatD, 0.055, 0.025),
      fabricCushion,
      [cx, seatY, mainSeatZ]
    );
  }

  // Extended L-Chaise plush lounge cushion (full depth)
  const chaiseInnerW = chaiseW - armW - 0.02;
  const chaiseSeatX = chaiseCenterX - chaiseSide * (armW * 0.5);
  const chaiseSeatD = d - backD + 0.02;
  const chaiseSeatZ = -d * 0.5 + backD + chaiseSeatD * 0.5 - 0.01;
  addMesh(
    group,
    createRoundedSlabGeo(chaiseInnerW, seatCushionH, chaiseSeatD, 0.055, 0.026),
    fabricCushion,
    [chaiseSeatX, seatY, chaiseSeatZ]
  );

  // 3 Plump angled back cushions spanning entire sofa
  const totalInnerW = w - armW * 2 - 0.02;
  const bcW = totalInnerW / 3 - 0.014;
  const backCushionH = Math.max(0.28, h - (plinthH + baseH + seatCushionH) + 0.04);
  for (let i = 0; i < 3; i++) {
    const bx = -totalInnerW * 0.5 + (i + 0.5) * (totalInnerW / 3);
    addMesh(
      group,
      createRoundedSlabGeo(bcW, backCushionH, 0.155, 0.05, 0.028),
      fabricCushion,
      [bx, seatY + seatCushionH - 0.03, -d * 0.5 + backD + 0.06],
      [-0.14, 0, 0]
    );
  }

  // Signature throw pillows: Cognac hero (#6B3410) + oatmeal & linen pillows
  const topY = seatY + seatCushionH;
  addThrowPillow(
    group,
    0.35,
    0.33,
    0.13,
    '#6B3410',
    [chaiseSeatX - chaiseSide * 0.05, topY + 0.14, -d * 0.5 + backD + 0.17],
    [-0.22, chaiseSide * 0.25, -0.06]
  );
  addThrowPillow(
    group,
    0.31,
    0.29,
    0.11,
    '#DFD5C7',
    [chaiseSeatX + chaiseSide * 0.12, topY + 0.12, -d * 0.5 + backD + 0.24],
    [-0.18, chaiseSide * 0.48, 0.1]
  );
  addThrowPillow(
    group,
    0.32,
    0.3,
    0.11,
    '#EDE6DC',
    [-chaiseSide * (w * 0.3), topY + 0.13, -d * 0.5 + backD + 0.18],
    [-0.2, -chaiseSide * 0.34, -0.07]
  );

  return group;
}

function buildSofaLLeft(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  return buildSofaLShape(item, colorHex, 1, false);
}

function buildSofaLRight(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  return buildSofaLShape(item, colorHex, -1, false);
}

function buildSofaOakLCorner(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  return buildSofaLShape(item, colorHex, 1, true);
}

// ---------------------------------------------------------------------------
// 2. EXPANDED 8-STYLE WARDROBE & OVERHEAD HANGING WARDROBE COLLECTION
// ---------------------------------------------------------------------------

function buildWardrobeGlass(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const frameMat = makeMat(colorHex, 0.36, 0.04);
  const champagneMat = makeMat('#C8B294', 0.3, 0.62);
  const oakMat = makeOakMat('#DEC19A', 0.5);
  const glassMat = makeReededGlassMat();
  const ledMat = makeWarmLedMat(1.4);

  const plinthH = 0.06;
  const bodyH = h - plinthH;
  const topZoneH = 0.56;
  const lowerH = bodyH - topZoneH - 0.01;

  // Plinth + carcass shell, stopping behind the door frames so their faces do not coincide
  const shellD = d - 0.022;
  const shellZ = -0.011;
  addMesh(group, new THREE.BoxGeometry(w - 0.02, plinthH, d - 0.04), makeMat('#D5CCC0', 0.55), [0, plinthH * 0.5, -0.015]);
  addMesh(group, new THREE.BoxGeometry(w - 0.048, bodyH, 0.022), oakMat, [0, plinthH + bodyH * 0.5, -d * 0.5 + 0.011]);
  addMesh(group, new THREE.BoxGeometry(0.024, bodyH, shellD), frameMat, [-w * 0.5 + 0.012, plinthH + bodyH * 0.5, shellZ]);
  addMesh(group, new THREE.BoxGeometry(0.024, bodyH, shellD), frameMat, [w * 0.5 - 0.012, plinthH + bodyH * 0.5, shellZ]);
  addMesh(group, new THREE.BoxGeometry(w - 0.048, 0.024, shellD), frameMat, [0, h - 0.012, shellZ]);
  addMesh(group, new THREE.BoxGeometry(w - 0.048, 0.024, shellD), frameMat, [0, plinthH + 0.012, shellZ]);

  // Interior shelves, hanging rod, stylized hanging neutral garments, warm LEDs
  const shelfYs = [0.46, 0.86, plinthH + lowerH];
  for (const sy of shelfYs) {
    addMesh(group, new THREE.BoxGeometry(w - 0.05, 0.02, d - 0.06), oakMat, [0, sy, -0.01]);
  }
  addMesh(group, new THREE.CylinderGeometry(0.011, 0.011, w - 0.06, 10), champagneMat, [0, plinthH + lowerH - 0.09, 0], [0, 0, Math.PI / 2]);
  // Hanging garments silhouettes
  const coatColors = ['#EFE9DF', '#DDD0BE', '#C9B7A0', '#E8DFD3'];
  for (let i = 0; i < 4; i++) {
    const gx = -w * 0.3 + i * (w * 0.2);
    addMesh(group, new THREE.BoxGeometry(0.065, 0.72, d * 0.62), makeFabricMat(coatColors[i], 0.92), [gx, plinthH + lowerH - 0.49, 0]);
  }
  // Vertical 3000K interior LED strips
  addMesh(group, new THREE.BoxGeometry(0.01, lowerH - 0.08, 0.014), ledMat, [-w * 0.5 + 0.032, plinthH + lowerH * 0.5, d * 0.32], [0, 0, 0], false, false);
  addMesh(group, new THREE.BoxGeometry(0.01, lowerH - 0.08, 0.014), ledMat, [w * 0.5 - 0.032, plinthH + lowerH * 0.5, d * 0.32], [0, 0, 0], false, false);

  // Twin champagne-framed reeded glass doors
  const doorZ = d * 0.5 - 0.01;
  const halfW = w * 0.5 - 0.004;
  for (const side of [-1, 1]) {
    const dx = side * (w * 0.25);
    addMesh(group, new THREE.BoxGeometry(halfW - 0.04, bodyH - 0.05, 0.008), glassMat, [dx, plinthH + bodyH * 0.5, doorZ], [0, 0, 0], false, true);
    // Champagne perimeter aluminum frame
    addMesh(group, new THREE.BoxGeometry(0.022, bodyH - 0.01, 0.02), champagneMat, [dx - halfW * 0.5 + 0.011, plinthH + bodyH * 0.5, doorZ]);
    addMesh(group, new THREE.BoxGeometry(0.022, bodyH - 0.01, 0.02), champagneMat, [dx + halfW * 0.5 - 0.011, plinthH + bodyH * 0.5, doorZ]);
    addMesh(group, new THREE.BoxGeometry(halfW, 0.022, 0.02), champagneMat, [dx, h - 0.011, doorZ]);
    addMesh(group, new THREE.BoxGeometry(halfW, 0.022, 0.02), champagneMat, [dx, plinthH + 0.011, doorZ]);
    // Reed ribs
    const reeds = 7;
    for (let r = 0; r < reeds; r++) {
      const rx = dx - (halfW - 0.07) * 0.5 + (r / (reeds - 1)) * (halfW - 0.07);
      addMesh(
        group,
        new THREE.CylinderGeometry(0.005, 0.005, bodyH - 0.07, 6),
        makeMat('#FFFFFF', 0.22, 0.05, { transparent: true, opacity: 0.22 }),
        [rx, plinthH + bodyH * 0.5, doorZ + 0.004],
        [0, 0, 0],
        false,
        false
      );
    }
    // Long slim vertical handle near center gap
    addMesh(group, new THREE.BoxGeometry(0.01, 0.36, 0.018), champagneMat, [dx - side * (halfW * 0.5 - 0.032), 1.12, doorZ + 0.014]);
  }

  return group;
}

function buildWardrobeTopHanging(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const doorMat = makeMat(colorHex, 0.36, 0.02);
  const grooveMat = makeMat('#B5A898', 0.72, 0.02);
  const oakAccent = makeOakMat('#DEC19A', 0.5);

  const plinthH = 0.06;
  const topCabH = Math.min(0.6, h * 0.24);
  const splitY = h - topCabH;
  const lowerH = splitY - plinthH - 0.01;

  // Plinth
  addMesh(group, new THREE.BoxGeometry(w - 0.03, plinthH, d - 0.05), makeMat('#D9D0C5', 0.55), [0, plinthH * 0.5, -0.02]);
  // Lower 2-door cabinet carcass
  addMesh(group, new THREE.BoxGeometry(w, lowerH, d), doorMat, [0, plinthH + lowerH * 0.5, 0]);
  // Crisp horizontal shadow reveal separating lower wardrobe & overhead hanging top doors
  addMesh(group, new THREE.BoxGeometry(w - 0.01, 0.014, d - 0.02), grooveMat, [0, splitY - 0.003, -0.008]);
  // Upper 2-door overhead hanging cabinet
  addMesh(group, new THREE.BoxGeometry(w, topCabH, d), doorMat, [0, splitY + topCabH * 0.5, 0]);

  // Vertical center door reveal across lower & upper zones + recessed oak handles
  const doors = w > 1.35 ? 3 : 2;
  for (let i = 1; i < doors; i++) {
    const gx = -w * 0.5 + (i / doors) * w;
    addMesh(group, new THREE.BoxGeometry(0.006, h - plinthH - 0.01, 0.008), grooveMat, [gx, plinthH + (h - plinthH) * 0.5, d * 0.5 + 0.001], [0, 0, 0], false, false);
  }
  // Oak recessed pulls on lower doors
  addMesh(group, new THREE.BoxGeometry(0.014, 0.32, 0.01), oakAccent, [-0.026, 1.08, d * 0.5 + 0.002], [0, 0, 0], false, false);
  addMesh(group, new THREE.BoxGeometry(0.014, 0.32, 0.01), oakAccent, [0.026, 1.08, d * 0.5 + 0.002], [0, 0, 0], false, false);
  // Subtle lower edge chamfer line on overhead hanging doors
  addMesh(group, new THREE.BoxGeometry(w - 0.04, 0.01, 0.01), oakAccent, [0, splitY + 0.012, d * 0.5 + 0.001], [0, 0, 0], false, false);

  return group;
}

function buildWardrobeCShape(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.35, 0.02);
  const oakMat = makeOakMat('#DEC19A', 0.5);
  const grooveMat = makeMat('#B5A898', 0.7);
  const ledMat = makeWarmLedMat(1.5);

  const plinthH = 0.06;
  const topCabH = 0.58;
  const topMinY = h - topCabH;
  const drawerMaxY = 0.78;
  const sideColW = Math.min(0.46, w * 0.32);
  const cBayW = w - sideColW;
  const sideX = -w * 0.5 + sideColW * 0.5;
  const bayX = sideColW * 0.5;

  // Plinth
  addMesh(group, new THREE.BoxGeometry(w - 0.03, plinthH, d - 0.05), makeMat('#D9D0C5', 0.55), [0, plinthH * 0.5, -0.02]);

  // Full-width Overhead Hanging Top Cabinets (Y = topMinY .. h)
  addMesh(group, new THREE.BoxGeometry(w, topCabH, d), creamMat, [0, topMinY + topCabH * 0.5, 0]);
  for (let i = 1; i < 3; i++) {
    const gx = -w * 0.5 + (i / 3) * w;
    addMesh(group, new THREE.BoxGeometry(0.006, topCabH - 0.01, 0.008), grooveMat, [gx, topMinY + topCabH * 0.5, d * 0.5 + 0.001], [0, 0, 0], false, false);
  }

  // Left Full-Height Vertical Wardrobe Column (Y = plinthH .. topMinY)
  const sideH = topMinY - plinthH - 0.008;
  addMesh(group, new THREE.BoxGeometry(sideColW, sideH, d), creamMat, [sideX, plinthH + sideH * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(0.014, 0.3, 0.009), oakMat, [sideX + sideColW * 0.42, 1.1, d * 0.5 + 0.001], [0, 0, 0], false, false);

  // Lower 3-Drawer Chest beneath C-Niche (Y = plinthH .. drawerMaxY)
  const lowerH = drawerMaxY - plinthH;
  addMesh(group, new THREE.BoxGeometry(cBayW - 0.006, lowerH, d), creamMat, [bayX, plinthH + lowerH * 0.5, 0]);
  for (let i = 1; i < 3; i++) {
    const gy = plinthH + (i / 3) * lowerH;
    addMesh(group, new THREE.BoxGeometry(cBayW - 0.03, 0.006, 0.008), grooveMat, [bayX, gy, d * 0.5 + 0.001], [0, 0, 0], false, false);
  }

  // C-Shape Backlit Pale-Oak Open Display Center (Y = drawerMaxY .. topMinY)
  const nicheH = topMinY - drawerMaxY;
  // Oak backing, bottom deck, ceiling liner, right cheek wall
  addMesh(group, new THREE.BoxGeometry(cBayW - 0.01, nicheH, 0.024), oakMat, [bayX, drawerMaxY + nicheH * 0.5, -d * 0.5 + 0.014]);
  addMesh(group, new THREE.BoxGeometry(cBayW, 0.026, d), oakMat, [bayX, drawerMaxY + 0.013, 0]);
  addMesh(group, new THREE.BoxGeometry(cBayW, 0.022, d), oakMat, [bayX, topMinY - 0.011, 0]);
  addMesh(group, new THREE.BoxGeometry(0.026, nicheH, d), oakMat, [w * 0.5 - 0.013, drawerMaxY + nicheH * 0.5, 0]);
  // Floating mid oak display shelf
  const midShelfY = drawerMaxY + nicheH * 0.52;
  addMesh(group, new THREE.BoxGeometry(cBayW - 0.04, 0.022, d - 0.05), oakMat, [bayX - 0.005, midShelfY, -0.01]);

  // 3000K Warm LED strips under top cabinet AND under mid shelf
  addMesh(group, new THREE.BoxGeometry(cBayW - 0.08, 0.01, 0.016), ledMat, [bayX, topMinY - 0.028, d * 0.28], [0, 0, 0], false, false);
  addMesh(group, new THREE.BoxGeometry(cBayW - 0.08, 0.009, 0.014), ledMat, [bayX, midShelfY - 0.016, d * 0.25], [0, 0, 0], false, false);

  // Tasteful display props inside C-niche (ceramic vase, jewelry tray, designer bag silhouette, folded books)
  addMesh(group, new THREE.CylinderGeometry(0.04, 0.055, 0.19, 16), makeMat('#EFE9DF', 0.45), [bayX - cBayW * 0.24, drawerMaxY + 0.12, 0.02]);
  addMesh(group, new THREE.BoxGeometry(0.22, 0.16, 0.11), makeFabricMat('#A4683F', 0.78), [bayX + cBayW * 0.18, drawerMaxY + 0.11, 0.02]);
  addMesh(group, new THREE.BoxGeometry(0.24, 0.13, 0.22), makeFabricMat('#E4D9C8', 0.9), [bayX - cBayW * 0.16, midShelfY + 0.08, 0.01]);
  addMesh(group, new THREE.SphereGeometry(0.06, 16, 12), makeMat('#D5C8B8', 0.5), [bayX + cBayW * 0.22, midShelfY + 0.07, 0.04]);

  return group;
}

function buildWardrobeBridge(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.35, 0.02);
  const oakMat = makeOakMat('#DEC19A', 0.5);
  const grooveMat = makeMat('#B5A898', 0.7);
  const ledMat = makeWarmLedMat(1.45);

  const plinthH = 0.06;
  const bridgeMinY = 1.88;
  const bridgeH = h - bridgeMinY;
  const towerW = Math.min(0.46, w * 0.22);
  const alcoveW = w - towerW * 2;

  // Twin flanking full-height wardrobes (left & right)
  for (const side of [-1, 1]) {
    const tx = side * (w * 0.5 - towerW * 0.5);
    addMesh(group, new THREE.BoxGeometry(towerW - 0.02, plinthH, d - 0.04), makeMat('#D9D0C5', 0.55), [tx, plinthH * 0.5, -0.02]);
    addMesh(group, new THREE.BoxGeometry(towerW, h - plinthH, d), creamMat, [tx, plinthH + (h - plinthH) * 0.5, 0]);
    // Recessed open bedside cubby inside each tower near Y = 0.56..0.96
    addMesh(group, new THREE.BoxGeometry(towerW - 0.06, 0.012, 0.01), grooveMat, [tx, bridgeMinY, d * 0.5 + 0.001], [0, 0, 0], false, false);
    addMesh(group, new THREE.BoxGeometry(0.014, 0.28, 0.01), oakMat, [tx - side * (towerW * 0.38), 1.15, d * 0.5 + 0.002], [0, 0, 0], false, false);
  }

  // 3-Door Overhead Bridge Hanging Cabinet spanning center alcove (Y = 1.88..h)
  addMesh(group, new THREE.BoxGeometry(alcoveW - 0.006, bridgeH, d), creamMat, [0, bridgeMinY + bridgeH * 0.5, 0]);
  for (let i = 1; i < 3; i++) {
    const gx = -alcoveW * 0.5 + (i / 3) * alcoveW;
    addMesh(group, new THREE.BoxGeometry(0.006, bridgeH - 0.01, 0.008), grooveMat, [gx, bridgeMinY + bridgeH * 0.5, d * 0.5 + 0.001], [0, 0, 0], false, false);
  }
  // Continuous recessed 3000K reading LED bar under bridge cabinet
  addMesh(group, new THREE.BoxGeometry(alcoveW - 0.1, 0.01, 0.018), ledMat, [0, bridgeMinY - 0.005, d * 0.25], [0, 0, 0], false, false);

  // Subtle warm pale-oak feature headwall backing inside the open central bedhead alcove
  addMesh(group, new THREE.BoxGeometry(alcoveW, bridgeMinY, 0.022), oakMat, [0, bridgeMinY * 0.5, -d * 0.5 + 0.011]);

  return group;
}

function buildWardrobeLCorner(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.35, 0.02);
  const oakMat = makeOakMat('#DEC19A', 0.5);
  const grooveMat = makeMat('#B5A898', 0.7);
  const ledMat = makeWarmLedMat(1.35);

  const plinthH = 0.06;
  const topCabH = 0.56;
  const splitY = h - topCabH;
  const wingD = Math.min(0.56, d * 0.5, w * 0.42);

  // Main rear wardrobe run along -Z (full width w, depth wingD)
  const mainZ = -d * 0.5 + wingD * 0.5;
  addMesh(group, new THREE.BoxGeometry(w - 0.02, plinthH, wingD - 0.04), makeMat('#D9D0C5', 0.55), [0, plinthH * 0.5, mainZ - 0.015]);
  addMesh(group, new THREE.BoxGeometry(w, splitY - plinthH - 0.008, wingD), creamMat, [0, plinthH + (splitY - plinthH) * 0.5, mainZ]);
  addMesh(group, new THREE.BoxGeometry(w, topCabH, wingD), creamMat, [0, splitY + topCabH * 0.5, mainZ]);
  // Door grooves on main run front face
  for (const frac of [-0.15, 0.18]) {
    addMesh(group, new THREE.BoxGeometry(0.006, h - plinthH, 0.008), grooveMat, [w * frac, plinthH + (h - plinthH) * 0.5, mainZ + wingD * 0.5 + 0.001], [0, 0, 0], false, false);
  }
  addMesh(group, new THREE.BoxGeometry(w - 0.02, 0.008, 0.008), grooveMat, [0, splitY, mainZ + wingD * 0.5 + 0.001], [0, 0, 0], false, false);

  // Left Return Wing along -X (from -d/2 + wingD to +d/2)
  const returnLen = d - wingD;
  const returnX = -w * 0.5 + wingD * 0.5;
  const returnZ = -d * 0.5 + wingD + returnLen * 0.5;
  addMesh(group, new THREE.BoxGeometry(wingD - 0.04, plinthH, returnLen - 0.02), makeMat('#D9D0C5', 0.55), [returnX - 0.015, plinthH * 0.5, returnZ]);
  addMesh(group, new THREE.BoxGeometry(wingD, splitY - plinthH - 0.008, returnLen), creamMat, [returnX, plinthH + (splitY - plinthH) * 0.5, returnZ]);
  addMesh(group, new THREE.BoxGeometry(wingD, topCabH, returnLen), creamMat, [returnX, splitY + topCabH * 0.5, returnZ]);
  addMesh(group, new THREE.BoxGeometry(0.008, 0.008, returnLen - 0.02), grooveMat, [returnX + wingD * 0.5 + 0.001, splitY, returnZ], [0, 0, 0], false, false);

  // End open pale-oak display corner shelves on return wing front (+Z end)
  const shelfX = returnX;
  const shelfZ = d * 0.5 - 0.011; // 4 mm proud of the wing end, so the faces do not flicker
  for (const sy of [0.65, 1.05, 1.45]) {
    addMesh(group, new THREE.BoxGeometry(wingD - 0.04, 0.024, 0.03), oakMat, [shelfX, sy, shelfZ]);
  }
  addMesh(group, new THREE.BoxGeometry(wingD - 0.1, 0.009, 0.014), ledMat, [shelfX, 1.84, shelfZ], [0, 0, 0], false, false);

  return group;
}

function buildWardrobeSliding(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.36, 0.02);
  const oakDoorMat = makeOakMat('#DFC39D', 0.48);
  const trackMat = makeMat('#C5B093', 0.3, 0.65);
  const grooveMat = makeMat('#B5A898', 0.7);

  const plinthH = 0.06;
  const topCabH = 0.56;
  const splitY = h - topCabH;
  const lowerH = splitY - plinthH - 0.02;

  // Plinth + carcass body (recessed 4cm behind sliding doors)
  addMesh(group, new THREE.BoxGeometry(w - 0.02, plinthH, d - 0.04), makeMat('#D9D0C5', 0.55), [0, plinthH * 0.5, -0.02]);
  addMesh(group, new THREE.BoxGeometry(w, lowerH + 0.02, d - 0.05), creamMat, [0, plinthH + (lowerH + 0.02) * 0.5, -0.025]);

  // Overhead twin flush hanging cabinets
  addMesh(group, new THREE.BoxGeometry(w, topCabH, d), creamMat, [0, splitY + topCabH * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(0.006, topCabH - 0.01, 0.008), grooveMat, [0, splitY + topCabH * 0.5, d * 0.5 + 0.001], [0, 0, 0], false, false);

  // Champagne aluminum top & bottom sliding tracks
  addMesh(group, new THREE.BoxGeometry(w - 0.02, 0.018, 0.048), trackMat, [0, splitY - 0.009, d * 0.5 - 0.024]);
  addMesh(group, new THREE.BoxGeometry(w - 0.02, 0.018, 0.048), trackMat, [0, plinthH + 0.009, d * 0.5 - 0.024]);

  // Twin overlapping sliding doors (left rear track matte cream, right front track warm oak)
  const doorW = w * 0.52;
  addMesh(group, new THREE.BoxGeometry(doorW, lowerH - 0.01, 0.02), creamMat, [-w * 0.24, plinthH + lowerH * 0.5, d * 0.5 - 0.032]);
  addMesh(group, new THREE.BoxGeometry(doorW, lowerH - 0.01, 0.02), oakDoorMat, [w * 0.24, plinthH + lowerH * 0.5, d * 0.5 - 0.01]);
  // Vertical recessed pulls on sliding doors
  addMesh(group, new THREE.BoxGeometry(0.014, 0.34, 0.008), trackMat, [-w * 0.45, 1.06, d * 0.5 - 0.02], [0, 0, 0], false, false);
  addMesh(group, new THREE.BoxGeometry(0.014, 0.34, 0.008), trackMat, [w * 0.45, 1.06, d * 0.5 + 0.002], [0, 0, 0], false, false);

  return group;
}

function buildWardrobeHelperSlim(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.38, 0.02);
  const oakMat = makeOakMat('#DEC19A', 0.5);
  const grooveMat = makeMat('#B5A898', 0.7);

  const plinthH = 0.06;
  const topCabH = 0.54;
  const splitY = h - topCabH;

  addMesh(group, new THREE.BoxGeometry(w - 0.02, plinthH, d - 0.04), makeMat('#D9D0C5', 0.55), [0, plinthH * 0.5, -0.02]);
  addMesh(group, new THREE.BoxGeometry(w, splitY - plinthH - 0.006, d), creamMat, [0, plinthH + (splitY - plinthH) * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(w, topCabH, d), creamMat, [0, splitY + topCabH * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(w - 0.02, 0.008, 0.008), grooveMat, [0, splitY, d * 0.5 + 0.001], [0, 0, 0], false, false);
  // Subtle recessed pale oak vertical handle strip
  addMesh(group, new THREE.BoxGeometry(0.016, 0.28, 0.009), oakMat, [w * 0.38, 1.05, d * 0.5 + 0.002], [0, 0, 0], false, false);

  return group;
}

// ---------------------------------------------------------------------------
// 3. MASTER BEDROOM LEGLESS FLOATING VANITY & PC WORKSTATIONS (plugin-vanity-pc)
// ---------------------------------------------------------------------------

function buildVanityFloatingLegless(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;

  // STRICTLY ZERO FLOOR LEGS: cantilevered cleanly from Y = 0.70 .. 0.84 m
  const floatBottomY = 0.7;
  const drawerH = 0.12;
  const topThick = 0.024;
  const topY = floatBottomY + drawerH + topThick;

  const creamMat = makeMat(colorHex, 0.35, 0.02);
  const oakMat = makeOakMat('#DFC39D', 0.48);
  const grooveMat = makeMat('#B5A898', 0.68);
  const champagneMat = makeMat('#C8AE86', 0.28, 0.72);
  const ledMat = makeWarmLedMat(1.6);

  // Cantilevered rounded floating drawer console (ZERO floor legs!)
  addMesh(group, createRoundedSlabGeo(w, drawerH, d, 0.045, 0.008), creamMat, [0, floatBottomY, 0]);
  // Pale-oak beveled top slab
  addMesh(group, createRoundedSlabGeo(w + 0.006, topThick, d + 0.006, 0.048, 0.006), oakMat, [0, floatBottomY + drawerH - 0.002, 0]);
  // Crisp twin drawer shadow reveal on front (+Z)
  addMesh(group, new THREE.BoxGeometry(0.006, drawerH - 0.024, 0.006), grooveMat, [0, floatBottomY + drawerH * 0.5, d * 0.5 + 0.001], [0, 0, 0], false, false);
  // Subtle recessed champagne pulls
  addMesh(group, new THREE.BoxGeometry(0.12, 0.01, 0.008), champagneMat, [-w * 0.25, floatBottomY + drawerH * 0.55, d * 0.5 + 0.003], [0, 0, 0], false, false);
  addMesh(group, new THREE.BoxGeometry(0.12, 0.01, 0.008), champagneMat, [w * 0.25, floatBottomY + drawerH * 0.55, d * 0.5 + 0.003], [0, 0, 0], false, false);

  // Continuous 3000K under-cabinet wall-wash LED strip underneath floating vanity
  addMesh(group, new THREE.BoxGeometry(w - 0.14, 0.008, 0.016), ledMat, [0, floatBottomY - 0.002, -d * 0.3], [0, 0, 0], false, false);

  // Wall-mounted 3000K backlit arched vanity mirror above floating console
  const mirrorR = Math.min(0.24, w * 0.22);
  const mirrorBaseY = topY + 0.1;
  const mirrorRectH = 0.28;
  const mirrorZ = -d * 0.5 + 0.026;
  const mirrorGlassMat = makeMat('#E5EAEF', 0.08, 0.85);

  // Glowing 3000K halo backplate (slightly larger than mirror)
  const haloShape = new THREE.Shape();
  const hr = mirrorR + 0.022;
  haloShape.moveTo(-hr, 0);
  haloShape.lineTo(hr, 0);
  haloShape.lineTo(hr, mirrorRectH);
  haloShape.absarc(0, mirrorRectH, hr, 0, Math.PI, false);
  haloShape.closePath();
  const haloGeo = new THREE.ExtrudeGeometry(haloShape, { depth: 0.01, bevelEnabled: false, curveSegments: 24 });
  addMesh(group, haloGeo, ledMat, [0, mirrorBaseY - 0.016, mirrorZ - 0.014], [0, 0, 0], false, false);

  // Champagne-rimmed arched glass mirror
  const mirShape = new THREE.Shape();
  mirShape.moveTo(-mirrorR, 0);
  mirShape.lineTo(mirrorR, 0);
  mirShape.lineTo(mirrorR, mirrorRectH);
  mirShape.absarc(0, mirrorRectH, mirrorR, 0, Math.PI, false);
  mirShape.closePath();
  const frameGeo = new THREE.ExtrudeGeometry(mirShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, curveSegments: 24 });
  addMesh(group, frameGeo, champagneMat, [0, mirrorBaseY, mirrorZ - 0.004]);
  const glassGeo = new THREE.ShapeGeometry(mirShape, 24);
  glassGeo.scale(0.95, 0.96, 1);
  addMesh(group, glassGeo, mirrorGlassMat, [0, mirrorBaseY + 0.008, mirrorZ + 0.017], [0, 0, 0], false, true);

  // Delicate skincare tray & perfume bottles on vanity top
  addMesh(group, new THREE.CylinderGeometry(0.085, 0.085, 0.01, 20), makeMat('#EFE9DF', 0.35), [w * 0.28, topY + 0.005, 0.02]);
  addMesh(group, new THREE.CylinderGeometry(0.022, 0.024, 0.075, 14), makeMat('#E6B88A', 0.16, 0.08, { transparent: true, opacity: 0.85 }), [w * 0.25, topY + 0.048, 0.01]);
  addMesh(group, new THREE.CylinderGeometry(0.018, 0.02, 0.095, 14), makeMat('#F5ECE0', 0.35), [w * 0.31, topY + 0.056, 0.03]);
  addMesh(group, new THREE.CylinderGeometry(0.028, 0.026, 0.065, 14), makeMat('#DFD4C4', 0.45), [-w * 0.3, topY + 0.033, -0.02]);

  return group;
}

function buildVanityPcFlip(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;

  // STRICTLY ZERO FLOOR LEGS: floating flip-top vanity / PC dual desk
  const floatBottomY = 0.7;
  const bodyH = 0.13;
  const topY = floatBottomY + bodyH;

  const creamMat = makeMat(colorHex, 0.36, 0.02);
  const oakMat = makeOakMat('#DFC39D', 0.48);
  const mirrorMat = makeMat('#E4EAEE', 0.08, 0.85);
  const ledMat = makeWarmLedMat(1.4);

  // Cantilevered floating body
  addMesh(group, createRoundedSlabGeo(w, bodyH, d, 0.035, 0.007), creamMat, [0, floatBottomY, 0]);
  addMesh(group, new THREE.BoxGeometry(w - 0.12, 0.008, 0.016), ledMat, [0, floatBottomY - 0.002, -d * 0.3], [0, 0, 0], false, false);

  // Raised center flip-top vanity mirror lid (hinged neatly at ~78° so dual-purpose design is unmistakable!)
  const flipW = Math.min(0.46, w * 0.52);
  const flipD = d * 0.72;
  const hingeGroup = new THREE.Group();
  hingeGroup.position.set(-w * 0.12, topY, -d * 0.36);
  hingeGroup.rotation.x = -1.32;
  addMesh(hingeGroup, createRoundedSlabGeo(flipW, 0.02, flipD, 0.018, 0.004), oakMat, [0, 0, flipD * 0.5]);
  addMesh(hingeGroup, new THREE.BoxGeometry(flipW - 0.05, 0.004, flipD - 0.05), mirrorMat, [0, -0.002, flipD * 0.5], [0, 0, 0], false, true);
  group.add(hingeGroup);

  // Sleek closed laptop on right side of floating desk
  addMesh(group, createRoundedSlabGeo(0.28, 0.014, 0.2, 0.012, 0.002), makeMat('#D9D3CA', 0.25, 0.65), [w * 0.26, topY + 0.001, 0.02]);

  return group;
}

function buildOttomanTuck(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;
  const r = Math.min(w, d) * 0.5;

  const boucleMat = makeFabricMat(colorHex, 0.96);
  const brassMat = makeMat('#C8AE86', 0.3, 0.7);

  // Recessed champagne base ring
  addMesh(group, new THREE.CylinderGeometry(r * 0.88, r * 0.9, 0.032, 24), brassMat, [0, 0.016, 0]);
  // Lower pleated bouclé drum
  addMesh(group, new THREE.CylinderGeometry(r * 0.96, r * 0.94, h * 0.65, 28), boucleMat, [0, 0.03 + h * 0.325, 0]);
  // Plush rounded bouclé cushion lid (storage stool)
  addMesh(group, new THREE.CylinderGeometry(r * 0.98, r * 1.0, h * 0.32, 28), makeFabricMat(shadeHex(colorHex, 0.04), 0.97), [0, h - h * 0.16, 0]);

  return group;
}

export function addUltrawideMonitorSetup(
  parent: THREE.Object3D,
  deskY: number,
  deskW: number,
  deskD: number,
  xCenter = 0,
  curvedWide = true
): void {
  const monW = curvedWide ? Math.min(0.74, deskW * 0.64) : Math.min(0.58, deskW * 0.66);
  const monH = curvedWide ? 0.31 : 0.33;
  const monZ = -deskD * 0.5 + 0.12;
  const monCenterY = deskY + 0.16 + monH * 0.5;

  const aluMat = makeMat('#D6D0C7', 0.28, 0.72);
  const bezelMat = makeMat('#242220', 0.38, 0.45);
  const screenMat = makeMat('#2C333B', 0.18, 0.15, {
    emissive: '#3D4C5C',
    emissiveIntensity: 0.45,
  });
  const lightBarMat = makeWarmLedMat(1.2);

  // Sleek aluminum stand / arm
  addMesh(parent, new THREE.CylinderGeometry(0.016, 0.018, 0.3, 12), aluMat, [xCenter, deskY + 0.15, monZ - 0.04]);
  addMesh(parent, createRoundedSlabGeo(0.18, 0.012, 0.14, 0.02, 0.003), aluMat, [xCenter, deskY + 0.001, monZ - 0.02]);

  // Monitor body + glowing subtle UI display
  addMesh(parent, new THREE.BoxGeometry(monW, monH, 0.022), bezelMat, [xCenter, monCenterY, monZ]);
  addMesh(parent, new THREE.BoxGeometry(monW - 0.02, monH - 0.02, 0.004), screenMat, [xCenter, monCenterY, monZ + 0.012], [0, 0, 0], false, false);
  // Subtle warm UI card highlights on screen
  addMesh(parent, new THREE.BoxGeometry(monW * 0.32, monH * 0.52, 0.002), makeMat('#F2ECE4', 0.3, 0.0, { emissive: '#EBDCC8', emissiveIntensity: 0.35 }), [xCenter - monW * 0.22, monCenterY, monZ + 0.015], [0, 0, 0], false, false);
  addMesh(parent, new THREE.BoxGeometry(monW * 0.36, monH * 0.52, 0.002), makeMat('#D8C8B4', 0.3, 0.0, { emissive: '#D6C0A6', emissiveIntensity: 0.3 }), [xCenter + monW * 0.18, monCenterY, monZ + 0.015], [0, 0, 0], false, false);

  // Top monitor light bar (3000K task light)
  addMesh(parent, new THREE.CylinderGeometry(0.011, 0.011, monW * 0.55, 10), bezelMat, [xCenter, monCenterY + monH * 0.5 + 0.014, monZ + 0.014], [0, 0, Math.PI / 2]);
  addMesh(parent, new THREE.BoxGeometry(monW * 0.48, 0.006, 0.01), lightBarMat, [xCenter, monCenterY + monH * 0.5 + 0.005, monZ + 0.02], [0, 0, 0], false, false);

  // Felt desk mat + mechanical keyboard + wireless mouse
  const matW = Math.min(0.68, deskW * 0.62);
  addMesh(parent, createRoundedSlabGeo(matW, 0.004, 0.28, 0.014, 0.001), makeFabricMat('#9D9489', 0.96), [xCenter, deskY + 0.001, 0.07], [0, 0, 0], false, true);
  // Cream mechanical keyboard with subtle terracotta escape/enter key accents
  addMesh(parent, createRoundedSlabGeo(0.32, 0.018, 0.115, 0.01, 0.003), makeMat('#F2ECE3', 0.45), [xCenter - 0.05, deskY + 0.005, 0.08], [0.06, 0, 0]);
  addMesh(parent, new THREE.BoxGeometry(0.28, 0.006, 0.085), makeMat('#E3DACD', 0.55), [xCenter - 0.05, deskY + 0.023, 0.08], [0.06, 0, 0]);
  addMesh(parent, new THREE.BoxGeometry(0.024, 0.008, 0.018), makeMat('#A4552A', 0.5), [xCenter - 0.175, deskY + 0.024, 0.048], [0.06, 0, 0]);
  // Ergonomic cream wireless mouse
  const mouseGeo = new THREE.SphereGeometry(0.032, 12, 10);
  mouseGeo.scale(0.85, 0.58, 1.35);
  addMesh(parent, mouseGeo, makeMat('#EFE9E0', 0.36), [xCenter + 0.19, deskY + 0.018, 0.09]);
}

function buildDeskPcWorkstation(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;

  const deskH = 0.75;
  const topThick = 0.032;
  const oakMat = makeOakMat(colorHex, 0.48);
  const creamMat = makeMat('#F4EFE8', 0.38, 0.02);
  const legMat = makeOakMat(shadeHex(colorHex, -0.07), 0.54);

  // Desktop + slim cream pencil drawer + rear cable channel
  addMesh(group, createRoundedSlabGeo(w, topThick, d, 0.032, 0.006), oakMat, [0, deskH - topThick, 0]);
  addMesh(group, new THREE.BoxGeometry(w * 0.52, 0.08, d * 0.72), creamMat, [-w * 0.16, deskH - topThick - 0.04, 0.02]);
  // 4 Tapered A-frame legs + horizontal crossbar
  const legH = deskH - topThick;
  const legGeo = new THREE.CylinderGeometry(0.022, 0.015, legH, 10);
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(group, legGeo, legMat, [sx * (w * 0.5 - 0.065), legH * 0.5, sz * (d * 0.5 - 0.065)], [sz * 0.05, 0, -sx * 0.05]);
    }
  }
  addMesh(group, new THREE.BoxGeometry(w - 0.18, 0.026, 0.026), legMat, [0, 0.24, -d * 0.5 + 0.08]);

  // Ultrawide curved monitor + keyboard + mouse + light bar
  addUltrawideMonitorSetup(group, deskH, w, d, -w * 0.06, true);

  // Compact matte-white SFF PC mini-tower on right corner
  const pcW = 0.15;
  const pcH = 0.29;
  const pcD = 0.28;
  addMesh(group, createRoundedSlabGeo(pcW, pcH, pcD, 0.018, 0.004), makeMat('#F3EFE9', 0.36, 0.12), [w * 0.5 - pcW * 0.5 - 0.04, deskH, -d * 0.5 + pcD * 0.5 + 0.06]);
  // Subtle oak front ventilation stripe on SFF case
  addMesh(group, new THREE.BoxGeometry(pcW - 0.03, pcH - 0.05, 0.008), oakMat, [w * 0.5 - pcW * 0.5 - 0.04, deskH + pcH * 0.5, -d * 0.5 + pcD + 0.062]);

  return group;
}

function buildDeskPcCompact(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;

  // 900mm LEGLESS WALL-MOUNTED FLOATING PC DESK (ZERO FLOOR LEGS!)
  const floatBottomY = 0.72;
  const bodyH = 0.11;
  const deskY = floatBottomY + bodyH;

  const creamMat = makeMat(colorHex, 0.36, 0.02);
  const oakMat = makeOakMat('#DEC19A', 0.48);
  const ledMat = makeWarmLedMat(1.45);

  addMesh(group, createRoundedSlabGeo(w, bodyH - 0.022, d, 0.032, 0.007), creamMat, [0, floatBottomY, 0]);
  addMesh(group, createRoundedSlabGeo(w + 0.004, 0.024, d + 0.004, 0.034, 0.005), oakMat, [0, deskY - 0.022, 0]);
  addMesh(group, new THREE.BoxGeometry(w - 0.12, 0.008, 0.015), ledMat, [0, floatBottomY - 0.002, -d * 0.3], [0, 0, 0], false, false);

  addUltrawideMonitorSetup(group, deskY, w, d, 0, false);

  return group;
}

function buildDeskPcLCorner(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d } = item.dimensions;

  const deskH = 0.75;
  const topThick = 0.032;
  const oakMat = makeOakMat(colorHex, 0.48);
  const legMat = makeOakMat(shadeHex(colorHex, -0.07), 0.54);
  const mainD = Math.min(0.54, d * 0.56);
  const returnW = Math.min(0.46, w * 0.36);

  // L-shaped pale oak top (main along -Z + right return wing along +X)
  const mainZ = -d * 0.5 + mainD * 0.5;
  addMesh(group, createRoundedSlabGeo(w, topThick, mainD, 0.03, 0.006), oakMat, [0, deskH - topThick, mainZ]);
  const retLen = d - mainD + 0.04;
  const retX = w * 0.5 - returnW * 0.5;
  const retZ = d * 0.5 - retLen * 0.5;
  addMesh(group, createRoundedSlabGeo(returnW, topThick, retLen, 0.03, 0.006), oakMat, [retX, deskH - topThick, retZ]);

  // Legs supporting L-corner desk
  const legH = deskH - topThick;
  const legGeo = new THREE.CylinderGeometry(0.022, 0.015, legH, 10);
  const legCoords: Array<[number, number]> = [
    [-w * 0.5 + 0.06, -d * 0.5 + 0.06],
    [-w * 0.5 + 0.06, mainZ + mainD * 0.5 - 0.06],
    [w * 0.5 - 0.06, -d * 0.5 + 0.06],
    [w * 0.5 - 0.06, d * 0.5 - 0.06],
    [retX - returnW * 0.5 + 0.06, d * 0.5 - 0.06],
  ];
  for (const [lx, lz] of legCoords) {
    addMesh(group, legGeo, legMat, [lx, legH * 0.5, lz]);
  }

  // Primary screen setup on main run
  addUltrawideMonitorSetup(group, deskH, w - returnW * 0.3, mainD, -w * 0.14, false);

  // Secondary angled monitor + white SFF PC tower on return wing
  const secGroup = new THREE.Group();
  secGroup.position.set(w * 0.26, deskH, mainZ - 0.05);
  secGroup.rotation.y = -0.45;
  addMesh(secGroup, new THREE.CylinderGeometry(0.014, 0.016, 0.28, 10), makeMat('#D6D0C7', 0.3, 0.7), [0, 0.14, -0.04]);
  addMesh(secGroup, new THREE.BoxGeometry(0.46, 0.29, 0.02), makeMat('#242220', 0.38, 0.45), [0, 0.31, 0]);
  addMesh(secGroup, new THREE.BoxGeometry(0.44, 0.27, 0.004), makeMat('#2E363F', 0.18, 0.15, { emissive: '#3D4C5C', emissiveIntensity: 0.42 }), [0, 0.31, 0.011], [0, 0, 0], false, false);
  group.add(secGroup);

  addMesh(group, createRoundedSlabGeo(0.16, 0.3, 0.28, 0.018, 0.004), makeMat('#F3EFE9', 0.36, 0.12), [retX + 0.04, deskH, d * 0.5 - 0.2]);

  return group;
}

function buildChairErgo(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const meshCream = makeFabricMat(colorHex, 0.88);
  const frameWhite = makeMat('#EFEAE2', 0.38, 0.06);
  const metalMat = makeMat('#C8C0B6', 0.28, 0.72);
  const wheelMat = makeMat('#4A4540', 0.6, 0.2);

  const seatY = 0.46;
  const baseR = Math.min(w, d) * 0.46;

  // 5-Star caster wheelbase
  addMesh(group, new THREE.CylinderGeometry(0.026, 0.028, seatY - 0.09, 14), metalMat, [0, 0.09 + (seatY - 0.09) * 0.5, 0]);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const armHolder = new THREE.Group();
    armHolder.position.set(0, 0.075, 0);
    armHolder.rotation.y = a;
    addMesh(armHolder, new THREE.BoxGeometry(0.032, 0.024, baseR), frameWhite, [0, 0, baseR * 0.5], [0.06, 0, 0]);
    addMesh(armHolder, new THREE.CylinderGeometry(0.024, 0.024, 0.026, 12), wheelMat, [0, -0.05, baseR - 0.02], [0, 0, Math.PI / 2]);
    group.add(armHolder);
  }

  // Contoured cream ergonomic seat pan
  addMesh(group, createRoundedSlabGeo(w * 0.82, 0.075, d * 0.78, 0.08, 0.022), meshCream, [0, seatY, 0.02]);

  // T-Armrests
  for (const sx of [-1, 1]) {
    const ax = sx * (w * 0.44);
    addMesh(group, new THREE.BoxGeometry(0.026, 0.22, 0.032), frameWhite, [ax, seatY + 0.11, -0.02]);
    addMesh(group, createRoundedSlabGeo(0.068, 0.028, 0.23, 0.02, 0.008), frameWhite, [ax, seatY + 0.22, 0.01]);
  }

  // Curved breathable ergonomic backrest + lumbar pad + adjustable headrest
  const backH = Math.max(0.36, h - seatY - 0.16);
  addMesh(group, createRoundedSlabGeo(w * 0.74, backH, 0.045, 0.07, 0.015), frameWhite, [0, seatY + 0.06, -d * 0.34], [-0.1, 0, 0]);
  addMesh(group, createRoundedSlabGeo(w * 0.66, backH - 0.06, 0.035, 0.05, 0.012), meshCream, [0, seatY + 0.09, -d * 0.32], [-0.1, 0, 0]);
  // Sculpted lumbar cushion
  addMesh(group, createRoundedSlabGeo(w * 0.54, 0.11, 0.045, 0.03, 0.015), makeFabricMat(shadeHex(colorHex, -0.05), 0.92), [0, seatY + 0.18, -d * 0.28], [-0.08, 0, 0]);
  // Headrest
  addMesh(group, new THREE.BoxGeometry(0.04, 0.09, 0.022), frameWhite, [0, seatY + backH + 0.05, -d * 0.38]);
  addMesh(group, createRoundedSlabGeo(w * 0.46, 0.12, 0.052, 0.045, 0.018), meshCream, [0, h - 0.11, -d * 0.36], [0.08, 0, 0]);

  return group;
}

// ---------------------------------------------------------------------------
// 4. MOVABLE HELPER'S ROOM OPTION A & B MODULAR FURNITURE (plugin-helper-modular)
// ---------------------------------------------------------------------------

function buildHelperBedStorage(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamCab = makeMat(colorHex, 0.4, 0.02);
  const oakMat = makeOakMat('#DEC19A', 0.5);
  const sheetMat = makeFabricMat('#F8F4ED', 0.92);
  const duvetMat = makeFabricMat('#E8DFD2', 0.94);
  const grooveMat = makeMat('#B5A898', 0.7);

  const baseH = 0.45; // 450mm storage platform
  const mattressH = 0.15;
  const headD = 0.06;

  // 450mm cream storage base + 3 deep drawer seam lines
  addMesh(group, createRoundedSlabGeo(w, baseH, d - headD * 0.4, 0.022, 0.005), creamCab, [0, 0, headD * 0.2]);
  for (const side of [-1, 1]) {
    for (const zFrac of [-0.16, 0.18]) {
      addMesh(group, new THREE.BoxGeometry(0.006, baseH - 0.06, 0.005), grooveMat, [side * (w * 0.5 + 0.001), baseH * 0.5, zFrac * d], [0, 0, 0], false, false);
    }
  }
  // Low rounded pale-oak headboard at -Z
  addMesh(group, createRoundedSlabGeo(w, h, headD, 0.03, 0.008), oakMat, [0, 0, -d * 0.5 + headD * 0.5]);

  // Mattress, duvet & pillow
  addMesh(group, createRoundedSlabGeo(w - 0.04, mattressH, d - headD - 0.04, 0.045, 0.018), sheetMat, [0, baseH - 0.008, headD * 0.4]);
  addMesh(group, createRoundedSlabGeo(w - 0.02, mattressH * 0.62, d * 0.65, 0.05, 0.022), duvetMat, [0, baseH + mattressH * 0.42, d * 0.14]);
  addThrowPillow(group, w * 0.66, 0.12, 0.26, '#FAF6F0', [0, baseH + mattressH + 0.05, -d * 0.5 + headD + 0.22], [-0.22, 0, 0]);

  return group;
}

function buildHelperLoftBed(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.38, 0.02);
  const oakMat = makeOakMat('#DEC09A', 0.5);
  const sheetMat = makeFabricMat('#F8F4ED', 0.93);
  const duvetMat = makeFabricMat('#E8DFD3', 0.94);
  const ledMat = makeWarmLedMat(1.45);

  const deckY = 1.45;
  const deckThick = 0.09;
  const mattressY = deckY + deckThick;
  const railTopY = Math.min(h - 0.18, deckY + 0.48);

  // 4 posts. The pair at the +Z end stands inward, so the entry cabinet can tuck under that end
  const postThick = 0.055;
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      addMesh(
        group,
        new THREE.BoxGeometry(postThick, deckY, postThick),
        creamMat,
        [
          sx * (w * 0.5 - postThick * 0.5),
          deckY * 0.5,
          sz * (d * 0.5 - (sz > 0 ? 0.23 : postThick * 0.5)),
        ]
      );
    }
  }

  // Elevated pale-oak loft bed deck (Y = 1.45..1.54m)
  addMesh(group, createRoundedSlabGeo(w, deckThick, d, 0.025, 0.006), oakMat, [0, deckY, 0]);

  // Sculpted pale-oak curved guardrail with iconic pill cutout window along +X front face (matching image.png!)
  const railH = railTopY - mattressY;
  const railLen = d * 0.64;
  const railZ = d * 0.18;
  // Upper rail beam + lower sill + side cheeks framing the pill cutout opening
  const rx = w * 0.5 - 0.022;
  addMesh(group, new THREE.BoxGeometry(0.036, 0.07, railLen), oakMat, [rx, railTopY - 0.035, railZ]);
  addMesh(group, new THREE.BoxGeometry(0.036, 0.085, railLen), oakMat, [rx, mattressY + 0.042, railZ]);
  addMesh(group, new THREE.BoxGeometry(0.036, railH, 0.12), oakMat, [rx, mattressY + railH * 0.5, railZ - railLen * 0.5 + 0.06]);
  addMesh(group, new THREE.BoxGeometry(0.036, railH, 0.12), oakMat, [rx, mattressY + railH * 0.5, railZ + railLen * 0.5 - 0.06]);
  // Guards at both ends, so the bed is closed on every side but the ladder
  for (const end of [-1, 1]) {
    addMesh(group, new THREE.BoxGeometry(w - 0.04, railH, 0.032), oakMat, [0, mattressY + railH * 0.5, end * (d * 0.5 - 0.02)]);
  }
  // 3000K light under the deck, for the wardrobe and entry cabinet below
  addMesh(group, new THREE.BoxGeometry(0.014, 0.008, d * 0.56), ledMat, [w * 0.5 - 0.05, deckY - 0.004, d * 0.1], [0, 0, 0], false, false);

  // Integrated white & oak climb ladder on front-left side (+X, -Z opening)
  const ladderZ = -d * 0.34;
  const ladderW = 0.44;
  const ladderX = w * 0.5 + 0.01;
  for (const lz of [-ladderW * 0.5, ladderW * 0.5]) {
    addMesh(group, new THREE.BoxGeometry(0.036, deckY + 0.04, 0.038), creamMat, [ladderX, (deckY + 0.04) * 0.5, ladderZ + lz]);
  }
  const rungs = 5;
  for (let i = 0; i < rungs; i++) {
    const ry = 0.24 + (i / (rungs - 1)) * (deckY - 0.36);
    addMesh(group, new THREE.BoxGeometry(0.055, 0.024, ladderW - 0.03), oakMat, [ladderX, ry, ladderZ]);
  }

  // Loft mattress, oatmeal duvet, pillows
  const matH = 0.14;
  addMesh(group, createRoundedSlabGeo(w - 0.1, matH, d - 0.1, 0.045, 0.018), sheetMat, [-0.01, mattressY, 0]);
  addMesh(group, createRoundedSlabGeo(w - 0.08, matH * 0.58, d * 0.64, 0.05, 0.02), duvetMat, [-0.01, mattressY + matH * 0.48, d * 0.12]);
  addThrowPillow(group, w * 0.6, 0.11, 0.24, '#FAF6F0', [-0.02, mattressY + matH + 0.045, -d * 0.32], [-0.2, 0, 0]);
  addThrowPillow(group, 0.22, 0.12, 0.18, '#B8835A', [0.06, mattressY + matH + 0.05, -d * 0.18], [-0.24, 0.2, 0]);

  // 3000K upper wall LED strip
  addMesh(group, new THREE.BoxGeometry(0.014, 0.012, d - 0.16), ledMat, [-w * 0.46, h - 0.04, 0], [0, 0, 0], false, false);

  return group;
}

function buildHelperPantryBacklit(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.38, 0.02);
  const oakMat = makeOakMat('#DEC09A', 0.5);
  const ledMat = makeWarmLedMat(1.65);
  const curtainMat = makeMat('#FAF5EE', 0.92, 0.0, { transparent: true, opacity: 0.48 });

  const frameT = 0.028;

  // Matte-cream outer shell + pale-oak backlit rear wall
  addMesh(group, new THREE.BoxGeometry(w, h, 0.022), oakMat, [0, h * 0.5, -d * 0.5 + 0.011]);
  addMesh(group, new THREE.BoxGeometry(frameT, h, d), creamMat, [-w * 0.5 + frameT * 0.5, h * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(frameT, h, d), creamMat, [w * 0.5 - frameT * 0.5, h * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(w, frameT, d), creamMat, [0, h - frameT * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(w, 0.045, d), creamMat, [0, 0.0225, 0]);

  // 3 Interior pale-oak shelves + warm 3000K under-shelf LED strips
  const shelfYs = [0.38, 0.72, 1.06];
  for (const sy of shelfYs) {
    addMesh(group, new THREE.BoxGeometry(w - frameT * 2, 0.022, d - 0.03), oakMat, [0, sy, 0]);
    addMesh(group, new THREE.BoxGeometry(w - 0.1, 0.008, 0.014), ledMat, [0, sy - 0.016, d * 0.24], [0, 0, 0], false, false);
  }
  addMesh(group, new THREE.BoxGeometry(w - 0.1, 0.009, 0.014), ledMat, [0, h - frameT - 0.008, d * 0.24], [0, 0, 0], false, false);

  // Glass pantry canisters with wooden lids + bottom woven storage bin (matching image.png!)
  addMesh(group, createRoundedSlabGeo(w * 0.52, 0.22, d * 0.72, 0.025, 0.006), makeMat('#F5EFE6', 0.6), [-w * 0.08, 0.045, 0.01]);
  const jarColors = ['#B57E48', '#8D5B34', '#C89E68', '#9A6C42'];
  const jarPositions: Array<[number, number, number]> = [
    [-w * 0.24, 0.48, 0.02],
    [-w * 0.08, 0.47, 0.02],
    [w * 0.08, 0.49, 0.02],
    [-w * 0.18, 0.82, 0.02],
    [w * 0.04, 0.83, 0.02],
    [-w * 0.12, 1.16, 0.02],
    [w * 0.08, 1.17, 0.02],
  ];
  jarPositions.forEach((jp, idx) => {
    addMesh(group, new THREE.CylinderGeometry(0.042, 0.042, 0.15, 14), makeMat(jarColors[idx % jarColors.length], 0.25, 0.05, { transparent: true, opacity: 0.78 }), jp);
    addMesh(group, new THREE.CylinderGeometry(0.044, 0.044, 0.018, 14), oakMat, [jp[0], jp[1] + 0.082, jp[2]]);
  });

  // Translucent ivory tie-back sheer curtain draped on right edge
  addMesh(group, new THREE.CylinderGeometry(0.055, 0.085, h - 0.08, 12), curtainMat, [w * 0.36, h * 0.5, d * 0.44]);
  addMesh(group, new THREE.TorusGeometry(0.068, 0.012, 8, 16), makeMat('#EFE8DC', 0.8), [w * 0.36, h * 0.46, d * 0.44], [Math.PI / 2, 0, 0]);

  return group;
}

function buildHelperBunnyShoe(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.38, 0.02);
  const oakMat = makeOakMat('#DEC09A', 0.5);
  const grooveMat = makeMat('#B5A898', 0.7);
  const ledMat = makeWarmLedMat(1.55);
  const bunnyMat = makeMat('#F2EDE6', 0.84, 0.0);

  const nicheMinY = 0.9;
  const nicheMaxY = 1.48;
  const nicheH = nicheMaxY - nicheMinY;

  // Lower cream shoe cabinet (0..0.90m) & upper overhead cabinet (1.48..h)
  addMesh(group, new THREE.BoxGeometry(w, nicheMinY, d), creamMat, [0, nicheMinY * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(w, h - nicheMaxY, d), creamMat, [0, nicheMaxY + (h - nicheMaxY) * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(w - 0.04, 0.005, 0.006), grooveMat, [0, 0.45, d * 0.5 + 0.001], [0, 0, 0], false, false);

  // Backlit pale-oak recessed bunny display niche (Y = 0.90..1.48m)
  addMesh(group, new THREE.BoxGeometry(w - 0.02, nicheH, 0.02), oakMat, [0, nicheMinY + nicheH * 0.5, -d * 0.5 + 0.012]);
  addMesh(group, new THREE.BoxGeometry(w, 0.022, d), oakMat, [0, nicheMinY + 0.011, 0]);
  addMesh(group, new THREE.BoxGeometry(w, 0.022, d), oakMat, [0, nicheMaxY - 0.011, 0]);
  addMesh(group, new THREE.BoxGeometry(0.022, nicheH, d), oakMat, [-w * 0.5 + 0.011, nicheMinY + nicheH * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(0.022, nicheH, d), oakMat, [w * 0.5 - 0.011, nicheMinY + nicheH * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(w - 0.08, 0.01, 0.014), ledMat, [0, nicheMaxY - 0.026, d * 0.25], [0, 0, 0], false, false);

  // Cute matte-white sitting rabbit figurine matching image.png (with dangling legs over shelf!)
  const by = nicheMinY + 0.022;
  const bz = d * 0.36;
  addMesh(group, new THREE.CapsuleGeometry(0.036, 0.075, 8, 12), bunnyMat, [0, by + 0.085, bz]);
  addMesh(group, new THREE.SphereGeometry(0.04, 14, 12), bunnyMat, [0, by + 0.18, bz + 0.005]);
  addMesh(group, new THREE.CapsuleGeometry(0.011, 0.062, 6, 10), bunnyMat, [-0.016, by + 0.252, bz - 0.004], [0.06, 0, 0.14]);
  addMesh(group, new THREE.CapsuleGeometry(0.011, 0.062, 6, 10), bunnyMat, [0.016, by + 0.252, bz - 0.004], [0.06, 0, -0.14]);
  addMesh(group, new THREE.CapsuleGeometry(0.012, 0.07, 6, 8), bunnyMat, [-0.017, by + 0.01, bz + 0.046], [0.25, 0, 0]);
  addMesh(group, new THREE.CapsuleGeometry(0.012, 0.07, 6, 8), bunnyMat, [0.017, by + 0.01, bz + 0.046], [0.25, 0, 0]);

  return group;
}

function buildHelperCoffeeBar(item: FurnitureCatalogItem, colorHex: string): THREE.Group {
  const group = new THREE.Group();
  const { width: w, depth: d, height: h } = item.dimensions;

  const creamMat = makeMat(colorHex, 0.38, 0.02);
  const oakMat = makeOakMat('#DEC09A', 0.48);
  const grooveMat = makeMat('#B5A898', 0.7);
  const ledMat = makeWarmLedMat(1.55);

  const counterY = 0.88;
  const upperMinY = 1.54;
  const alcoveH = upperMinY - counterY;

  // Lower matte-cream sideboard drawers (0..0.85m) + pale-oak counter (0.85..0.88m)
  addMesh(group, new THREE.BoxGeometry(w, counterY - 0.03, d), creamMat, [0, (counterY - 0.03) * 0.5, 0]);
  addMesh(group, createRoundedSlabGeo(w + 0.006, 0.032, d + 0.008, 0.018, 0.004), oakMat, [0, counterY - 0.03, 0]);
  addMesh(group, new THREE.BoxGeometry(w - 0.04, 0.006, 0.006), grooveMat, [0, 0.44, d * 0.5 + 0.001], [0, 0, 0], false, false);
  addMesh(group, new THREE.BoxGeometry(0.006, counterY - 0.06, 0.006), grooveMat, [0, (counterY - 0.03) * 0.5, d * 0.5 + 0.001], [0, 0, 0], false, false);

  // Backlit pale-oak coffee alcove (0.88..1.54m)
  addMesh(group, new THREE.BoxGeometry(w - 0.02, alcoveH, 0.022), oakMat, [0, counterY + alcoveH * 0.5, -d * 0.5 + 0.012]);
  addMesh(group, new THREE.BoxGeometry(0.024, alcoveH, d), creamMat, [-w * 0.5 + 0.012, counterY + alcoveH * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(0.024, alcoveH, d), creamMat, [w * 0.5 - 0.012, counterY + alcoveH * 0.5, 0]);
  // Floating oak mug shelf + 3000K under-cabinet LEDs
  const shelfY = counterY + 0.42;
  addMesh(group, new THREE.BoxGeometry(w - 0.06, 0.022, d * 0.55), oakMat, [0, shelfY, -d * 0.2]);
  addMesh(group, new THREE.BoxGeometry(w - 0.1, 0.009, 0.015), ledMat, [0, upperMinY - 0.012, d * 0.22], [0, 0, 0], false, false);
  addMesh(group, new THREE.BoxGeometry(w - 0.1, 0.008, 0.012), ledMat, [0, shelfY - 0.015, -d * 0.04], [0, 0, 0], false, false);

  // Upper twin handleless cream hanging cabinets (1.54..h)
  addMesh(group, new THREE.BoxGeometry(w, h - upperMinY, d), creamMat, [0, upperMinY + (h - upperMinY) * 0.5, 0]);
  addMesh(group, new THREE.BoxGeometry(0.006, h - upperMinY - 0.01, 0.008), grooveMat, [0, upperMinY + (h - upperMinY) * 0.5, d * 0.5 + 0.001], [0, 0, 0], false, false);

  // Minimalist cream Italian espresso machine + ceramic mugs on counter!
  const ex = -w * 0.14;
  addMesh(group, createRoundedSlabGeo(0.24, 0.28, 0.22, 0.02, 0.005), makeMat('#F3EFE8', 0.3, 0.1), [ex, counterY, -0.02]);
  addMesh(group, new THREE.BoxGeometry(0.22, 0.024, 0.075), makeMat('#3A3532', 0.4, 0.55), [ex, counterY + 0.012, 0.1]);
  addMesh(group, new THREE.BoxGeometry(0.15, 0.065, 0.04), makeMat('#CFCBC4', 0.24, 0.78), [ex, counterY + 0.2, 0.105]);
  addMesh(group, new THREE.CylinderGeometry(0.025, 0.022, 0.052, 14), makeMat('#F8F4ED', 0.35), [ex, counterY + 0.05, 0.105]);
  // Coffee bean canister & ceramic mugs on right side + upper shelf
  addMesh(group, new THREE.CylinderGeometry(0.042, 0.042, 0.13, 14), makeMat('#D9CCBA', 0.45), [w * 0.24, counterY + 0.065, -0.02]);
  addMesh(group, new THREE.CylinderGeometry(0.032, 0.028, 0.075, 14), makeMat('#EFE8DC', 0.4), [w * 0.16, shelfY + 0.048, -d * 0.18]);
  addMesh(group, new THREE.CylinderGeometry(0.032, 0.028, 0.075, 14), makeMat('#C8B49B', 0.42), [w * 0.26, shelfY + 0.048, -d * 0.18]);

  return group;
}

// ---------------------------------------------------------------------------
// Export All Wave 2 Expanded Builders (including canonical + alias keys!)
// ---------------------------------------------------------------------------

export const EXPANDED_PROCEDURAL_BUILDERS: Record<string, ProceduralBuilderFn> = {
  // L-Shape Sofas
  sofa_l_left: buildSofaLLeft,
  sofa_l_right: buildSofaLRight,
  sofa_oak_l_corner: buildSofaOakLCorner,

  // 8-Style Wardrobe & Overhead Hanging Collection (+ aliases)
  wardrobe_glass: buildWardrobeGlass,
  wardrobe_reeded_glass: buildWardrobeGlass,
  wardrobe_top_hanging: buildWardrobeTopHanging,
  wardrobe_c_shape: buildWardrobeCShape,
  wardrobe_c_shape_hanging: buildWardrobeCShape,
  wardrobe_bridge: buildWardrobeBridge,
  wardrobe_bridge_overhead: buildWardrobeBridge,
  wardrobe_l_corner: buildWardrobeLCorner,
  wardrobe_l_corner_hanging: buildWardrobeLCorner,
  wardrobe_sliding: buildWardrobeSliding,
  wardrobe_sliding_overhead: buildWardrobeSliding,
  wardrobe_helper_slim: buildWardrobeHelperSlim,

  // Master Legless Floating Vanity & PC Workstations (+ aliases)
  vanity_floating_legless: buildVanityFloatingLegless,
  vanity_pc_flip: buildVanityPcFlip,
  vanity_pc_flip_floating: buildVanityPcFlip,
  ottoman_tuck: buildOttomanTuck,
  ottoman_tuck_boucle: buildOttomanTuck,
  desk_pc_workstation: buildDeskPcWorkstation,
  desk_pc_compact: buildDeskPcCompact,
  desk_pc_compact_floating: buildDeskPcCompact,
  desk_pc_l_corner: buildDeskPcLCorner,
  chair_ergo: buildChairErgo,
  chair_ergo_cream: buildChairErgo,

  // Movable helper's corner modular Furniture (+ aliases)
  helper_bed_storage: buildHelperBedStorage,
  helper_loft_bed: buildHelperLoftBed,
  helper_loft_bed_unit: buildHelperLoftBed,
  helper_pantry_backlit: buildHelperPantryBacklit,
  helper_bunny_shoe: buildHelperBunnyShoe,
  helper_entry_bunny_shoe: buildHelperBunnyShoe,
  helper_coffee_bar: buildHelperCoffeeBar,
};
