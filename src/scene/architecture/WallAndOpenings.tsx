import React, { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { getPlasterFace } from '../../data/surveyParams';
import { FRAMING_PLAN, SURVEY, useModelStore } from '../../store/useModelStore';
import type { DoorOpening, WallSegment, WindowOpening } from '../../types/model';
import { useArchitectureTextures } from './materials';

const FLAT_CENTER_X = 3.08;
const FLAT_CENTER_Z = 1.95;
const CUTAWAY_H = 0.48;

type CutawaySide = 'south' | 'west' | 'north' | 'east' | 'kitchen_west';

const SIDE_NORMALS: Record<CutawaySide, readonly [number, number]> = {
  south: [0, 1],
  west: [-1, 0],
  north: [0, -1],
  east: [1, 0],
  kitchen_west: [-0.7071, -0.7071],
};

function getWallCutawaySide(wallId: string): CutawaySide | null {
  switch (wallId) {
    case 'wall_struct_south':
      return 'south';
    case 'wall_ext_left':
    case 'wall_ext_left_pier':
      return 'west';
    case 'wall_struct_north':
    case 'wall_kitchen_north':
      return 'north';
    case 'wall_struct_right_hall':
    case 'wall_struct_right_kitchen':
      return 'east';
    case 'wall_kitchen_west':
      return 'kitchen_west';
    default:
      // Concrete VBK wet-zone walls & interior partitions stay full height
      return null;
  }
}

interface OpeningCutout {
  id: string;
  t0: number;
  t1: number;
  bottomY: number;
  topY: number;
}

interface WallSubBox {
  key: string;
  cx: number;
  cy: number;
  cz: number;
  sx: number;
  sy: number;
  sz: number;
}

/**
 * Given a wall segment and all windows/doors attached to it, slice the wall cleanly
 * into non-overlapping solid boxes strictly clamped within [bandMinY, bandMaxY].
 */
function buildWallSubBoxes(
  wall: WallSegment,
  bandMinY: number,
  bandMaxY: number,
  windows: readonly WindowOpening[],
  doors: readonly DoorOpening[]
): { boxes: WallSubBox[]; length: number; angle: number } {
  const dx = wall.end[0] - wall.start[0];
  const dz = wall.end[1] - wall.start[1];
  const length = Math.hypot(dx, dz);
  const ux = dx / length;
  const uz = dz / length;
  const angle = -Math.atan2(dz, dx);

  const projectPoint = (pt: readonly [number, number]) =>
    (pt[0] - wall.start[0]) * ux + (pt[1] - wall.start[1]) * uz;

  const cutouts: OpeningCutout[] = [];

  for (const win of windows) {
    if (win.wallId !== wall.id) continue;
    const p0 = projectPoint(win.start);
    const p1 = projectPoint(win.end);
    cutouts.push({
      id: win.id,
      t0: Math.max(0, Math.min(p0, p1)),
      t1: Math.min(length, Math.max(p0, p1)),
      bottomY: win.sillHeight,
      topY: win.sillHeight + win.height,
    });
  }

  for (const door of doors) {
    if (door.wallId !== wall.id) continue;
    const p0 = projectPoint(door.start);
    const p1 = projectPoint(door.end);
    cutouts.push({
      id: door.id,
      t0: Math.max(0, Math.min(p0, p1)),
      t1: Math.min(length, Math.max(p0, p1)),
      bottomY: 0,
      topY: door.height,
    });
  }

  // Prevent coplanar overlap where wall_ext_left_pier occupies [1.91, 2.155] of wall_ext_left
  if (wall.id === 'wall_ext_left') {
    cutouts.push({
      id: 'pier_skip',
      t0: 1.91,
      t1: 2.155,
      bottomY: 0,
      topY: wall.height + 0.1,
    });
  }

  cutouts.sort((a, b) => a.t0 - b.t0);

  const boxes: WallSubBox[] = [];
  let cursor = 0;

  const pushBox = (key: string, s0: number, s1: number, y0: number, y1: number) => {
    const segLen = s1 - s0;
    const cy0 = Math.max(bandMinY, y0);
    const cy1 = Math.min(bandMaxY, y1);
    const segH = cy1 - cy0;
    if (segLen < 0.005 || segH < 0.005) return;
    const midT = (s0 + s1) * 0.5;
    boxes.push({
      key,
      cx: wall.start[0] + ux * midT,
      cy: (cy0 + cy1) * 0.5,
      cz: wall.start[1] + uz * midT,
      sx: segLen,
      sy: segH,
      sz: wall.thickness,
    });
  };

  for (const cut of cutouts) {
    if (cut.t0 > cursor + 0.005) {
      pushBox(`${wall.id}-pier-${cursor.toFixed(3)}`, cursor, cut.t0, bandMinY, bandMaxY);
    }
    if (cut.bottomY > bandMinY + 0.005) {
      pushBox(`${wall.id}-sill-${cut.id}`, cut.t0, cut.t1, bandMinY, cut.bottomY);
    }
    if (cut.topY < bandMaxY - 0.005) {
      pushBox(`${wall.id}-head-${cut.id}`, cut.t0, cut.t1, cut.topY, bandMaxY);
    }
    cursor = Math.max(cursor, cut.t1);
  }

  if (cursor < length - 0.005) {
    pushBox(`${wall.id}-tail-${cursor.toFixed(3)}`, cursor, length, bandMinY, bandMaxY);
  }

  return { boxes, length, angle };
}

/** Measured plaster as a finish layer in front of the locked wall, following the same openings */
function buildPlasterBoxes(wall: WallSegment, wallBoxes: readonly WallSubBox[]): WallSubBox[] {
  const face = getPlasterFace(wall.id);
  if (SURVEY.plasterM <= 0 || !face) return [];
  const offset = (wall.thickness + SURVEY.plasterM) * 0.5;
  return wallBoxes.flatMap((box) => {
    let { cx, sx } = box;
    if (face.runMax !== undefined) {
      const minX = cx - sx * 0.5;
      const maxX = Math.min(cx + sx * 0.5, face.runMax);
      if (maxX - minX < 0.005) return [];
      cx = (minX + maxX) * 0.5;
      sx = maxX - minX;
    }
    return [
      {
        ...box,
        key: `${box.key}-plaster`,
        cx: cx + face.normal[0] * offset,
        cz: box.cz + face.normal[1] * offset,
        sx,
        sz: SURVEY.plasterM,
      },
    ];
  });
}

/** Ceiling drop beams; tinted while the depth and position are still estimates */
const DropBeams: React.FC<{ side: CutawaySide; yOffset: number; translucent: boolean }> = ({
  side,
  yOffset,
  translucent,
}) => {
  const drop = SURVEY.beamDropM;
  if (drop <= 0) return null;
  const { verified } = FRAMING_PLAN.pendingSurveyParams.dropBeams;
  return (
    <group name={`drop-beams-${side}`}>
      {SURVEY.beams.map((beam, idx) =>
        getWallCutawaySide(beam.wallId) !== side ? null : (
          <mesh
            key={beam.id}
            position={[
              (beam.minX + beam.maxX) * 0.5,
              FRAMING_PLAN.netCeilingHeightM - drop * 0.5 - yOffset,
              (beam.minZ + beam.maxZ) * 0.5,
            ]}
            castShadow
            receiveShadow
            userData={{ immutable: true, layer: 'framing' }}
          >
            <boxGeometry args={[beam.maxX - beam.minX, drop, beam.maxZ - beam.minZ]} />
            {/* polygonOffset keeps the shared soffit from flickering where two beams meet */}
            <meshStandardMaterial
              color={verified ? FRAMING_PLAN.stylePalette.wallCreamHex : '#E2BE8C'}
              roughness={0.88}
              transparent={translucent}
              opacity={translucent ? 0.4 : 1}
              polygonOffset
              polygonOffsetFactor={idx}
              polygonOffsetUnits={idx}
            />
          </mesh>
        )
      )}
    </group>
  );
};

/** Single Bedroom full-height reeded + clear glass folding sliding partition along X = 2.10 */
const SingleBedroomGlassPartition: React.FC = () => {
  const textures = useArchitectureTextures();
  const frameColor = '#D7C7B2';
  const zMin = 2.085;
  const zMax = 4.525;
  const height = 2.52;
  const x = 2.1;
  const panelLen = (zMax - 3.1) / 2;

  return (
    <group name="single-bedroom-glass-partition">
      <mesh position={[x, 0.006, (zMin + zMax) * 0.5]} receiveShadow>
        <boxGeometry args={[0.042, 0.012, zMax - zMin]} />
        <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[x, height - 0.024, (zMin + zMax) * 0.5]} castShadow>
        <boxGeometry args={[0.052, 0.048, zMax - zMin]} />
        <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[x, height * 0.5, zMin + 0.025]} castShadow receiveShadow>
        <boxGeometry args={[0.052, height, 0.05]} />
        <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[x, height * 0.5, 3.1]} castShadow>
        <boxGeometry args={[0.046, height, 0.032]} />
        <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
      </mesh>
      <mesh position={[x, height * 0.5, zMax - 0.018]} castShadow>
        <boxGeometry args={[0.05, height, 0.036]} />
        <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
      </mesh>

      {[0, 1].map((idx) => {
        const cz = 3.1 + panelLen * (idx + 0.5);
        return (
          <group key={idx} position={[x, 0, cz]}>
            {idx === 0 && (
              <mesh position={[0, height * 0.5, panelLen * 0.5]} castShadow>
                <boxGeometry args={[0.042, height, 0.028]} />
                <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
              </mesh>
            )}
            <mesh position={[0, 0.92, 0]}>
              <boxGeometry args={[0.034, 0.02, panelLen - 0.03]} />
              <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, 0.032, 0]}>
              <boxGeometry args={[0.036, 0.04, panelLen - 0.02]} />
              <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
            </mesh>
            <mesh position={[0, height * 0.5, 0]}>
              <boxGeometry args={[0.012, height - 0.1, panelLen - 0.04]} />
              <meshPhysicalMaterial
                color="#FBF7EF"
                transparent
                opacity={0.46}
                roughness={0.18}
                metalness={0.05}
                transmission={0.35}
                bumpMap={textures.reededGlassBump}
                bumpScale={0.012}
                alphaMap={textures.reededGlassAlpha}
                depthWrite={false}
              />
            </mesh>
          </group>
        );
      })}

      {/* Folded-open slim glass door leaf parked cleanly alongside Z=3.14 inside Single Bedroom */}
      <group position={[x - 0.045, 0, 3.16]} rotation={[0, 0.14, 0]}>
        <mesh position={[0, 1.24, 0]} castShadow>
          <boxGeometry args={[0.032, 2.44, 0.026]} />
          <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
        </mesh>
        <mesh position={[0, 1.24, 0.42]} castShadow>
          <boxGeometry args={[0.032, 2.44, 0.026]} />
          <meshStandardMaterial color={frameColor} roughness={0.35} metalness={0.45} />
        </mesh>
        <mesh position={[0, 1.24, 0.21]}>
          <boxGeometry args={[0.01, 2.38, 0.39]} />
          <meshPhysicalMaterial
            color="#FCF9F2"
            transparent
            opacity={0.32}
            roughness={0.12}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0.024, 1.05, 0.05]}>
          <boxGeometry args={[0.014, 0.26, 0.014]} />
          <meshStandardMaterial color="#8E7B64" roughness={0.3} metalness={0.65} />
        </mesh>
      </group>
    </group>
  );
};

