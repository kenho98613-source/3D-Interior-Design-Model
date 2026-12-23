import { useMemo } from 'react';
import * as THREE from 'three';

/**
 * Procedural offline CanvasTexture library for Modern Minimalist Cream (現代簡約奶油風).
 * Zero external image/HDRI/font URLs — every texture is generated deterministically
 * on an offscreen HTML5 canvas and cached as a module-level singleton.
 */

export interface ArchitectureTextures {
  oakFloorMap: THREE.CanvasTexture;
  oakFloorBump: THREE.CanvasTexture;
  creamPlasterMap: THREE.CanvasTexture;
  creamPlasterBump: THREE.CanvasTexture;
  oakSlatMap: THREE.CanvasTexture;
  oakSlatBump: THREE.CanvasTexture;
  paleOakMap: THREE.CanvasTexture;
  terrazzoTileMap: THREE.CanvasTexture;
  terrazzoTileBump: THREE.CanvasTexture;
  kitchenWallTileMap: THREE.CanvasTexture;
  /** White marble; one repeat is one metre when UVs are in metres */
  marbleMap: THREE.CanvasTexture;
  reededGlassAlpha: THREE.CanvasTexture;
  reededGlassBump: THREE.CanvasTexture;
  loftArtMap: THREE.CanvasTexture;
  livingArtLeftMap: THREE.CanvasTexture;
  livingArtRightMap: THREE.CanvasTexture;
}

let cachedTextures: ArchitectureTextures | null = null;

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  return [canvas, ctx];
}

