import React, { useMemo } from 'react';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { BATH, BATH_DOOR, MIRROR_CABINET, SHOWER, TOILET, VANITY } from '../../data/bathroom';
import { FRAMING_PLAN } from '../../data/plan';
import { useArchitectureTextures } from './materials';
import { WallMaterial } from './WallMaterial';
import { WallMirror } from './WallMirror';

const TILE_T = 0.008;
const CHAMPAGNE = '#C8B296';
const CERAMIC = '#FAF8F4';

const Champagne: React.FC = () => <meshStandardMaterial color={CHAMPAGNE} roughness={0.26} metalness={0.76} />;

/** A box given by its limits instead of its centre and size */
const Block: React.FC<{
  x: readonly [number, number];
  y: readonly [number, number];
  z: readonly [number, number];
  shadows?: boolean;
  children: React.ReactNode;
}> = ({ x, y, z, shadows = false, children }) => (
  <mesh
    position={[(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2]}
    castShadow={shadows}
    receiveShadow
  >
    <boxGeometry args={[x[1] - x[0], y[1] - y[0], z[1] - z[0]]} />
    {children}
  </mesh>
);

/** Tiles on the inside of the bathroom walls, left open where window W4 and the door are */
const BathTiles: React.FC = () => {
  const height = FRAMING_PLAN.netCeilingHeightM;
  const w4 = FRAMING_PLAN.windows.find((w) => w.id === 'W4')!;
  const [left, right] = [w4.start[0], w4.end[0]];
  const head = w4.sillHeight + w4.height;
  /** [x from, x to, y from, y to] on the north wall */
  const north = [
    [left, right, 0, w4.sillHeight],
    [left, right, head, height],
    [right, BATH.maxX, 0, height],
  ];
  /** [z from, z to, y from, y to] on the east wall */
  const east = [
    [BATH.minZ, BATH_DOOR.minZ, 0, height],
    [BATH_DOOR.minZ, BATH_DOOR.maxZ, BATH_DOOR.topY, height],
    [BATH_DOOR.maxZ, BATH.maxZ, 0, height],
  ];
  return (
    <group name="bath-wall-tiles">
      <Block x={[BATH.minX - TILE_T, BATH.minX]} y={[0, height]} z={[BATH.minZ, BATH.maxZ]}>
        <WallMaterial tiled />
      </Block>
      {north.map(([x0, x1, y0, y1], i) => (
        <Block key={`n${i}`} x={[x0, x1]} y={[y0, y1]} z={[BATH.minZ - TILE_T, BATH.minZ]}>
          <WallMaterial tiled />
        </Block>
      ))}
      {east.map(([z0, z1, y0, y1], i) => (
        <Block key={`e${i}`} x={[BATH.maxX, BATH.maxX + TILE_T]} y={[y0, y1]} z={[z0, z1]}>
          <WallMaterial tiled />
        </Block>
      ))}
      <Block x={[BATH.minX, BATH.maxX]} y={[0, height]} z={[BATH.maxZ, BATH.maxZ + TILE_T]}>
        <WallMaterial tiled />
      </Block>
    </group>
  );
};

/** Raised shower floor behind a water stop and a straight glass screen: one fixed panel, one that slides */
const Shower: React.FC = () => {
  const { terrazzoTileMap } = useArchitectureTextures();
  const { screenZ, floorY, curbTopY, glassTopY, fixedToX } = SHOWER;
  const slideZ = screenZ - 0.022;
  const panels = [
    { x: [BATH.minX, fixedToX], z: screenZ },
    { x: [fixedToX - 0.05, BATH.maxX - 0.012], z: slideZ },
  ] as const;
  const riserX = BATH.maxX - 0.035;
  const headX = BATH.maxX - 0.32;
  const headY = floorY + 2.1;
  const midZ = (BATH.minZ + screenZ) / 2;
  // Tiles of the same size as on the rest of the floor, which repeats 3 times over 1.47 x 2 m
  const floorMap = useMemo(() => {
    const map = terrazzoTileMap.clone();
    map.repeat.set(((BATH.maxX - BATH.minX) * 3) / 1.47, ((screenZ - BATH.minZ) * 3) / 2);
    return map;
  }, [terrazzoTileMap, screenZ]);
  return (
    <group name="bath-shower">
      <Block x={[BATH.minX, BATH.maxX]} y={[0, floorY]} z={[BATH.minZ, screenZ - 0.045]}>
        <meshStandardMaterial map={floorMap} color="#F2ECE4" roughness={0.5} />
      </Block>
      <Block x={[BATH.minX, BATH.maxX]} y={[0, curbTopY]} z={[screenZ - 0.045, screenZ + 0.02]} shadows>
        <meshStandardMaterial color="#DDD6CC" roughness={0.45} />
      </Block>
      {panels.map(({ x, z }) => (
        <mesh key={z} position={[(x[0] + x[1]) / 2, (curbTopY + glassTopY) / 2, z]} userData={{ showerGlass: true }}>
          <boxGeometry args={[x[1] - x[0], glassTopY - curbTopY, 0.01]} />
          <meshPhysicalMaterial
            color="#F4F8F7"
            transparent
            opacity={0.26}
            roughness={0.06}
            metalness={0.05}
            depthWrite={false}
          />
        </mesh>
      ))}
      <Block x={[BATH.minX, BATH.maxX]} y={[glassTopY - 0.005, glassTopY + 0.03]} z={[screenZ - 0.034, screenZ + 0.012]}>
        <Champagne />
      </Block>
      {/* Pull of the sliding panel, on both faces */}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[BATH.maxX - 0.08, 1.1, slideZ + s * 0.013]}>
          <boxGeometry args={[0.018, 0.36, 0.016]} />
          <Champagne />
        </mesh>
      ))}
      {/* Floor drain, riser, arm, rain head and mixer */}
      <Block x={[headX - 0.31, headX + 0.24]} y={[floorY, floorY + 0.004]} z={[0.05, 0.12]}>
        <meshStandardMaterial color="#B4AFA8" roughness={0.3} metalness={0.75} />
      </Block>
      <mesh position={[riserX, (1.1 + headY) / 2, midZ]}>
        <cylinderGeometry args={[0.01, 0.01, headY - 1.1, 10]} />
        <Champagne />
      </mesh>
      <mesh position={[(riserX + headX) / 2, headY, midZ]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.01, 0.01, riserX - headX, 10]} />
        <Champagne />
      </mesh>
      <mesh position={[headX, headY - 0.03, midZ]}>
        <cylinderGeometry args={[0.11, 0.11, 0.016, 24]} />
        <Champagne />
      </mesh>
      <mesh position={[riserX, 1.1, midZ]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.022, 0.022, 0.26, 14]} />
        <Champagne />
      </mesh>
    </group>
  );
};