/** Aluminum window assembly + exterior daylight glow + AC platforms (positioned in local Y shifted by -yOffset) */
const WindowAssembly: React.FC<{
  win: WindowOpening;
  wall: WallSegment;
  yOffset: number;
  showLockOverlay: boolean;
  lightingPreset: 'daylight' | 'warm-evening' | 'morning';
  onLockedClick: (id: string, label: string, reason?: string) => void;
}> = ({ win, wall, yOffset, showLockOverlay, lightingPreset, onLockedClick }) => {
  const dx = wall.end[0] - wall.start[0];
  const dz = wall.end[1] - wall.start[1];
  const angle = -Math.atan2(dz, dx);

  const cx = (win.start[0] + win.end[0]) * 0.5;
  const cz = (win.start[1] + win.end[1]) * 0.5;
  const isVerticalWall = Math.abs(dx) < Math.abs(dz);
  const wx = isVerticalWall ? wall.start[0] : cx;
  const wz = isVerticalWall ? cz : wall.start[1];
  const centerY = win.sillHeight + win.height * 0.5 - yOffset;

  const skyGlow =
    lightingPreset === 'warm-evening'
      ? { color: '#C8B8A8', emissive: '#9B8574', intensity: 0.28 }
      : lightingPreset === 'morning'
        ? { color: '#F5F9FF', emissive: '#EBF4FF', intensity: 0.72 }
        : { color: '#FFF7E8', emissive: '#FFEBD0', intensity: 0.88 };

  const mullionCount = win.width > 1.8 ? 3 : win.width > 1.0 ? 2 : 1;
  const frameColor = win.isFixedStatutory && showLockOverlay ? '#B45309' : '#585049';

  return (
    <group
      name={`window-${win.id}`}
      onClick={(e) => {
        if (useModelStore.getState().measureMode) return;
        e.stopPropagation();
        onLockedClick(
          win.id,
          win.label,
          win.isFixedStatutory
            ? 'W3 為公契法定不可開啟固定噪音緩解窗，必須永久保持關閉及鎖上。'
            : `根據 Framing Plan，${win.id} 外牆窗洞位置與尺寸永久鎖定，不可改動。`
        );
      }}
    >
      <group position={[wx, centerY, wz]} rotation={[0, angle, 0]}>
        {/* Bottom sill frame */}
        <mesh position={[0, -win.height * 0.5 + 0.022, 0]} castShadow receiveShadow>
          <boxGeometry args={[win.width + 0.02, 0.044, wall.thickness + 0.02]} />
          <meshStandardMaterial color="#E8DFD3" roughness={0.42} />
        </mesh>
        {/* Top head frame */}
        <mesh position={[0, win.height * 0.5 - 0.02, 0]}>
          <boxGeometry args={[win.width, 0.04, wall.thickness * 0.55]} />
          <meshStandardMaterial color={frameColor} roughness={0.38} metalness={0.55} />
        </mesh>
        {/* Left & right jamb mullions */}
        <mesh position={[-win.width * 0.5 + 0.02, 0, 0]}>
          <boxGeometry args={[0.04, win.height, wall.thickness * 0.55]} />
          <meshStandardMaterial color={frameColor} roughness={0.38} metalness={0.55} />
        </mesh>
        <mesh position={[win.width * 0.5 - 0.02, 0, 0]}>
          <boxGeometry args={[0.04, win.height, wall.thickness * 0.55]} />
          <meshStandardMaterial color={frameColor} roughness={0.38} metalness={0.55} />
        </mesh>
        {/* Interior vertical mullions */}
        {Array.from({ length: mullionCount - 1 }).map((_, idx) => {
          const frac = (idx + 1) / mullionCount - 0.5;
          return (
            <mesh key={idx} position={[frac * win.width, 0, 0]}>
              <boxGeometry args={[0.028, win.height, wall.thickness * 0.48]} />
              <meshStandardMaterial color={frameColor} roughness={0.38} metalness={0.55} />
            </mesh>
          );
        })}
        {/* Horizontal transom bar */}
        {win.height > 0.9 && (
          <mesh position={[0, win.height * 0.16, 0]}>
            <boxGeometry args={[win.width - 0.04, 0.024, wall.thickness * 0.42]} />
            <meshStandardMaterial color={frameColor} roughness={0.38} metalness={0.55} />
          </mesh>
        )}
        {/* Glazing pane */}
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[win.width - 0.04, win.height - 0.04, 0.014]} />
          <meshPhysicalMaterial
            color={win.id === 'W4' ? '#F3F4F2' : skyGlow.color}
            emissive={skyGlow.emissive}
            emissiveIntensity={skyGlow.intensity * (win.id === 'W4' ? 0.45 : 0.65)}
            transparent
            opacity={win.id === 'W4' ? 0.68 : 0.34}
            roughness={win.id === 'W4' ? 0.48 : 0.08}
            metalness={0.05}
            depthWrite={false}
          />
        </mesh>
        {/* Lock Overlay wireframe */}
        {showLockOverlay && (
          <mesh position={[0, 0, 0]}>
            <boxGeometry args={[win.width + 0.025, win.height + 0.025, wall.thickness + 0.03]} />
            <meshBasicMaterial
              color={win.isFixedStatutory ? '#DC2626' : '#B45309'}
              wireframe
              transparent
              opacity={win.isFixedStatutory ? 0.85 : 0.42}
            />
          </mesh>
        )}
      </group>

      {/* Exterior AC Platform (#1 on W1, #2 on W2) */}
      {win.hasAcPlatform && win.acPlatformBounds && (
        <group name={`ac-platform-${win.id}`}>
          {(() => {
            const b = win.acPlatformBounds;
            const pw = b.maxX - b.minX;
            const pd = b.maxZ - b.minZ;
            const pcx = (b.minX + b.maxX) * 0.5;
            const pcz = (b.minZ + b.maxZ) * 0.5;
            const slabY = win.sillHeight - 0.14 - yOffset;
            return (
              <>
                <mesh position={[pcx, slabY, pcz]} castShadow receiveShadow>
                  <boxGeometry args={[pw, 0.08, pd]} />
                  <meshStandardMaterial color="#DED8CF" roughness={0.82} />
                </mesh>
                <mesh position={[b.minX + 0.02, slabY + 0.14, pcz]}>
                  <boxGeometry args={[0.03, 0.22, pd]} />
                  <meshStandardMaterial color="#8A8279" roughness={0.55} metalness={0.35} />
                </mesh>
                <group position={[pcx + 0.04, slabY + 0.31, pcz]}>
                  <mesh castShadow receiveShadow>
                    <boxGeometry args={[0.3, 0.52, pd * 0.78]} />
                    <meshStandardMaterial color="#ECEAE5" roughness={0.48} />
                  </mesh>
                  <mesh position={[-0.155, 0.02, 0]} rotation={[0, 0, Math.PI / 2]}>
                    <cylinderGeometry args={[0.17, 0.17, 0.015, 20]} />
                    <meshStandardMaterial color="#6A6662" roughness={0.6} metalness={0.3} />
                  </mesh>
                </group>
              </>
            );
          })()}
        </group>
      )}
    </group>
  );
};