/** Deterministic pseudo-random helper so textures look consistent across renders */
function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function configureTexture(
  canvas: HTMLCanvasElement,
  repeatX: number,
  repeatY: number,
  isColor = true
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

/** Pale natural oak SPC wood-plank flooring with subtle warm grain and staggered seams */
function buildOakFloorTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 512;
  const [c, ctx] = createCanvas(size, size);
  const [bc, bctx] = createCanvas(size, size);
  const rand = seededRand(30401);

  ctx.fillStyle = '#E5C9A3';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#B8B8B8';
  bctx.fillRect(0, 0, size, size);

  const plankCols = 6;
  const plankW = size / plankCols;
  const palette = ['#E6CAA5', '#E1C39B', '#E9CFA9', '#DFBF96', '#E4C7A0', '#E8CCA6'];

  for (let col = 0; col < plankCols; col++) {
    const x0 = col * plankW;
    const jointY = Math.floor(((col * 173 + 64) % size));
    const segments: [number, number][] = [
      [0, jointY],
      [jointY, size],
    ];

    segments.forEach(([yStart, yEnd], segIdx) => {
      const baseColor = palette[(col + segIdx * 2) % palette.length];
      ctx.fillStyle = baseColor;
      ctx.fillRect(x0, yStart, plankW, yEnd - yStart);

      // Subtle warm wood grain fibers along plank length (Y)
      const fiberCount = 26;
      for (let f = 0; f < fiberCount; f++) {
        const fx = x0 + 2 + rand() * (plankW - 4);
        const alpha = 0.03 + rand() * 0.055;
        ctx.strokeStyle = rand() > 0.45 ? `rgba(162, 122, 76, ${alpha})` : `rgba(255, 245, 230, ${alpha})`;
        ctx.lineWidth = 0.8 + rand() * 1.4;
        ctx.beginPath();
        ctx.moveTo(fx, yStart);
        const wave = (rand() - 0.5) * 3.5;
        ctx.bezierCurveTo(
          fx + wave,
          yStart + (yEnd - yStart) * 0.33,
          fx - wave,
          yStart + (yEnd - yStart) * 0.66,
          fx + wave * 0.4,
          yEnd
        );
        ctx.stroke();

        bctx.strokeStyle = `rgba(155, 155, 155, ${alpha * 1.6})`;
        bctx.lineWidth = 1;
        bctx.beginPath();
        bctx.moveTo(fx, yStart);
        bctx.lineTo(fx, yEnd);
        bctx.stroke();
      }

      // Occasional soft oval cathedral grain ring
      if (rand() > 0.4) {
        const cx = x0 + plankW * (0.3 + rand() * 0.4);
        const cy = yStart + (yEnd - yStart) * (0.25 + rand() * 0.5);
        ctx.strokeStyle = 'rgba(165, 124, 78, 0.06)';
        ctx.lineWidth = 1.2;
        for (let r = 1; r <= 3; r++) {
          ctx.beginPath();
          ctx.ellipse(cx, cy, r * 6, r * 26, 0, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    });

    // Vertical plank V-groove bevel
    ctx.strokeStyle = 'rgba(138, 102, 65, 0.24)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x0 + 0.5, 0);
    ctx.lineTo(x0 + 0.5, size);
    ctx.stroke();

    bctx.strokeStyle = '#555555';
    bctx.lineWidth = 2;
    bctx.beginPath();
    bctx.moveTo(x0 + 0.5, 0);
    bctx.lineTo(x0 + 0.5, size);
    bctx.stroke();

    // Horizontal butt-joint seam
    ctx.strokeStyle = 'rgba(138, 102, 65, 0.22)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x0, jointY);
    ctx.lineTo(x0 + plankW, jointY);
    ctx.stroke();

    bctx.strokeStyle = '#5E5E5E';
    bctx.lineWidth = 1.8;
    bctx.beginPath();
    bctx.moveTo(x0, jointY);
    bctx.lineTo(x0 + plankW, jointY);
    bctx.stroke();
  }

  return {
    map: configureTexture(c, 3.6, 2.8, true),
    bump: configureTexture(bc, 3.6, 2.8, false),
  };
}

/** Soft matte cream Venetian/latex plaster (#F2ECE4) */
function buildCreamPlasterTextures(): { map: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const size = 256;
  const [c, ctx] = createCanvas(size, size);
  const [bc, bctx] = createCanvas(size, size);
  const rand = seededRand(30402);

  ctx.fillStyle = '#F2ECE4';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, size, size);

  // Soft cloudy trowel mottling
  for (let i = 0; i < 90; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 44;
    const bright = rand() > 0.5;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, bright ? 'rgba(255, 252, 247, 0.09)' : 'rgba(220, 208, 194, 0.08)');
    grad.addColorStop(1, 'rgba(242, 236, 228, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    const bGrad = bctx.createRadialGradient(x, y, 2, x, y, r);
    bGrad.addColorStop(0, bright ? 'rgba(155, 155, 155, 0.14)' : 'rgba(105, 105, 105, 0.14)');
    bGrad.addColorStop(1, 'rgba(128, 128, 128, 0)');
    bctx.fillStyle = bGrad;
    bctx.beginPath();
    bctx.arc(x, y, r, 0, Math.PI * 2);
    bctx.fill();
  }

  // Ultra-fine eggshell mineral speckle
  for (let i = 0; i < 650; i++) {
    const x = rand() * size;
    const y = rand() * size;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(185,172,158,0.05)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  return {
    map: configureTexture(c, 2, 2, true),
    bump: configureTexture(bc, 2, 2, false),
  };
}

/** Pale oak vertical wood slats (#DEC09A) + smooth pale oak millwork grain */
function buildOakSlatTextures(): {
  slatMap: THREE.CanvasTexture;
  slatBump: THREE.CanvasTexture;
  paleOakMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [c, ctx] = createCanvas(size, size);
  const [bc, bctx] = createCanvas(size, size);
  const [pc, pctx] = createCanvas(size, size);
  const rand = seededRand(30403);

  // Smooth pale oak for cabinets, loft fascia, shelves
  pctx.fillStyle = '#DEC09A';
  pctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 80; i++) {
    const x = rand() * size;
    pctx.strokeStyle = rand() > 0.5 ? 'rgba(165, 125, 80, 0.07)' : 'rgba(255, 245, 232, 0.08)';
    pctx.lineWidth = 1 + rand() * 2;
    pctx.beginPath();
    pctx.moveTo(x, 0);
    pctx.bezierCurveTo(x + (rand() - 0.5) * 6, size * 0.35, x - (rand() - 0.5) * 6, size * 0.7, x, size);
    pctx.stroke();
  }

  // Vertical wood slats with crisp shadow grooves
  const slatCount = 12;
  const step = size / slatCount;
  ctx.fillStyle = '#5F4632';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#181818';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < slatCount; i++) {
    const sx = i * step + step * 0.14;
    const sw = step * 0.72;
    const grad = ctx.createLinearGradient(sx, 0, sx + sw, 0);
    grad.addColorStop(0, '#CAA57C');
    grad.addColorStop(0.22, '#E2C59E');
    grad.addColorStop(0.75, '#DBBB92');
    grad.addColorStop(1, '#BE9970');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, size);

    // Subtle vertical fiber inside each slat
    ctx.strokeStyle = 'rgba(130, 95, 60, 0.12)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(sx + sw * (0.3 + rand() * 0.4), 0);
    ctx.lineTo(sx + sw * (0.3 + rand() * 0.4), size);
    ctx.stroke();

    bctx.fillStyle = '#E6E6E6';
    bctx.fillRect(sx, 0, sw, size);
  }

  return {
    slatMap: configureTexture(c, 1, 2, true),
    slatBump: configureTexture(bc, 1, 2, false),
    paleOakMap: configureTexture(pc, 1, 1, true),
  };
}

