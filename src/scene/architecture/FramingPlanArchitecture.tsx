import React from 'react';
import { FRAMING_PLAN, useModelStore } from '../../store/useModelStore';
import { useArchitectureTextures } from './materials';
import { WallAndOpenings } from './WallAndOpenings';
import { HelperRoomCabinet } from './HelperRoomCabinet';
import { WetZonesAndMillwork } from './WetZonesAndMillwork';
import { Plan2DOverlay } from './Plan2DOverlay';

/**
 * Lean interior lighting rig (max 3 non-shadow point lights for locked 60 FPS).
 * Complements App.tsx's SceneLighting and ensures First-Person mode with full ceiling
 * feels warm, bright, and genuinely photorealistic across all 3 lighting presets.
 */
const InteriorLightingRig: React.FC = () => {
  const lightingPreset = useModelStore((s) => s.lightingPreset);
  const cameraMode = useModelStore((s) => s.cameraMode);

  const fpBoost = cameraMode === 'fp' ? 1.45 : 0.72;

  const rig =
    lightingPreset === 'warm-evening'
      ? {
          livingColor: '#FFDAA8',
          livingIntensity: 3.1 * fpBoost,
          helperColor: '#FFD39A',
          helperIntensity: 2.3 * fpBoost,
          bedroomColor: '#FFE1B8',
          bedroomIntensity: 1.8 * fpBoost,
        }
      : lightingPreset === 'morning'
        ? {
            livingColor: '#FFF7EA',
            livingIntensity: 1.9 * fpBoost,
            helperColor: '#FFF0D6',
            helperIntensity: 1.2 * fpBoost,
            bedroomColor: '#F5FAFF',
            bedroomIntensity: 1.7 * fpBoost,
          }
        : {
            // 'daylight' (warm SSW afternoon sun bounce)
            livingColor: '#FFF0D9',
            livingIntensity: 2.1 * fpBoost,
            helperColor: '#FFE4BC',
            helperIntensity: 1.45 * fpBoost,
            bedroomColor: '#FFF4E2',
            bedroomIntensity: 1.85 * fpBoost,
          };

  return (
    <group name="interior-lighting-rig">
      {/* 1. Central Living Room warm cove bounce */}
      <pointLight
        position={[3.55, 2.28, 3.25]}
        color={rig.livingColor}
        intensity={rig.livingIntensity}
        distance={7.5}
        decay={1.7}
      />
      {/* 2. Foyer / Helper's Wall-Cabinet & Wet-Zone warm accent */}
      <pointLight
        position={[5.05, 2.18, 1.85]}
        color={rig.helperColor}
        intensity={rig.helperIntensity}
        distance={6.2}
        decay={1.8}
      />
      {/* 3. Master & Single Bedroom SSW daylight / warm evening fill */}
      <pointLight
        position={[1.35, 2.22, 2.15]}
        color={rig.bedroomColor}
        intensity={rig.bedroomIntensity}
        distance={6.5}
        decay={1.8}
      />
    </group>
  );
};

/**
 * Immutable Framing Plan Architecture + Modern Minimalist Cream Interior
 * Exclusive ownership for Wave 2 worker: `scene-builder`
 *
 * Strictly faithful to `FRAMING_PLAN` (`src/data/framingPlan304.json`):
 * - Procedural offline CanvasTextures (pale oak SPC planks, matte cream plaster,
 *   pale oak slats, light terrazzo wet-zone tiles, reeded glass, framed art)
 * - Exact structural walls, W1-W5 windows with cutouts + AC platforms + W3 statutory badge
 * - Single Bedroom full-height reeded glass partition & Master Bedroom cream partition
 * - Wall-Cabinet Helper's Room live Option A / Option B toggle
 * - Concrete VBK Bathroom & Enclosed Kitchen interiors + TV Feature Wall
 * - Smart 3D cutaway, FP full ceiling + 3000K linear LED coves, and 2D plan annotations
 */
export const FramingPlanArchitecture: React.FC = () => {
  const textures = useArchitectureTextures();
  const { envelope } = FRAMING_PLAN;
  const hallW = envelope.maxX - envelope.minX; // 6.165
  const hallD = envelope.hallMaxZ - envelope.hallMinZ; // 4.525

  return (
    <group name="framing-plan-architecture">
      {/* === 1. FLOOR SLABS & ARCHITECTURAL PLINTH === */}
      <group name="floor-slabs">
        {/* Main Pale Natural Oak SPC Wood-Plank Floor Slab (X: 0..6.165, Z: 0..4.525) */}
        <mesh
          position={[hallW * 0.5, -0.025, hallD * 0.5]}
          receiveShadow
          userData={{ immutable: true, layer: 'framing' }}
        >
          <boxGeometry args={[hallW, 0.05, hallD]} />
          <meshStandardMaterial
            color="#F7EFE4"
            map={textures.oakFloorMap}
            bumpMap={textures.oakFloorBump}
            bumpScale={0.004}
            roughness={0.5}
            metalness={0.02}
          />
        </mesh>

        {/* Concrete VBK Bathroom Light Terrazzo Floor Overlay (X: 2.96..4.43, Z: 0..2.00) */}
        <mesh
          position={[3.695, 0.002, 1.0]}
          receiveShadow
          userData={{ immutable: true, layer: 'framing' }}
        >
          <boxGeometry args={[1.47, 0.006, 2.0]} />
          <meshStandardMaterial
            color="#F2ECE4"
            map={textures.terrazzoTileMap}
            bumpMap={textures.terrazzoTileBump}
            bumpScale={0.003}
            roughness={0.44}
          />
        </mesh>

        {/* Concrete VBK Enclosed Kitchen Light Terrazzo Floor Slab (X: 4.49..6.165, Z: -1.375..0.69) */}
        <mesh
          position={[5.3275, -0.024, -0.3425]}
          receiveShadow
          userData={{ immutable: true, layer: 'framing' }}
        >
          <boxGeometry args={[1.675, 0.052, 2.065]} />
          <meshStandardMaterial
            color="#F2ECE4"
            map={textures.terrazzoTileMap}
            bumpMap={textures.terrazzoTileBump}
            bumpScale={0.003}
            roughness={0.42}
          />
        </mesh>

        {/* Museum-grade matte architectural base plinth under outer structural perimeter */}
        <mesh position={[3.13, -0.065, 2.26]} receiveShadow>
          <boxGeometry args={[6.68, 0.032, 5.12]} />
          <meshStandardMaterial color="#DFD6CA" roughness={0.88} />
        </mesh>
        <mesh position={[5.35, -0.065, -0.35]} receiveShadow>
          <boxGeometry args={[2.16, 0.032, 2.34]} />
          <meshStandardMaterial color="#DFD6CA" roughness={0.88} />
        </mesh>
      </group>

      {/* === 2. IMMUTABLE FRAMING PLAN WALLS, WINDOWS, DOORS & GLASS PARTITION === */}
      <WallAndOpenings />

      {/* === 3. WALL-CABINET HELPER'S ROOM (LIVE OPTION A / OPTION B) === */}
      <HelperRoomCabinet />

      {/* === 4. TV FEATURE WALL, VBK WET ZONES, FP CEILING & LED COVES === */}
      <WetZonesAndMillwork />

      {/* === 5. 2D ARCHITECTURAL PLAN OVERLAYS, SWING ARCS & LOCK ZONES === */}
      <Plan2DOverlay />

      {/* === 6. LEAN 60-FPS INTERIOR LIGHTING RIG === */}
      <InteriorLightingRig />
    </group>
  );
};