/** Static interior & VBK doors (always full height) + Main Door lower threshold mat/slippers */
const InteriorAndLowerDoors: React.FC<{
  onLockedClick: (id: string, label: string, reason?: string) => void;
}> = ({ onLockedClick }) => {
  const textures = useArchitectureTextures();

  return (
    <group name="interior-and-lower-doors">
      {/* Main Entrance Door lower stub (Y = 0..CUTAWAY_H) + welcome mat & cozy slippers */}
      <group
        name="door-main-lower"
        onClick={(e) => {
          if (useModelStore.getState().measureMode) return;
          e.stopPropagation();
          onLockedClick(
            'DOOR_MAIN',
            '單位防火大門（862mm，向室內上方玄關內開）',
            '高曦苑 304 室防火大門位置、門框及內開淨空區受大廈公契及消防條例鎖定，不可移動。'
          );
        }}
      >
        <mesh position={[6.27, CUTAWAY_H * 0.5, 1.472]}>
          <boxGeometry args={[0.26, CUTAWAY_H, 0.036]} />
          <meshStandardMaterial color="#E6DFD6" roughness={0.55} />
        </mesh>
        <mesh position={[6.27, CUTAWAY_H * 0.5, 2.362]}>
          <boxGeometry args={[0.26, CUTAWAY_H, 0.036]} />
          <meshStandardMaterial color="#E6DFD6" roughness={0.55} />
        </mesh>
        <mesh position={[6.22, CUTAWAY_H * 0.5, 1.917]} castShadow receiveShadow>
          <boxGeometry args={[0.052, CUTAWAY_H, 0.85]} />
          <meshStandardMaterial color="#F1ECE4" roughness={0.48} />
        </mesh>
        {/* Woven foyer welcome mat + pair of cozy cream indoor slippers */}
        <mesh position={[5.96, 0.006, 1.92]} receiveShadow>
          <boxGeometry args={[0.38, 0.01, 0.68]} />
          <meshStandardMaterial color="#D8D2CA" roughness={0.95} />
        </mesh>
        <mesh position={[5.94, 0.022, 1.84]} scale={[1.4, 0.5, 0.7]} castShadow>
          <sphereGeometry args={[0.055, 12, 10]} />
          <meshStandardMaterial color="#EFEAE2" roughness={0.92} />
        </mesh>
        <mesh position={[5.94, 0.022, 1.98]} scale={[1.4, 0.5, 0.7]} castShadow>
          <sphereGeometry args={[0.055, 12, 10]} />
          <meshStandardMaterial color="#EFEAE2" roughness={0.92} />
        </mesh>
      </group>

      {/* DOOR_KITCHEN: VBK Opening (locked) — Glass Sliding Door (玻璃趟門) when doorStyle === 'glass-sliding' */}
      {(() => {
        const kitchenDoor = FRAMING_PLAN.doors.find((d) => d.id === 'DOOR_KITCHEN');
        const isGlassSliding = kitchenDoor?.doorStyle === 'glass-sliding';
        const frameChampagne = '#CDB79E';

        return (
          <group
            name="door-kitchen"
            onClick={(e) => {
              if (useModelStore.getState().measureMode) return;
              e.stopPropagation();
              onLockedClick(
                'DOOR_KITCHEN',
                isGlassSliding
                  ? '梗廚玻璃趟門（680mm VBK 原位門洞，不可改動結構開孔）'
                  : '梗廚防火木門（680mm，VBK 原位保留）',
                '廚房門洞屬 VBK 預製結構固定位置，門葉已升級為省位玻璃趟門，結構開孔維持原位。'
              );
            }}
          >
            {/* Fixed structural doorway jambs (X = 4.62..5.30, Z = 0.7325) */}
            <mesh position={[4.96, 2.065, 0.7325]}>
              <boxGeometry args={[0.72, 0.036, 0.105]} />
              <meshStandardMaterial color="#E6DDCF" roughness={0.5} />
            </mesh>
            <mesh position={[4.615, 1.04, 0.7325]}>
              <boxGeometry args={[0.032, 2.08, 0.105]} />
              <meshStandardMaterial color="#E6DDCF" roughness={0.5} />
            </mesh>
            <mesh position={[5.305, 1.04, 0.7325]}>
              <boxGeometry args={[0.032, 2.08, 0.105]} />
              <meshStandardMaterial color="#E6DDCF" roughness={0.5} />
            </mesh>

            {isGlassSliding ? (
              <group name="door-kitchen-glass-sliding">
                {/* Sleek brushed-champagne overhead sliding track rail on foyer face (Z = 0.79, X = 4.58..6.04) */}
                <mesh position={[5.31, 2.115, 0.792]} castShadow>
                  <boxGeometry args={[1.46, 0.044, 0.045]} />
                  <meshStandardMaterial color={frameChampagne} roughness={0.32} metalness={0.55} />
                </mesh>
                {/* Concealed track channel slot */}
                <mesh position={[5.31, 2.092, 0.792]}>
                  <boxGeometry args={[1.44, 0.01, 0.016]} />
                  <meshStandardMaterial color="#595047" roughness={0.5} metalness={0.4} />
                </mesh>

                {/* Slim champagne aluminum-framed translucent reeded/clear glass door leaf slid cleanly open to right (X = 5.28..5.98) */}
                <group position={[5.63, 0, 0.796]}>
                  {/* Top & bottom slim rails */}
                  <mesh position={[0, 2.065, 0]} castShadow>
                    <boxGeometry args={[0.7, 0.036, 0.032]} />
                    <meshStandardMaterial color={frameChampagne} roughness={0.32} metalness={0.55} />
                  </mesh>
                  <mesh position={[0, 0.025, 0]} castShadow>
                    <boxGeometry args={[0.7, 0.042, 0.032]} />
                    <meshStandardMaterial color={frameChampagne} roughness={0.32} metalness={0.55} />
                  </mesh>
                  {/* Left & right vertical aluminum stiles */}
                  <mesh position={[-0.335, 1.045, 0]} castShadow>
                    <boxGeometry args={[0.032, 2.06, 0.032]} />
                    <meshStandardMaterial color={frameChampagne} roughness={0.32} metalness={0.55} />
                  </mesh>
                  <mesh position={[0.335, 1.045, 0]} castShadow>
                    <boxGeometry args={[0.032, 2.06, 0.032]} />
                    <meshStandardMaterial color={frameChampagne} roughness={0.32} metalness={0.55} />
                  </mesh>
                  {/* Mid horizontal muntin bar */}
                  <mesh position={[0, 0.96, 0]}>
                    <boxGeometry args={[0.65, 0.018, 0.024]} />
                    <meshStandardMaterial color={frameChampagne} roughness={0.32} metalness={0.55} />
                  </mesh>
                  {/* Translucent reeded/clear tempered glass pane */}
                  <mesh position={[0, 1.045, 0]}>
                    <boxGeometry args={[0.64, 1.99, 0.01]} />
                    <meshPhysicalMaterial
                      color="#FAF7F0"
                      transparent
                      opacity={0.42}
                      roughness={0.14}
                      metalness={0.06}
                      bumpMap={textures.reededGlassBump}
                      bumpScale={0.009}
                      alphaMap={textures.reededGlassAlpha}
                      depthWrite={false}
                    />
                  </mesh>
                  {/* Vertical brushed pull bar on leading left stile */}
                  <mesh position={[-0.31, 1.04, 0.024]}>
                    <boxGeometry args={[0.014, 0.3, 0.018]} />
                    <meshStandardMaterial color="#8E7960" roughness={0.28} metalness={0.68} />
                  </mesh>
                  {/* Top hanger brackets */}
                  {[-0.24, 0.24].map((hx, idx) => (
                    <mesh key={idx} position={[hx, 2.092, 0]}>
                      <boxGeometry args={[0.038, 0.024, 0.024]} />
                      <meshStandardMaterial color="#6D6154" roughness={0.35} metalness={0.65} />
                    </mesh>
                  ))}
                </group>
              </group>
            ) : (
              <group position={[4.63, 0, 0.69]} rotation={[0, 1.46, 0]}>
                <mesh position={[0.33, 1.03, -0.022]} castShadow receiveShadow>
                  <boxGeometry args={[0.66, 2.05, 0.042]} />
                  <meshStandardMaterial map={textures.paleOakMap} color="#E6D4BC" roughness={0.52} />
                </mesh>
                <mesh position={[0.58, 1.0, -0.055]}>
                  <boxGeometry args={[0.09, 0.016, 0.025]} />
                  <meshStandardMaterial color="#2C2825" roughness={0.35} metalness={0.65} />
                </mesh>
              </group>
            )}
          </group>
        );
      })()}

      {/* DOOR_BATH: VBK Opening (locked) — Warm Pale Oak Wood Sliding Door (木系趟門) when doorStyle === 'wood-sliding' */}
      {(() => {
        const bathDoor = FRAMING_PLAN.doors.find((d) => d.id === 'DOOR_BATH');
        const isWoodSliding = bathDoor?.doorStyle === 'wood-sliding';

        return (
          <group
            name="door-bath"
            onClick={(e) => {
              if (useModelStore.getState().measureMode) return;
              e.stopPropagation();
              onLockedClick(
                'DOOR_BATH',
                isWoodSliding
                  ? '浴室木系趟門（780mm VBK 原位門洞，不可改動結構開孔）'
                  : '浴室門（780mm，VBK 原位保留）',
                '浴室 VBK 結構門洞受預製組件限制須保留原位，門葉已升級為溫潤原木系省位趟門。'
              );
            }}
          >
            {/* Fixed structural doorway jambs (X = 4.4725, Z = 1.16..1.94) */}
            <mesh position={[4.4725, 2.065, 1.55]}>
              <boxGeometry args={[0.105, 0.036, 0.82]} />
              <meshStandardMaterial color="#E6D5BE" roughness={0.5} />
            </mesh>
            <mesh position={[4.4725, 1.04, 1.155]}>
              <boxGeometry args={[0.105, 2.08, 0.032]} />
              <meshStandardMaterial color="#E6D5BE" roughness={0.5} />
            </mesh>
            <mesh position={[4.4725, 1.04, 1.945]}>
              <boxGeometry args={[0.105, 2.08, 0.032]} />
              <meshStandardMaterial color="#E6D5BE" roughness={0.5} />
            </mesh>

            {isWoodSliding ? (
              <group name="door-bath-wood-sliding">
                {/* Matte-black / espresso minimalist top sliding track rail along foyer east face (X = 4.532, Z = 0.36..1.96) */}
                <mesh position={[4.534, 2.115, 1.16]} castShadow>
                  <boxGeometry args={[0.042, 0.04, 1.6]} />
                  <meshStandardMaterial color="#3B312A" roughness={0.38} metalness={0.55} />
                </mesh>

                {/* Warm pale natural oak wood-grain sliding door leaf slid cleanly open northward (Z = 0.40..1.20, clearing doorway Z = 1.16..1.94!) */}
                <group position={[4.538, 0, 0.8]}>
                  {/* Main pale oak wood door panel */}
                  <mesh position={[0, 1.045, 0]} castShadow receiveShadow>
                    <boxGeometry args={[0.036, 2.06, 0.8]} />
                    <meshStandardMaterial map={textures.paleOakMap} color="#DFC29B" roughness={0.5} />
                  </mesh>
                  {/* Subtle vertical architectural flute grooves on foyer face (+X) */}
                  {[-0.22, 0, 0.22].map((zg, i) => (
                    <mesh key={i} position={[0.019, 1.045, zg]}>
                      <boxGeometry args={[0.004, 1.94, 0.006]} />
                      <meshStandardMaterial color="#B5936C" roughness={0.65} />
                    </mesh>
                  ))}
                  {/* Recessed matte-black vertical edge pull handle on leading south edge */}
                  <mesh position={[0.022, 1.04, 0.32]}>
                    <boxGeometry args={[0.012, 0.24, 0.022]} />
                    <meshStandardMaterial color="#2A2420" roughness={0.35} metalness={0.68} />
                  </mesh>
                  {/* Overhead sliding roller hangers */}
                  {[-0.28, 0.28].map((hz, idx) => (
                    <mesh key={idx} position={[0, 2.092, hz]}>
                      <boxGeometry args={[0.024, 0.028, 0.04]} />
                      <meshStandardMaterial color="#2D2622" roughness={0.35} metalness={0.65} />
                    </mesh>
                  ))}
                </group>
              </group>
            ) : (
              <group position={[4.43, 0, 1.93]} rotation={[0, -1.48, 0]}>
                <mesh position={[-0.022, 1.03, -0.37]} castShadow receiveShadow>
                  <boxGeometry args={[0.04, 2.05, 0.74]} />
                  <meshStandardMaterial color="#F2ECE4" roughness={0.45} />
                </mesh>
                <mesh position={[-0.055, 1.0, -0.66]}>
                  <boxGeometry args={[0.026, 0.016, 0.09]} />
                  <meshStandardMaterial color="#2C2825" roughness={0.35} metalness={0.65} />
                </mesh>
              </group>
            )}
          </group>
        );
      })()}

      {/* DOOR_MASTER: Flush cream sliding door slid open for smooth FP walkthrough */}
      <group name="door-master">
        <mesh position={[2.46, 2.165, 2.045]}>
          <boxGeometry args={[0.8, 0.036, 0.1]} />
          <meshStandardMaterial color="#E5D9C8" roughness={0.48} />
        </mesh>
        <mesh position={[2.075, 1.075, 2.045]}>
          <boxGeometry args={[0.028, 2.15, 0.1]} />
          <meshStandardMaterial color="#ECE4D9" roughness={0.48} />
        </mesh>
        <mesh position={[2.845, 1.075, 2.045]}>
          <boxGeometry args={[0.028, 2.15, 0.1]} />
          <meshStandardMaterial color="#ECE4D9" roughness={0.48} />
        </mesh>
        <mesh position={[1.76, 1.065, 1.985]} castShadow receiveShadow>
          <boxGeometry args={[0.74, 2.12, 0.035]} />
          <meshStandardMaterial color="#F4EFE7" roughness={0.42} />
        </mesh>
        <mesh position={[2.08, 1.02, 1.966]}>
          <boxGeometry args={[0.025, 0.14, 0.008]} />
          <meshStandardMaterial color="#B59B7D" roughness={0.32} metalness={0.6} />
        </mesh>
      </group>
    </group>
  );
};