/** Light warm terrazzo & ceramic wet-zone tile textures for VBK Bathroom & Kitchen */
function buildTerrazzoTileTextures(): {
  floorMap: THREE.CanvasTexture;
  floorBump: THREE.CanvasTexture;
  wallMap: THREE.CanvasTexture;
} {
  const size = 256;
  const [c, ctx] = createCanvas(size, size);
  const [bc, bctx] = createCanvas(size, size);
  const [wc, wctx] = createCanvas(size, size);
  const rand = seededRand(30404);

  // Warm light cream terrazzo floor tile (2x2 tiles per repeat)
  ctx.fillStyle = '#EAE4DC';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#C8C8C8';
  bctx.fillRect(0, 0, size, size);

  const chipColors = ['#D6C8B8', '#C4B3A0', '#F5F1EB', '#B8A896', '#DFD5C8'];
  for (let i = 0; i < 240; i++) {
    const cx = rand() * size;
    const cy = rand() * size;
    const rx = 1.5 + rand() * 4.2;
    const ry = 1.2 + rand() * 3.4;
    ctx.fillStyle = chipColors[Math.floor(rand() * chipColors.length)];
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }

  // Subtle grout lines (2x2 grid)
  ctx.strokeStyle = 'rgba(176, 166, 155, 0.48)';
  ctx.lineWidth = 2;
  bctx.strokeStyle = '#484848';
  bctx.lineWidth = 2.5;
  for (const pos of [0, size / 2]) {
    ctx.beginPath();
    ctx.moveTo(pos, 0);
    ctx.lineTo(pos, size);
    ctx.moveTo(0, pos);
    ctx.lineTo(size, pos);
    ctx.stroke();

    bctx.beginPath();
    bctx.moveTo(pos, 0);
    bctx.lineTo(pos, size);
    bctx.moveTo(0, pos);
    bctx.lineTo(size, pos);
    bctx.stroke();
  }

  // Ceramic wall tile for kitchen/bathroom (large format warm cream 300x600 feel)
  wctx.fillStyle = '#F3EFE9';
  wctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 40; i++) {
    const x = rand() * size;
    const y = rand() * size;
    wctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(218,208,196,0.1)';
    wctx.fillRect(x, y, 24 + rand() * 30, 8 + rand() * 16);
  }
  wctx.strokeStyle = 'rgba(195, 186, 176, 0.45)';
  wctx.lineWidth = 1.5;
  for (let row = 0; row < 4; row++) {
    const y = (row * size) / 4;
    wctx.beginPath();
    wctx.moveTo(0, y);
    wctx.lineTo(size, y);
    wctx.stroke();
  }
  for (let col = 0; col < 2; col++) {
    const x = (col * size) / 2;
    wctx.beginPath();
    wctx.moveTo(x, 0);
    wctx.lineTo(x, size);
    wctx.stroke();
  }

  return {
    floorMap: configureTexture(c, 3, 3, true),
    floorBump: configureTexture(bc, 3, 3, false),
    wallMap: configureTexture(wc, 2.5, 2.5, true),
  };
}