/** Close-coupled toilet; local +Z is its front */
const Toilet: React.FC = () => (
  <group name="bath-toilet" position={[BATH.minX + TOILET.depth / 2, 0, TOILET.z]} rotation={[0, Math.PI / 2, 0]}>
    <RoundedBox args={[0.37, 0.78, 0.17]} radius={0.025} smoothness={3} position={[0, 0.39, -0.213]} castShadow>
      <meshStandardMaterial color="#F8F6F2" roughness={0.18} />
    </RoundedBox>
    <RoundedBox args={[0.35, 0.4, 0.45]} radius={0.08} smoothness={3} position={[0, 0.2, 0.075]} castShadow receiveShadow>
      <meshStandardMaterial color="#F9F7F3" roughness={0.16} />
    </RoundedBox>
    <RoundedBox args={[0.34, 0.032, 0.42]} radius={0.016} smoothness={2} position={[0, 0.415, 0.08]}>
      <meshStandardMaterial color="#FCFAF7" roughness={0.2} />
    </RoundedBox>
    <mesh position={[0, 0.785, -0.213]}>
      <cylinderGeometry args={[0.028, 0.028, 0.01, 14]} />
      <Champagne />
    </mesh>
  </group>
);

/** Half section of the basin, from the drain out, over the rim and back under the foot */
const BASIN_PROFILE = (
  [
    [0, 0.016],
    [0.09, 0.02],
    [0.135, 0.05],
    [0.15, 0.115],
    [0.155, 0.12],
    [0.16, 0.115],
    [0.146, 0.04],
    [0.105, 0],
    [0, 0],
  ] as const
).map(([r, y]) => new THREE.Vector2(r, y));

/** The unit seen from above (X, Z), with its front and open ends set back by `inset` */
function vanityOutline(inset: number): THREE.Shape {
  const { minX, stepX, maxX, backZ, depth, shallowDepth, doorCornerR, stepCornerR } = VANITY;
  const frontZ = backZ - depth + inset;
  const shallowZ = backZ - shallowDepth + inset;
  const shape = new THREE.Shape();
  shape.moveTo(minX, backZ);
  shape.lineTo(minX, frontZ);
  const roundedCorner = (x: number, z: number, r: number) =>
    shape.absarc(x - r, z + r, r, -Math.PI / 2, 0, false);
  roundedCorner(stepX - inset, frontZ, stepCornerR - inset);
  shape.lineTo(stepX - inset, shallowZ);
  roundedCorner(maxX - inset, shallowZ, doorCornerR - inset);
  shape.lineTo(maxX - inset, backZ);
  return shape;
}

const VANITY_OUTLINES = { slab: vanityOutline(0), fronts: vanityOutline(0.012), carcass: vanityOutline(0.03) };

/** A level slice of the unit between two heights */
const VanitySlice: React.FC<{
  outline: THREE.Shape;
  y: readonly [number, number];
  children: React.ReactNode;
}> = ({ outline, y, children }) => (
  <mesh position={[0, y[1], 0]} rotation={[Math.PI / 2, 0, 0]} castShadow receiveShadow>
    <extrudeGeometry args={[outline, { depth: y[1] - y[0], bevelEnabled: false, curveSegments: 24 }]} />
    {children}
  </mesh>
);

