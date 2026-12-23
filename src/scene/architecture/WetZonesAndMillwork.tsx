import React, { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { RoundedBox } from '@react-three/drei';
import * as THREE from 'three';
import { FRAMING_PLAN, SURVEY, useModelStore } from '../../store/useModelStore';
import { useArchitectureTextures } from './materials';
import { clickIsForFurniture, WallMaterial } from './WallMaterial';

const BATH = { minX: 2.965, maxX: 4.425, minZ: 0.005, maxZ: 1.995 };
const TILE_T = 0.008;

/** Tiles on the inside of the bathroom walls, left open where window W4 is */
const BathTiles: React.FC = () => {
  const height = FRAMING_PLAN.netCeilingHeightM;
  const w4 = FRAMING_PLAN.windows.find((w) => w.id === 'W4')!;
  const [left, right] = [w4.start[0], w4.end[0]];
  const head = w4.sillHeight + w4.height;
  const width = BATH.maxX - BATH.minX;
  const midZ = (BATH.minZ + BATH.maxZ) / 2;
  /** [x from, x to, y from, y to] on the north wall */
  const north = [
    [left, right, 0, w4.sillHeight],
    [left, right, head, height],
    [right, BATH.maxX, 0, height],
  ];
  return (
    <group name="bath-wall-tiles">
      <mesh position={[BATH.minX, height / 2, midZ]} receiveShadow>
        <boxGeometry args={[TILE_T, height, BATH.maxZ - BATH.minZ]} />
        <WallMaterial tiled />
      </mesh>
      {north.map(([x0, x1, y0, y1], i) => (
        <mesh key={i} position={[(x0 + x1) / 2, (y0 + y1) / 2, 0.008]} receiveShadow>
          <boxGeometry args={[x1 - x0, y1 - y0, TILE_T]} />
          <WallMaterial tiled />
        </mesh>
      ))}
      <mesh position={[BATH.minX + width / 2, height / 2, BATH.maxZ - 0.003]} receiveShadow>
        <boxGeometry args={[width, height, TILE_T]} />
        <WallMaterial tiled />
      </mesh>
    </group>
  );
};

/** Outline of the shower on the official plan: NE corner of the bathroom, with one corner cut off */
const SHOWER_OUTLINE = [
  [3.614, 0.012],
  [3.614, 0.615],
  [3.88, 0.89],
  [4.421, 0.89],
] as const;
const SHOWER_GLASS_H = 2.08;

/** Glass shower cubicle, with the rain shower on the east wall */
const ShowerCubicle: React.FC = () => (
  <group name="bath-shower-cubicle">
    {SHOWER_OUTLINE.slice(1).map(([x1, z1], i) => {
      const [x0, z0] = SHOWER_OUTLINE[i];
      const length = Math.hypot(x1 - x0, z1 - z0);
      return (
        <group
          key={i}
          position={[(x0 + x1) / 2, 0, (z0 + z1) / 2]}
          rotation={[0, -Math.atan2(z1 - z0, x1 - x0), 0]}
        >
          <mesh position={[0, 0.025, 0]} receiveShadow>
            <boxGeometry args={[length + 0.015, 0.05, 0.045]} />
            <meshStandardMaterial color="#DDD6CC" roughness={0.45} />
          </mesh>
          <mesh position={[0, 0.05 + SHOWER_GLASS_H / 2, 0]} userData={{ showerGlass: true }}>
            <boxGeometry args={[length - 0.01, SHOWER_GLASS_H, 0.012]} />
            <meshPhysicalMaterial
              color="#F4F8F7"
              transparent
              opacity={0.28}
              roughness={0.06}
              metalness={0.05}
              depthWrite={false}
            />
          </mesh>
          <mesh position={[0, 0.06 + SHOWER_GLASS_H, 0]}>
            <boxGeometry args={[length + 0.008, 0.018, 0.02]} />
            <meshStandardMaterial color="#C8B296" roughness={0.28} metalness={0.72} />
          </mesh>
          {/* The cut corner is the door */}
          {i === 1 && (
            <mesh position={[length / 2 - 0.06, 1.05, 0.02]}>
              <boxGeometry args={[0.014, 0.3, 0.018]} />
              <meshStandardMaterial color="#C8B296" roughness={0.25} metalness={0.78} />
            </mesh>
          )}
        </group>
      );
    })}
    {/* Floor drain, riser, arm and shower head */}
    <mesh position={[4.24, 0.008, 0.45]}>
      <boxGeometry args={[0.07, 0.006, 0.62]} />
      <meshStandardMaterial color="#B4AFA8" roughness={0.3} metalness={0.75} />
    </mesh>
    {(
      [
        { at: [4.39, 1.56, 0.44], args: [0.01, 0.01, 1.15, 10], turn: 0 },
        { at: [4.24, 2.12, 0.44], args: [0.01, 0.01, 0.3, 10], turn: Math.PI / 2 },
        { at: [4.12, 2.09, 0.44], args: [0.11, 0.11, 0.016, 20], turn: 0 },
      ] as const
    ).map(({ at, args, turn }, i) => (
      <mesh key={i} position={[at[0], at[1], at[2]]} rotation={[0, 0, turn]}>
        <cylinderGeometry args={[args[0], args[1], args[2], args[3]]} />
        <meshStandardMaterial color="#C8B296" roughness={0.25} metalness={0.78} />
      </mesh>
    ))}
  </group>
);

export const WetZonesAndMillwork: React.FC = () => {
  const cameraMode = useModelStore((s) => s.cameraMode);
  const showCutawayWalls = useModelStore((s) => s.showCutawayWalls);
  const lightingPreset = useModelStore((s) => s.lightingPreset);
  const notifyLockedElement = useModelStore((s) => s.notifyLockedElement);

  const southArtRef = useRef<THREE.Group>(null);
  const textures = useArchitectureTextures();
  const showCeiling = cameraMode === 'fp';

  // Hide south living-room wall art dynamically whenever South outer wall is cut away in 3D
  useFrame(({ camera }) => {
    if (!southArtRef.current) return;
    if (cameraMode === '2d') {
      southArtRef.current.visible = false;
      return;
    }
    if (cameraMode === 'fp' || !showCutawayWalls) {
      southArtRef.current.visible = true;
      return;
    }
    const dx = camera.position.x - 3.08;
    const dz = camera.position.z - 1.95;
    const dist = Math.hypot(dx, dz) || 1;
    const southDot = dz / dist;
    // South wall is cut away when camera is on the south side (southDot > 0.18)
    southArtRef.current.visible = southDot <= 0.18;
  });

  const ledIntensity =
    lightingPreset === 'warm-evening' ? 2.45 : lightingPreset === 'morning' ? 0.95 : 1.35;
  const cabCream = FRAMING_PLAN.stylePalette.cabinetCreamHex;

  return (
    <group name="wet-zones-and-millwork">
      {/* ===================================================================== */}
      {/* 2. CONCRETE VBK ENCLOSED KITCHEN (X: 4.49..6.165, Z: -1.375..0.69)    */}
      {/*    Swapped layout: Induction Hob+Hood (North), Sink+Faucet (East),    */}
      {/*    Front-Loading Washer to RIGHT of sink under extended countertop    */}
      {/*    & full-wall upper hanging cabinets + 3000K LED, Fridge in NE       */}
      {/* ===================================================================== */}
      <group
        name="vbk-kitchen-interior"
        onClick={(e) => {
          if (useModelStore.getState().measureMode || clickIsForFurniture(e)) return;
          e.stopPropagation();
          notifyLockedElement(
            'VBK_KITCHEN',
            '梗廚預製濕區 (Concrete VBK 1.675×2.065m)',
            '廚房為預製混凝土 VBK 梗廚，水電喉管及防火結構均固定於原位。'
          );
        }}
      >
        {/* --- NORTH RUN (X: 4.50..5.57, Z: -1.37..-0.80): Induction Hob + Range Hood --- */}
        <mesh position={[5.035, 0.425, -1.085]} castShadow receiveShadow>
          <boxGeometry args={[1.07, 0.85, 0.57]} />
          <meshStandardMaterial color={cabCream} roughness={0.4} />
        </mesh>
        {/* North recessed toe-kick */}
        <mesh position={[5.035, 0.04, -0.81]}>
          <boxGeometry args={[1.06, 0.08, 0.04]} />
          <meshStandardMaterial color="#8E8174" roughness={0.65} />
        </mesh>
        {/* North quartz countertop (Y = 0.85..0.886) */}
        <mesh position={[5.035, 0.868, -1.08]} castShadow receiveShadow>
          <boxGeometry args={[1.08, 0.036, 0.59]} />
          <meshStandardMaterial color="#F7F4EE" roughness={0.22} metalness={0.04} />
        </mesh>

        {/* Swapped Flush Black-Glass 2-Zone Induction Hob on North Counter (X = 5.02, Z = -1.08) */}
        <group position={[5.02, 0.888, -1.08]}>
          <mesh>
            <boxGeometry args={[0.62, 0.008, 0.42]} />
            <meshStandardMaterial color="#1B1B1D" roughness={0.12} metalness={0.35} />
          </mesh>
          {[-0.15, 0.15].map((xb, i) => (
            <mesh key={i} position={[xb, 0.005, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <ringGeometry args={[0.075, 0.088, 24]} />
              <meshBasicMaterial color="#66666A" />
            </mesh>
          ))}
        </group>

        {/* North Upper Hanging Wall Cabinets extending flush to West wall + Range Hood */}
        <mesh position={[5.035, 2.03, -1.19]} castShadow>
          <boxGeometry args={[1.07, 0.94, 0.35]} />
          <meshStandardMaterial color={cabCream} roughness={0.4} />
        </mesh>
        {/* Sleek matte-cream range hood visor above North induction hob */}
        <mesh position={[5.02, 1.53, -1.14]}>
          <boxGeometry args={[0.68, 0.06, 0.46]} />
          <meshStandardMaterial color="#E9E3DA" roughness={0.35} metalness={0.2} />
        </mesh>
        {/* North 3000K under-cabinet task LED */}
        <mesh position={[5.035, 1.552, -1.04]}>
          <boxGeometry args={[1.02, 0.01, 0.014]} />
          <meshStandardMaterial
            color="#FFF4DE"
            emissive="#FFDFAC"
            emissiveIntensity={ledIntensity}
            toneMapped={false}
          />
        </mesh>

        {/* --- NORTH-EAST CORNER (X: 5.58..6.15, Z: -1.36..-0.80): fridge alcove. The fridge itself is
             movable furniture (`inst-kitchen-fridge`); only the bridge cabinet above is fixed --- */}
        <group position={[5.865, 0, -1.08]}>
          {/* Seamless overhead cream bridge cabinet above fridge (Y = 1.86..2.50) */}
          <mesh position={[0, 2.18, 0]} castShadow>
            <boxGeometry args={[0.57, 0.64, 0.56]} />
            <meshStandardMaterial color={cabCream} roughness={0.4} />
          </mesh>
        </group>

        {/* --- EAST RUN (X: 5.58..6.15, Z: -0.79..0.685 — ALL THE WAY TO SOUTH WALL EDGE) --- */}
        {/* Sink Base Cabinet (Z = -0.79..0.02, leaving floor cavity Z = 0.02..0.635 for washing machine!) */}
        <mesh position={[5.87, 0.425, -0.385]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.85, 0.81]} />
          <meshStandardMaterial color={cabCream} roughness={0.4} />
        </mesh>
        {/* East sink base toe-kick */}
        <mesh position={[5.605, 0.04, -0.385]}>
          <boxGeometry args={[0.04, 0.08, 0.8]} />
          <meshStandardMaterial color="#8E8174" roughness={0.65} />
        </mesh>
        {/* Slim cream filler cheek between washing machine and south wall edge (Z = 0.635..0.685) */}
        <mesh position={[5.87, 0.425, 0.66]} castShadow receiveShadow>
          <boxGeometry args={[0.56, 0.85, 0.05]} />
          <meshStandardMaterial color={cabCream} roughness={0.4} />
        </mesh>

        {/* Swapped Undermount Stainless Kitchen Sink + Gooseneck Faucet on East Counter (X = 5.86, Z = -0.40) */}
        <group position={[5.86, 0.887, -0.4]}>
          <mesh position={[0, -0.004, 0]}>
            <boxGeometry args={[0.4, 0.012, 0.56]} />
            <meshStandardMaterial color="#A8A6A1" roughness={0.28} metalness={0.78} />
          </mesh>
          <mesh position={[0, 0.002, 0]}>
            <boxGeometry args={[0.34, 0.006, 0.5]} />
            <meshStandardMaterial color="#7C7A76" roughness={0.32} metalness={0.72} />
          </mesh>
          {/* Brushed-champagne gooseneck faucet mounted on east wall side (+X) curving toward -X */}
          <mesh position={[0.21, 0.14, 0]}>
            <cylinderGeometry args={[0.012, 0.014, 0.28, 12]} />
            <meshStandardMaterial color="#C8B296" roughness={0.25} metalness={0.78} />
          </mesh>
          <mesh position={[0.14, 0.27, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.011, 0.011, 0.14, 12]} />
            <meshStandardMaterial color="#C8B296" roughness={0.25} metalness={0.78} />
          </mesh>
        </group>

        {/* Front-Loading Washing Machine (600×550×850 mm) on floor directly to the RIGHT of Sink (+Z: 0.03..0.63) */}
        <group name="kitchen-front-loading-washer" position={[5.875, 0, 0.33]}>
          {/* Matte-white washer body sitting cleanly on floor beneath continuous quartz countertop */}
          <RoundedBox args={[0.545, 0.84, 0.595]} radius={0.014} smoothness={2} position={[0, 0.42, 0]} castShadow receiveShadow>
            <meshStandardMaterial color="#F6F5F2" roughness={0.26} metalness={0.08} />
          </RoundedBox>
          {/* Upper control fascia panel facing -X into kitchen */}
          <mesh position={[-0.274, 0.77, 0]}>
            <boxGeometry args={[0.006, 0.12, 0.575]} />
            <meshStandardMaterial color="#ECEAE5" roughness={0.3} />
          </mesh>
          {/* Pull-out detergent dispenser drawer (left side of fascia, toward sink -Z) */}
          <mesh position={[-0.278, 0.77, -0.18]}>
            <boxGeometry args={[0.008, 0.092, 0.165]} />
            <meshStandardMaterial color="#F9F8F5" roughness={0.28} />
          </mesh>
          {/* Central chrome program selector dial */}
          <mesh position={[-0.282, 0.77, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.032, 0.034, 0.018, 18]} />
            <meshStandardMaterial color="#C6C4BF" roughness={0.22} metalness={0.78} />
          </mesh>
          {/* Dark minimalist digital LED display panel (right side of fascia) */}
          <mesh position={[-0.278, 0.77, 0.16]}>
            <boxGeometry args={[0.006, 0.068, 0.18]} />
            <meshStandardMaterial color="#1F2124" roughness={0.18} />
          </mesh>
          {/* Subtle glowing white-amber timer bar on display */}
          <mesh position={[-0.282, 0.772, 0.16]}>
            <boxGeometry args={[0.002, 0.012, 0.065]} />
            <meshStandardMaterial color="#FFF3D9" emissive="#FFDFA8" emissiveIntensity={1.1} />
          </mesh>
          {/* Iconic Front-Loading Circular Porthole Drum Door facing -X */}
          <group position={[-0.276, 0.41, 0]}>
            {/* Brushed silver/chrome outer bezel ring */}
            <mesh rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.215, 0.215, 0.022, 28]} />
              <meshStandardMaterial color="#D2D0CB" roughness={0.22} metalness={0.72} />
            </mesh>
            {/* Dark charcoal inner door frame */}
            <mesh position={[-0.01, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.182, 0.182, 0.014, 28]} />
              <meshStandardMaterial color="#2A2B2E" roughness={0.28} metalness={0.45} />
            </mesh>
            {/* Tinted curved dark glass porthole revealing inner drum depth */}
            <mesh position={[-0.015, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.15, 0.145, 0.012, 24]} />
              <meshPhysicalMaterial
                color="#1C2228"
                roughness={0.08}
                metalness={0.25}
                transparent
                opacity={0.86}
              />
            </mesh>
            {/* Brushed chrome door latch accent */}
            <mesh position={[-0.016, 0, 0.195]}>
              <boxGeometry args={[0.016, 0.065, 0.026]} />
              <meshStandardMaterial color="#B9B7B2" roughness={0.25} metalness={0.75} />
            </mesh>
          </group>
        </group>

        {/* Continuous Extended Warm Quartz Countertop OVER Sink AND Washing Machine all the way to South Wall Edge (Z = -0.79..0.685) */}
        <mesh position={[5.865, 0.868, -0.0525]} castShadow receiveShadow>
          <boxGeometry args={[0.58, 0.036, 1.475]} />
          <meshStandardMaterial color="#F7F4EE" roughness={0.22} metalness={0.04} />
        </mesh>

        {/* Continuous Extended Matte-Cream Upper Hanging Wall Cabinets ALL THE WAY to South Wall Edge (Z = -0.79..0.685, Y = 1.56..2.50) */}
        <mesh position={[5.975, 2.03, -0.0525]} castShadow>
          <boxGeometry args={[0.35, 0.94, 1.475]} />
          <meshStandardMaterial color={cabCream} roughness={0.4} />
        </mesh>
        {/* Subtle vertical handleless cabinet door reveal grooves along East hanging run */}
        {[-0.3, 0.19].map((zg, i) => (
          <mesh key={i} position={[5.799, 2.03, zg]}>
            <boxGeometry args={[0.004, 0.92, 0.004]} />
            <meshStandardMaterial color="#C8BEB0" roughness={0.75} />
          </mesh>
        ))}
        {/* Continuous 3000K Under-Cabinet Task LED Strip extending all the way to South Wall Edge */}
        <mesh position={[5.83, 1.552, -0.0525]}>
          <boxGeometry args={[0.014, 0.01, 1.42]} />
          <meshStandardMaterial
            color="#FFF4DE"
            emissive="#FFDFAC"
            emissiveIntensity={ledIntensity}
            toneMapped={false}
          />
        </mesh>
      </group>

      {/* ===================================================================== */}
      {/* 3. CONCRETE VBK BATHROOM INTERIOR (X: 2.96..4.43, Z: 0.00..2.00)      */}
      {/* ===================================================================== */}
      <group
        name="vbk-bathroom-interior"
        onClick={(e) => {
          if (useModelStore.getState().measureMode || clickIsForFurniture(e)) return;
          // A click on the shower glass is for what is seen through it, such as window W4
          if (e.object.userData.showerGlass) return;
          e.stopPropagation();
          notifyLockedElement(
            'VBK_BATHROOM',
            '浴室預製濕區 (Concrete VBK 1.47×2.00m)',
            '浴室屬房委會預製混凝土組件（Concrete VBK），去水位及結構牆均不可拆改。'
          );
        }}
      >
        {/* Warm ceramic wall tile linings strictly inside bathroom faces */}
        <BathTiles />

        <ShowerCubicle />

        {/* Ceramic toilet under window W4, where the official plan has it */}
        <group position={[3.288, 0, 0.36]}>
          <RoundedBox args={[0.38, 0.78, 0.18]} radius={0.025} smoothness={3} position={[0, 0.39, -0.22]} castShadow>
            <meshStandardMaterial color="#F8F6F2" roughness={0.18} />
          </RoundedBox>
          <RoundedBox args={[0.36, 0.4, 0.46]} radius={0.08} smoothness={3} position={[0, 0.2, 0.06]} castShadow receiveShadow>
            <meshStandardMaterial color="#F9F7F3" roughness={0.16} />
          </RoundedBox>
          <RoundedBox args={[0.35, 0.032, 0.43]} radius={0.016} smoothness={2} position={[0, 0.415, 0.06]}>
            <meshStandardMaterial color="#FCFAF7" roughness={0.2} />
          </RoundedBox>
          <mesh position={[0, 0.785, -0.22]}>
            <cylinderGeometry args={[0.028, 0.028, 0.01, 14]} />
            <meshStandardMaterial color="#C8B296" roughness={0.28} metalness={0.75} />
          </mesh>
        </group>

        {/* Floating Matte-Cream Vanity + Vessel Basin + Warm Backlit Round Mirror */}
        <group position={[3.19, 0, 1.54]}>
          <RoundedBox args={[0.42, 0.44, 0.76]} radius={0.014} smoothness={2} position={[0, 0.58, 0]} castShadow receiveShadow>
            <meshStandardMaterial color={cabCream} roughness={0.4} />
          </RoundedBox>
          <mesh position={[0, 0.815, 0]} castShadow receiveShadow>
            <boxGeometry args={[0.44, 0.032, 0.78]} />
            <meshStandardMaterial color="#F4F0E8" roughness={0.25} />
          </mesh>
          <mesh position={[0.02, 0.885, 0]} scale={[0.85, 1, 1.25]} castShadow>
            <cylinderGeometry args={[0.16, 0.13, 0.11, 20]} />
            <meshStandardMaterial color="#FAF8F4" roughness={0.16} />
          </mesh>
          <mesh position={[-0.14, 0.94, 0]}>
            <cylinderGeometry args={[0.013, 0.016, 0.22, 12]} />
            <meshStandardMaterial color="#C8B296" roughness={0.25} metalness={0.78} />
          </mesh>
          <mesh position={[-0.08, 1.03, 0]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.01, 0.01, 0.11, 10]} />
            <meshStandardMaterial color="#C8B296" roughness={0.25} metalness={0.78} />
          </mesh>

          {/* Backlit Round Vanity Mirror */}
          <group position={[-0.2, 1.48, 0]} rotation={[0, Math.PI / 2, 0]}>
            <mesh position={[0, 0, -0.008]}>
              <ringGeometry args={[0.275, 0.315, 36]} />
              <meshStandardMaterial
                color="#FFF3D9"
                emissive="#FFDC9F"
                emissiveIntensity={ledIntensity * 1.2}
                toneMapped={false}
              />
            </mesh>
            <mesh position={[0, 0, 0.006]}>
              <circleGeometry args={[0.295, 36]} />
              <meshStandardMaterial color="#E6ECEC" roughness={0.05} metalness={0.9} />
            </mesh>
          </group>
        </group>
      </group>

      {/* ===================================================================== */}
      {/* 4. LIVING ROOM SOUTH WALL FRAMED ART (auto-hides when South cuts away)*/}
      {/* ===================================================================== */}
      <group ref={southArtRef} name="living-south-wall-art" position={[0, 0, -SURVEY.plasterM]}>
        {[
          { x: 3.16, map: textures.livingArtLeftMap },
          { x: 3.96, map: textures.livingArtRightMap },
        ].map((art, i) => (
          <group key={i} position={[art.x, 1.62, 4.51]} rotation={[0, Math.PI, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.56, 0.74, 0.018]} />
              <meshStandardMaterial color="#C9AC87" roughness={0.5} />
            </mesh>
            <mesh position={[0, 0, 0.01]}>
              <planeGeometry args={[0.52, 0.7]} />
              <meshStandardMaterial map={art.map} roughness={0.85} />
            </mesh>
          </group>
        ))}
      </group>

      {/* ===================================================================== */}
      {/* 5. FULL CREAM CEILING + 3000K LINEAR LED COVE STRIPS (FP MODE ONLY)   */}
      {/* ===================================================================== */}
      {showCeiling && (
        <group name="ceiling-and-cove-lighting">
          <mesh position={[3.13, 2.55, 2.26]} receiveShadow>
            <boxGeometry args={[6.6, 0.06, 5.05]} />
            <meshStandardMaterial
              color="#F5F0E8"
              map={textures.creamPlasterMap}
              roughness={0.9}
            />
          </mesh>
          <mesh position={[5.35, 2.55, -0.35]} receiveShadow>
            <boxGeometry args={[2.1, 0.06, 2.3]} />
            <meshStandardMaterial color="#F5F0E8" roughness={0.88} />
          </mesh>

          <mesh position={[3.58, 2.512, 4.49 - SURVEY.plasterM]}>
            <boxGeometry args={[2.92, 0.014, 0.022]} />
            <meshStandardMaterial
              color="#FFF5E1"
              emissive="#FFE1B0"
              emissiveIntensity={ledIntensity * 1.25}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[3.69, 2.512, 2.11]}>
            <boxGeometry args={[1.62, 0.014, 0.02]} />
            <meshStandardMaterial
              color="#FFF5E1"
              emissive="#FFE1B0"
              emissiveIntensity={ledIntensity * 1.1}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[1.44, 2.512, 0.04 + SURVEY.plasterM]}>
            <boxGeometry args={[2.6, 0.012, 0.018]} />
            <meshStandardMaterial
              color="#FFF5E1"
              emissive="#FFE1B0"
              emissiveIntensity={ledIntensity * 0.9}
              toneMapped={false}
            />
          </mesh>
          <mesh position={[1.05, 2.512, 4.49 - SURVEY.plasterM]}>
            <boxGeometry args={[1.9, 0.012, 0.018]} />
            <meshStandardMaterial
              color="#FFF5E1"
              emissive="#FFE1B0"
              emissiveIntensity={ledIntensity * 0.9}
              toneMapped={false}
            />
          </mesh>

          {[
            [3.55, 3.3],
            [5.3, 1.45],
            [1.42, 1.05],
            [1.05, 3.25],
            [5.25, -0.35],
            [3.7, 1.05],
          ].map(([lx, lz], i) => (
            <group key={i} position={[lx, 2.517, lz]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.042, 0.056, 20]} />
                <meshStandardMaterial color="#EAE4DC" roughness={0.5} />
              </mesh>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <circleGeometry args={[0.042, 20]} />
                <meshStandardMaterial
                  color="#FFF7E8"
                  emissive="#FFE4B8"
                  emissiveIntensity={ledIntensity * 1.1}
                  toneMapped={false}
                />
              </mesh>
            </group>
          ))}
        </group>
      )}

      {/* ===================================================================== */}
      {/* 6. SUBTLE CREAM/OAK FLOOR BASEBOARD SKIRTINGS                         */}
      {/* ===================================================================== */}
      <group name="baseboard-skirtings">
        <mesh position={[2.53, 0.032, 4.518 - SURVEY.plasterM]}>
          <boxGeometry args={[5.05, 0.064, 0.012]} />
          <meshStandardMaterial color="#EFE7DC" roughness={0.5} />
        </mesh>
        <mesh position={[1.435, 0.032, 0.008 + SURVEY.plasterM]}>
          <boxGeometry args={[2.86, 0.064, 0.012]} />
          <meshStandardMaterial color="#EFE7DC" roughness={0.5} />
        </mesh>
      </group>
    </group>
  );
};