/** White marble with soft grey veins running diagonally */
function buildMarbleTexture(): THREE.CanvasTexture {
  const size = 512;
  const [canvas, ctx] = createCanvas(size, size);
  const rand = seededRand(1804);
  ctx.fillStyle = '#F8F7F5';
  ctx.fillRect(0, 0, size, size);
  for (let i = 0; i < 16; i++) {
    const main = i % 4 === 0;
    let x = rand() * size * 1.6 - size * 0.5;
    let y = -10;
    ctx.beginPath();
    ctx.moveTo(x, y);
    while (y < size + 10) {
      x += 10 + rand() * 26 - (rand() > 0.8 ? 30 : 0);
      y += 14 + rand() * 24;
      ctx.lineTo(x, y);
    }
    // A wide faint pass under a thin one gives the vein its soft edge
    ctx.strokeStyle = main ? 'rgba(150, 148, 146, 0.12)' : 'rgba(165, 162, 158, 0.07)';
    ctx.lineWidth = main ? 14 : 8;
    ctx.stroke();
    ctx.strokeStyle = main ? 'rgba(128, 126, 125, 0.42)' : 'rgba(150, 147, 144, 0.25)';
    ctx.lineWidth = main ? 1.8 : 1;
    ctx.stroke();
  }
  return configureTexture(canvas, 1, 1);
}

/** Reeded (fluted) glass vertical stripe alpha & bump textures */
function buildReededGlassTextures(): { alpha: THREE.CanvasTexture; bump: THREE.CanvasTexture } {
  const w = 256;
  const h = 64;
  const [ac, actx] = createCanvas(w, h);
  const [bc, bctx] = createCanvas(w, h);

  const flutes = 28;
  const fw = w / flutes;
  for (let i = 0; i < flutes; i++) {
    const x0 = i * fw;
    // Soft sinusoidal flute profile
    const aGrad = actx.createLinearGradient(x0, 0, x0 + fw, 0);
    aGrad.addColorStop(0, '#5A5A5A');
    aGrad.addColorStop(0.25, '#A6A6A6');
    aGrad.addColorStop(0.5, '#D2D2D2');
    aGrad.addColorStop(0.75, '#969696');
    aGrad.addColorStop(1, '#5A5A5A');
    actx.fillStyle = aGrad;
    actx.fillRect(x0, 0, fw + 0.5, h);

    const bGrad = bctx.createLinearGradient(x0, 0, x0 + fw, 0);
    bGrad.addColorStop(0, '#202020');
    bGrad.addColorStop(0.5, '#F5F5F5');
    bGrad.addColorStop(1, '#202020');
    bctx.fillStyle = bGrad;
    bctx.fillRect(x0, 0, fw + 0.5, h);
  }

  return {
    alpha: configureTexture(ac, 2, 1, false),
    bump: configureTexture(bc, 2, 1, false),
  };
}