/** Basin unit hung on the south wall, with one marble top over both depths */
const Vanity: React.FC = () => {
  const { marbleMap } = useArchitectureTextures();
  const { minX, stepX, backZ, depth, bottomY, slabT, topY, basinX } = VANITY;
  const cream = FRAMING_PLAN.stylePalette.cabinetCreamHex;
  const bodyTop = topY - slabT;
  const frontZ = backZ - depth;
  const midX = (minX + stepX) / 2;
  return (
    <group name="bath-vanity">
      {/* Fronts stop short of the top: the shadow gap is for opening them */}
      <VanitySlice outline={VANITY_OUTLINES.carcass} y={[bottomY + 0.002, bodyTop]}>
        <meshStandardMaterial color="#CFC4B4" roughness={0.6} />
      </VanitySlice>
      <VanitySlice outline={VANITY_OUTLINES.fronts} y={[bottomY, bodyTop - 0.018]}>
        <meshStandardMaterial color={cream} roughness={0.4} />
      </VanitySlice>
      {/* Gap between the two doors of the deep part */}
      <Block x={[midX - 0.002, midX + 0.002]} y={[bottomY, bodyTop - 0.018]} z={[frontZ + 0.011, frontZ + 0.02]}>
        <meshStandardMaterial color="#B9AE9F" roughness={0.75} />
      </Block>
      <VanitySlice outline={VANITY_OUTLINES.slab} y={[bodyTop, topY]}>
        <meshStandardMaterial map={marbleMap} color="#FFFFFF" roughness={0.16} metalness={0.03} />
      </VanitySlice>

      {/* Vessel basin, tap behind it */}
      <mesh position={[basinX, topY, frontZ + 0.18]} scale={[1.4, 1, 1]} castShadow receiveShadow>
        <latheGeometry args={[BASIN_PROFILE, 40]} />
        <meshStandardMaterial color={CERAMIC} roughness={0.16} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[basinX, topY + 0.02, frontZ + 0.18]}>
        <cylinderGeometry args={[0.022, 0.022, 0.006, 18]} />
        <Champagne />
      </mesh>
      <mesh position={[basinX, topY + 0.125, backZ - 0.032]}>
        <cylinderGeometry args={[0.012, 0.015, 0.25, 14]} />
        <Champagne />
      </mesh>
      <mesh position={[basinX, topY + 0.24, backZ - 0.092]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.01, 0.01, 0.14, 12]} />
        <Champagne />
      </mesh>
      <mesh position={[basinX + 0.04, topY + 0.13, backZ - 0.032]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.007, 0.007, 0.07, 10]} />
        <Champagne />
      </mesh>

    </group>
  );
};

/** Two mirror doors on a shallow cabinet, with a light strip under it */
const MirrorCabinet: React.FC<{ ledIntensity: number }> = ({ ledIntensity }) => {
  const { minX, maxX, depth, bottomY, topY } = MIRROR_CABINET;
  const backZ = BATH.maxZ;
  const frontZ = backZ - depth;
  const midX = (minX + maxX) / 2;
  return (
    <group name="bath-mirror-cabinet">
      <Block x={[minX, maxX]} y={[bottomY, topY]} z={[frontZ + 0.004, backZ]} shadows>
        <meshStandardMaterial color={FRAMING_PLAN.stylePalette.cabinetCreamHex} roughness={0.4} />
      </Block>
      {/* Slim metal edge, so that the mirror stands out from the tiles it reflects */}
      <Block x={[minX, maxX]} y={[bottomY, topY]} z={[frontZ + 0.001, frontZ + 0.004]}>
        <Champagne />
      </Block>
      <group position={[midX, (bottomY + topY) / 2, frontZ]} rotation={[0, Math.PI, 0]}>
        <WallMirror width={maxX - minX - 0.014} height={topY - bottomY - 0.014} />
      </group>
      {/* Gap between the doors */}
      <Block x={[midX - 0.0015, midX + 0.0015]} y={[bottomY, topY]} z={[frontZ - 0.001, frontZ + 0.002]}>
        <meshStandardMaterial color="#8F8A83" roughness={0.6} />
      </Block>
      <Block x={[minX + 0.03, maxX - 0.03]} y={[bottomY - 0.008, bottomY]} z={[backZ - 0.045, backZ - 0.03]}>
        <meshStandardMaterial
          color="#FFF3D9"
          emissive="#FFDC9F"
          emissiveIntensity={ledIntensity * 1.2}
          toneMapped={false}
        />
      </Block>
    </group>
  );
};

export const BathroomFittings: React.FC<{ ledIntensity: number }> = ({ ledIntensity }) => (
  <>
    <BathTiles />
    <Shower />
    <Toilet />
    <Vanity />
    <MirrorCabinet ledIntensity={ledIntensity} />
  </>
);