/** Main Entrance Door upper leaf + jambs + black lever handle (belongs to East cutaway upper group) */
const MainDoorUpper: React.FC<{
  onLockedClick: (id: string, label: string, reason?: string) => void;
}> = ({ onLockedClick }) => {
  const upperH = 2.08 - CUTAWAY_H;
  const upperCy = upperH * 0.5;

  return (
    <group
      name="door-main-upper"
      onClick={(e) => {
        if (useModelStore.getState().measureMode) return;
        e.stopPropagation();
        onLockedClick(
          'DOOR_MAIN',
          '單位防火大門（862mm，向室內上方玄關內開）',
          '高曦苑 304 室防火大門位置、門框及內開淨空區受大廈公契及消防條例鎖定，不可移動。'
        );
      }}
    >
      <mesh position={[6.27, 2.08 - CUTAWAY_H, 1.917]}>
        <boxGeometry args={[0.26, 0.045, 0.89]} />
        <meshStandardMaterial color="#E6DFD6" roughness={0.55} />
      </mesh>
      <mesh position={[6.27, upperCy, 1.472]}>
        <boxGeometry args={[0.26, upperH, 0.036]} />
        <meshStandardMaterial color="#E6DFD6" roughness={0.55} />
      </mesh>
      <mesh position={[6.27, upperCy, 2.362]}>
        <boxGeometry args={[0.26, upperH, 0.036]} />
        <meshStandardMaterial color="#E6DFD6" roughness={0.55} />
      </mesh>
      <mesh position={[6.22, upperCy - 0.005, 1.917]} castShadow receiveShadow>
        <boxGeometry args={[0.052, upperH - 0.01, 0.85]} />
        <meshStandardMaterial color="#F1ECE4" roughness={0.48} />
      </mesh>
      <mesh position={[6.192, upperCy - 0.005, 1.917]}>
        <boxGeometry args={[0.004, upperH - 0.06, 0.77]} />
        <meshStandardMaterial color="#E7E0D6" roughness={0.52} />
      </mesh>
      {/* Matte-black door lever handle + deadbolt rosette */}
      <group position={[6.185, 1.02 - CUTAWAY_H, 2.24]}>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.022, 0.022, 0.012, 16]} />
          <meshStandardMaterial color="#252220" roughness={0.35} metalness={0.65} />
        </mesh>
        <mesh position={[-0.03, 0, -0.05]}>
          <boxGeometry args={[0.014, 0.016, 0.11]} />
          <meshStandardMaterial color="#252220" roughness={0.32} metalness={0.7} />
        </mesh>
        <mesh position={[0, -0.075, 0]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.02, 0.02, 0.014, 16]} />
          <meshStandardMaterial color="#252220" roughness={0.35} metalness={0.65} />
        </mesh>
      </group>
    </group>
  );
};