/** Minimalist warm cream/ochre/terracotta geometric art canvases matching reference renders */
function buildArtTextures(): {
  loftArt: THREE.CanvasTexture;
  livingLeft: THREE.CanvasTexture;
  livingRight: THREE.CanvasTexture;
} {
  // 1. Loft bed framed artwork (matches image.png: warm cream canvas, espresso horizon bar, ochre dome & abstract figures)
  const [lc, lctx] = createCanvas(256, 180);
  lctx.fillStyle = '#F5EFE6';
  lctx.fillRect(0, 0, 256, 180);
  // Warm espresso ground bar
  lctx.fillStyle = '#5A3820';
  lctx.fillRect(22, 134, 212, 24);
  // Ochre warm hill / dome on right
  lctx.fillStyle = '#D6A154';
  lctx.beginPath();
  lctx.arc(174, 134, 40, Math.PI, 0);
  lctx.fill();
  // Dark dot window on dome
  lctx.fillStyle = '#3B2618';
  lctx.beginPath();
  lctx.arc(172, 120, 7, 0, Math.PI * 2);
  lctx.fill();
  // Warm beige abstract blocks on left
  lctx.fillStyle = '#C9B193';
  lctx.fillRect(46, 56, 36, 78);
  lctx.fillStyle = '#9D6234';
  lctx.fillRect(58, 42, 24, 26);
  lctx.fillStyle = '#3D2719';
  lctx.fillRect(66, 82, 12, 22);
  lctx.fillStyle = '#E6D6C0';
  lctx.fillRect(92, 92, 28, 42);

  // 2. Living room south wall art left (minimalist cream & greige bauhaus curve)
  const [c1, ctx1] = createCanvas(256, 340);
  ctx1.fillStyle = '#F4EFE8';
  ctx1.fillRect(0, 0, 256, 340);
  ctx1.fillStyle = '#E3D8CA';
  ctx1.beginPath();
  ctx1.roundRect(72, 52, 118, 188, 56);
  ctx1.fill();
  ctx1.strokeStyle = '#6E5B4B';
  ctx1.lineWidth = 4;
  ctx1.beginPath();
  ctx1.moveTo(56, 290);
  ctx1.quadraticCurveTo(64, 190, 148, 178);
  ctx1.stroke();
  ctx1.fillStyle = '#C8A57E';
  ctx1.fillRect(168, 222, 42, 54);

  // 3. Living room south wall art right (warm cream & terracotta arch)
  const [c2, ctx2] = createCanvas(256, 340);
  ctx2.fillStyle = '#F3ECE2';
  ctx2.fillRect(0, 0, 256, 340);
  ctx2.fillStyle = '#DFD0BC';
  ctx2.beginPath();
  ctx2.arc(128, 145, 76, 0, Math.PI * 2);
  ctx2.fill();
  ctx2.fillStyle = '#9E6139';
  ctx2.beginPath();
  ctx2.roundRect(78, 188, 100, 96, 12);
  ctx2.fill();
  ctx2.strokeStyle = '#F5EFE6';
  ctx2.lineWidth = 3;
  ctx2.beginPath();
  ctx2.arc(128, 188, 46, Math.PI, 0);
  ctx2.stroke();

  const mkArt = (canvas: HTMLCanvasElement) => {
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  };

  return {
    loftArt: mkArt(lc),
    livingLeft: mkArt(c1),
    livingRight: mkArt(c2),
  };
}

export function getArchitectureTextures(): ArchitectureTextures {
  if (cachedTextures) return cachedTextures;

  const oakFloor = buildOakFloorTextures();
  const plaster = buildCreamPlasterTextures();
  const oakSlats = buildOakSlatTextures();
  const terrazzo = buildTerrazzoTileTextures();
  const reeded = buildReededGlassTextures();
  const art = buildArtTextures();

  cachedTextures = {
    oakFloorMap: oakFloor.map,
    oakFloorBump: oakFloor.bump,
    creamPlasterMap: plaster.map,
    creamPlasterBump: plaster.bump,
    oakSlatMap: oakSlats.slatMap,
    oakSlatBump: oakSlats.slatBump,
    paleOakMap: oakSlats.paleOakMap,
    terrazzoTileMap: terrazzo.floorMap,
    terrazzoTileBump: terrazzo.floorBump,
    kitchenWallTileMap: terrazzo.wallMap,
    marbleMap: buildMarbleTexture(),
    reededGlassAlpha: reeded.alpha,
    reededGlassBump: reeded.bump,
    loftArtMap: art.loftArt,
    livingArtLeftMap: art.livingLeft,
    livingArtRightMap: art.livingRight,
  };
  return cachedTextures;
}

export function useArchitectureTextures(): ArchitectureTextures {
  return useMemo(() => getArchitectureTextures(), []);
}