export const WallAndOpenings: React.FC = () => {
  const cameraMode = useModelStore((s) => s.cameraMode);
  const showCutawayWalls = useModelStore((s) => s.showCutawayWalls);
  const showLockOverlay = useModelStore((s) => s.showLockOverlay);
  const lightingPreset = useModelStore((s) => s.lightingPreset);
  const notifyLockedElement = useModelStore((s) => s.notifyLockedElement);

  const textures = useArchitectureTextures();

  // Imperative refs for 360° camera-aware cutaway walls (zero React re-renders per frame!)
  const upperGroupRefs = useRef<Record<CutawaySide, THREE.Group | null>>({
    south: null,
    west: null,
    north: null,
    east: null,
    kitchen_west: null,
  });
  const cutCapRefs = useRef<Record<CutawaySide, THREE.Group | null>>({
    south: null,
    west: null,
    north: null,
    east: null,
    kitchen_west: null,
  });
  const sideStateRef = useRef<Record<CutawaySide, { t: number; cut: boolean }>>({
    south: { t: 0, cut: true },
    west: { t: 1, cut: false },
    north: { t: 1, cut: false },
    east: { t: 1, cut: false },
    kitchen_west: { t: 1, cut: false },
  });

  // Smoothly evaluate camera azimuth/position in useFrame so whichever outer walls sit
  // between the camera and the flat interior lower automatically to 0.48m wainscoting!
  useFrame(({ camera }, delta) => {
    const dynamicCutawayOn = cameraMode === '3d' && showCutawayWalls;
    const dx = camera.position.x - FLAT_CENTER_X;
    const dz = camera.position.z - FLAT_CENTER_Z;
    const horizDist = Math.hypot(dx, dz);
    const nx = horizDist > 0.001 ? dx / horizDist : 0;
    const nz = horizDist > 0.001 ? dz / horizDist : 1;
    const safeDelta = Math.min(delta, 0.05);

    (Object.keys(SIDE_NORMALS) as CutawaySide[]).forEach((side) => {
      const st = sideStateRef.current[side];
      if (!dynamicCutawayOn || horizDist < 1.15) {
        st.cut = false;
      } else {
        const [ox, oz] = SIDE_NORMALS[side];
        const dot = nx * ox + nz * oz;
        // Hysteresis band [0.14 .. 0.24] prevents flicker near corners
        if (!st.cut && dot > 0.24) {
          st.cut = true;
        } else if (st.cut && dot < 0.14) {
          st.cut = false;
        }
      }

      const target = st.cut ? 0 : 1;
      st.t = THREE.MathUtils.damp(st.t, target, 12, safeDelta);
      if (Math.abs(st.t - target) < 0.002) st.t = target;

      const upperGrp = upperGroupRefs.current[side];
      if (upperGrp) {
        upperGrp.scale.y = Math.max(0.001, st.t);
        upperGrp.visible = st.t > 0.03;
      }
      const capGrp = cutCapRefs.current[side];
      if (capGrp) {
        capGrp.visible = dynamicCutawayOn && st.t < 0.85;
      }
    });
  });

  // Precompute wall geometry partitions once (never recomputed per frame!)
  const { wallMap, outerBySide, interiorWalls, windowsBySide } = useMemo(() => {
    const wMap = new Map<string, WallSegment>();
    const bySide: Record<
      CutawaySide,
      Array<{
        wall: WallSegment;
        lowerBoxes: WallSubBox[];
        upperBoxes: WallSubBox[];
        length: number;
        angle: number;
      }>
    > = {
      south: [],
      west: [],
      north: [],
      east: [],
      kitchen_west: [],
    };
    const interior: Array<{
      wall: WallSegment;
      boxes: WallSubBox[];
      length: number;
      angle: number;
    }> = [];

    for (const wall of FRAMING_PLAN.walls) {
      wMap.set(wall.id, wall);
      if (wall.category === 'glass_sliding_partition') continue;
      const side = getWallCutawaySide(wall.id);
      if (side) {
        const lower = buildWallSubBoxes(wall, 0, CUTAWAY_H, FRAMING_PLAN.windows, FRAMING_PLAN.doors);
        const upper = buildWallSubBoxes(wall, CUTAWAY_H, wall.height, FRAMING_PLAN.windows, FRAMING_PLAN.doors);
        bySide[side].push({
          wall,
          lowerBoxes: [...lower.boxes, ...buildPlasterBoxes(wall, lower.boxes)],
          upperBoxes: [...upper.boxes, ...buildPlasterBoxes(wall, upper.boxes)],
          length: lower.length,
          angle: lower.angle,
        });
      } else {
        const full = buildWallSubBoxes(wall, 0, wall.height, FRAMING_PLAN.windows, FRAMING_PLAN.doors);
        interior.push({
          wall,
          boxes: full.boxes,
          length: full.length,
          angle: full.angle,
        });
      }
    }

    const winBySide: Record<CutawaySide, WindowOpening[]> = {
      south: [],
      west: [],
      north: [],
      east: [],
      kitchen_west: [],
    };
    for (const win of FRAMING_PLAN.windows) {
      const side = getWallCutawaySide(win.wallId);
      if (side) winBySide[side].push(win);
    }

    return {
      wallMap: wMap,
      outerBySide: bySide,
      interiorWalls: interior,
      windowsBySide: winBySide,
    };
  }, []);

  const handleLockedClick = (id: string, label: string, reason?: string) => {
    if (useModelStore.getState().measureMode) return;
    notifyLockedElement(id, label, reason);
  };

  const w3Window = FRAMING_PLAN.windows.find((w) => w.isFixedStatutory);

  return (
    <group name="walls-and-openings">
      {/* 1. Single Bedroom Full-Height Reeded Glass Partition (always intact) */}
      <SingleBedroomGlassPartition />

      {/* 2. Interior Partitions & Concrete VBK Wet-Zone Walls (always full 2.52m height) */}
      {interiorWalls.map(({ wall, boxes, length, angle }) => {
        const isKitchenTile = wall.materialHint === 'kitchen_tile';
        const isLockedWall = wall.locked;
        const isVbk = wall.category === 'vbk_wet_zone';

        return (
          <group
            key={wall.id}
            name={wall.id}
            onClick={(e) => {
              if (!isLockedWall || useModelStore.getState().measureMode) return;
              e.stopPropagation();
              handleLockedClick(
                wall.id,
                wall.label,
                isVbk
                  ? '此為高曦苑預製混凝土廚廁組件（Concrete VBK）牆身，內含結構水電喉管，不可拆改。'
                  : '此為主力結構牆／預製外牆，屬 Framing Plan 永久鎖定結構，不可改動或鑿拆。'
              );
            }}
          >
            {boxes.map((box) => (
              <mesh
                key={box.key}
                position={[box.cx, box.cy, box.cz]}
                rotation={[0, angle, 0]}
                castShadow
                receiveShadow
                userData={{ immutable: wall.locked, layer: wall.locked ? 'framing' : 'interior' }}
              >
                <boxGeometry args={[box.sx, box.sy, box.sz]} />
                <meshStandardMaterial
                  color={isKitchenTile ? '#F5F1EB' : FRAMING_PLAN.stylePalette.wallCreamHex}
                  map={isKitchenTile ? textures.kitchenWallTileMap : textures.creamPlasterMap}
                  bumpMap={isKitchenTile ? undefined : textures.creamPlasterBump}
                  bumpScale={0.004}
                  roughness={isKitchenTile ? 0.42 : 0.88}
                  metalness={0.02}
                />
              </mesh>
            ))}

            {/* 2D plan crisp top cap */}
            {cameraMode === '2d' && (
              <mesh
                position={[
                  (wall.start[0] + wall.end[0]) * 0.5,
                  wall.height + 0.004,
                  (wall.start[1] + wall.end[1]) * 0.5,
                ]}
                rotation={[0, angle, 0]}
              >
                <boxGeometry args={[length, 0.006, wall.thickness + 0.004]} />
                <meshStandardMaterial
                  color={
                    showLockOverlay && isLockedWall
                      ? isVbk
                        ? '#D97706'
                        : '#B45309'
                      : isLockedWall
                        ? '#C8BEB1'
                        : '#DFD6CA'
                  }
                  roughness={0.7}
                />
              </mesh>
            )}

            {/* Lock overlay blueprint dashed line */}
            {showLockOverlay && isLockedWall && (
              <Line
                points={[
                  [wall.start[0], wall.height + 0.022, wall.start[1]],
                  [wall.end[0], wall.height + 0.022, wall.end[1]],
                ]}
                color={isVbk ? '#D97706' : '#C2410C'}
                lineWidth={2.2}
                dashed
                dashSize={0.14}
                gapSize={0.08}
              />
            )}
          </group>
        );
      })}

      {/* 3. Outer Structural Perimeter Walls (360° Dynamic Camera-Aware Cutaway Groups) */}
      {(Object.keys(SIDE_NORMALS) as CutawaySide[]).map((side) => {
        const entries = outerBySide[side];
        const sideWindows = windowsBySide[side];

        return (
          <group key={side} name={`outer-perimeter-${side}`}>
            {/* A. Always-visible lower wainscoting band (Y = 0..0.48m) */}
            {entries.map(({ wall, lowerBoxes, angle }) => {
              const isKitchenTile = wall.materialHint === 'kitchen_tile';
              return (
                <group
                  key={`${wall.id}-lower`}
                  onClick={(e) => {
                    if (!wall.locked || useModelStore.getState().measureMode) return;
                    e.stopPropagation();
                    handleLockedClick(
                      wall.id,
                      wall.label,
                      '此為主力結構牆／預製外牆，屬 Framing Plan 永久鎖定結構，不可改動或鑿拆。'
                    );
                  }}
                >
                  {lowerBoxes.map((box) => (
                    <mesh
                      key={box.key}
                      position={[box.cx, box.cy, box.cz]}
                      rotation={[0, angle, 0]}
                      castShadow
                      receiveShadow
                      userData={{ immutable: wall.locked, layer: 'framing' }}
                    >
                      <boxGeometry args={[box.sx, box.sy, box.sz]} />
                      <meshStandardMaterial
                        color={isKitchenTile ? '#F5F1EB' : FRAMING_PLAN.stylePalette.wallCreamHex}
                        map={isKitchenTile ? textures.kitchenWallTileMap : textures.creamPlasterMap}
                        bumpMap={isKitchenTile ? undefined : textures.creamPlasterBump}
                        bumpScale={0.004}
                        roughness={isKitchenTile ? 0.42 : 0.88}
                        metalness={0.02}
                      />
                    </mesh>
                  ))}
                </group>
              );
            })}

            {/* B. Crisp architectural cutaway top cap at Y = 0.48m (visible whenever this side is cut away) */}
            <group
              ref={(el) => {
                cutCapRefs.current[side] = el;
              }}
              visible={false}
            >
              {entries.map(({ wall, length, angle }) => (
                <group key={`${wall.id}-cutcap`}>
                  <mesh
                    position={[
                      (wall.start[0] + wall.end[0]) * 0.5,
                      CUTAWAY_H + 0.004,
                      (wall.start[1] + wall.end[1]) * 0.5,
                    ]}
                    rotation={[0, angle, 0]}
                  >
                    <boxGeometry args={[length, 0.008, wall.thickness + 0.004]} />
                    <meshStandardMaterial
                      color={showLockOverlay ? '#B45309' : '#C9BFB2'}
                      roughness={0.68}
                    />
                  </mesh>
                  {showLockOverlay && (
                    <Line
                      points={[
                        [wall.start[0], CUTAWAY_H + 0.024, wall.start[1]],
                        [wall.end[0], CUTAWAY_H + 0.024, wall.end[1]],
                      ]}
                      color="#C2410C"
                      lineWidth={2.2}
                      dashed
                      dashSize={0.14}
                      gapSize={0.08}
                    />
                  )}
                </group>
              ))}
            </group>

            {/* C. Smoothly animated upper band (Y = 0.48..2.52m, pivoted cleanly at Y = CUTAWAY_H) */}
            <group
              ref={(el) => {
                upperGroupRefs.current[side] = el;
              }}
              position={[0, CUTAWAY_H, 0]}
            >
              {entries.map(({ wall, upperBoxes, length, angle }) => {
                const isKitchenTile = wall.materialHint === 'kitchen_tile';
                return (
                  <group
                    key={`${wall.id}-upper`}
                    onClick={(e) => {
                      if (!wall.locked || useModelStore.getState().measureMode) return;
                      e.stopPropagation();
                      handleLockedClick(
                        wall.id,
                        wall.label,
                        '此為主力結構牆／預製外牆，屬 Framing Plan 永久鎖定結構，不可改動或鑿拆。'
                      );
                    }}
                  >
                    {upperBoxes.map((box) => (
                      <mesh
                        key={box.key}
                        position={[box.cx, box.cy - CUTAWAY_H, box.cz]}
                        rotation={[0, angle, 0]}
                        castShadow
                        receiveShadow
                        userData={{ immutable: wall.locked, layer: 'framing' }}
                      >
                        <boxGeometry args={[box.sx, box.sy, box.sz]} />
                        <meshStandardMaterial
                          color={isKitchenTile ? '#F5F1EB' : FRAMING_PLAN.stylePalette.wallCreamHex}
                          map={isKitchenTile ? textures.kitchenWallTileMap : textures.creamPlasterMap}
                          bumpMap={isKitchenTile ? undefined : textures.creamPlasterBump}
                          bumpScale={0.004}
                          roughness={isKitchenTile ? 0.42 : 0.88}
                          metalness={0.02}
                        />
                      </mesh>
                    ))}

                    {cameraMode === '2d' && (
                      <mesh
                        position={[
                          (wall.start[0] + wall.end[0]) * 0.5,
                          wall.height - CUTAWAY_H + 0.004,
                          (wall.start[1] + wall.end[1]) * 0.5,
                        ]}
                        rotation={[0, angle, 0]}
                      >
                        <boxGeometry args={[length, 0.006, wall.thickness + 0.004]} />
                        <meshStandardMaterial
                          color={showLockOverlay ? '#B45309' : '#C8BEB1'}
                          roughness={0.7}
                        />
                      </mesh>
                    )}

                    {showLockOverlay && (
                      <Line
                        points={[
                          [wall.start[0], wall.height - CUTAWAY_H + 0.022, wall.start[1]],
                          [wall.end[0], wall.height - CUTAWAY_H + 0.022, wall.end[1]],
                        ]}
                        color="#C2410C"
                        lineWidth={2.2}
                        dashed
                        dashSize={0.14}
                        gapSize={0.08}
                      />
                    )}
                  </group>
                );
              })}

              {/* Windows & AC Platforms belonging to this outer side */}
              {sideWindows.map((win) => {
                const parentWall = wallMap.get(win.wallId);
                if (!parentWall) return null;
                return (
                  <WindowAssembly
                    key={win.id}
                    win={win}
                    wall={parentWall}
                    yOffset={CUTAWAY_H}
                    showLockOverlay={showLockOverlay}
                    lightingPreset={lightingPreset}
                    onLockedClick={handleLockedClick}
                  />
                );
              })}

              <DropBeams side={side} yOffset={CUTAWAY_H} translucent={cameraMode === '2d'} />

              {/* Soft sheer cream bedroom curtains flanking W1 & W2 (auto-hide when West cuts away!) */}
              {side === 'west' && cameraMode !== '2d' && (
                <group name="window-sheer-curtains">
                  {[0.24, 1.88].map((zPos, i) => (
                    <mesh key={`w1-curt-${i}`} position={[0.048, 1.28 - CUTAWAY_H, zPos]} castShadow>
                      <boxGeometry args={[0.032, 2.42, 0.22]} />
                      <meshStandardMaterial
                        color="#F7F2EA"
                        transparent
                        opacity={0.78}
                        roughness={0.95}
                      />
                    </mesh>
                  ))}
                  {[2.28, 4.28].map((zPos, i) => (
                    <mesh key={`w2-curt-${i}`} position={[0.048, 1.28 - CUTAWAY_H, zPos]} castShadow>
                      <boxGeometry args={[0.032, 2.42, 0.24]} />
                      <meshStandardMaterial
                        color="#F7F2EA"
                        transparent
                        opacity={0.78}
                        roughness={0.95}
                      />
                    </mesh>
                  ))}
                </group>
              )}

              {/* Main Entrance Door upper leaf + black handle (lowers cleanly with East wall!) */}
              {side === 'east' && <MainDoorUpper onLockedClick={handleLockedClick} />}
            </group>
          </group>
        );
      })}

      {/* 4. Statutory Fixed Window W3 Badge (always crisp world-space overlay when Lock Overlay ON) */}
      {showLockOverlay && w3Window && (
        <Html
          position={[
            (w3Window.start[0] + w3Window.end[0]) * 0.5,
            1.65,
            0.12,
          ]}
          center
          distanceFactor={6.5}
          zIndexRange={[8, 0]}
        >
          <div className="pointer-events-none select-none whitespace-nowrap rounded-full border border-red-400/80 bg-red-950/90 px-2.5 py-1 text-[10px] font-semibold tracking-wide text-amber-100 shadow-lg backdrop-blur-sm">
            🔒 W3 法定固定窗 (DMC 不可開啟)
          </div>
        </Html>
      )}

      {/* 5. Interior Doors + Main Door Lower Threshold/Mat/Slippers */}
      <InteriorAndLowerDoors onLockedClick={handleLockedClick} />
    </group>
  );
};
