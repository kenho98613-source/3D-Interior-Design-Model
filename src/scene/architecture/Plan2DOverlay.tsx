import React, { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import { useModelStore, usePlan } from '../../store/useModelStore';
import { doorStyleOf } from '../../data/doorStyles';
import { DOOR_COLOURS } from '../../export/floorPlan';
import { doorSymbol } from '../../interior/doorSymbol';
import type { DoorOpening, Vec2Tuple } from '../../types/model';

function buildArcPoints(
  hx: number,
  hz: number,
  radius: number,
  startRad: number,
  endRad: number,
  y = 0.022,
  steps = 20
): [number, number, number][] {
  const pts: [number, number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const t = startRad + (endRad - startRad) * (i / steps);
    pts.push([hx + Math.cos(t) * radius, y, hz + Math.sin(t) * radius]);
  }
  return pts;
}

const DoorLines: React.FC<{ door: DoorOpening; thickness: number; locked: boolean }> = ({
  door,
  thickness,
  locked,
}) => {
  if (!door.leaf) return null;
  const { leaves, arc, track } = doorSymbol(door, thickness);
  const colour = DOOR_COLOURS[doorStyleOf(door.leaf.style).finish].line;
  const at = (y: number, path: readonly Vec2Tuple[]) => path.map(([x, z]): [number, number, number] => [x, y, z]);
  return (
    <group name={`plan-symbol-${door.id}`}>
      {[track, arc].map(
        (path, i) =>
          path.length > 0 && (
            <Line
              key={i}
              points={at(0.03, path)}
              color={locked ? '#D97706' : colour}
              lineWidth={1.4}
              dashed
              dashSize={0.08}
              gapSize={0.04}
            />
          )
      )}
      {leaves.map((leaf, i) => (
        <Line key={i} points={at(0.035, [...leaf, leaf[0]])} color={locked ? '#B45309' : colour} lineWidth={1.8} />
      ))}
    </group>
  );
};

const DimensionLine: React.FC<{
  start: [number, number];
  end: [number, number];
  label: string;
  y?: number;
}> = ({ start, end, label, y = 0.05 }) => {
  const dx = end[0] - start[0];
  const dz = end[1] - start[1];
  const len = Math.hypot(dx, dz) || 1;
  const nx = -dz / len;
  const nz = dx / len;
  const tick = 0.09;
  const mx = (start[0] + end[0]) * 0.5;
  const mz = (start[1] + end[1]) * 0.5;

  return (
    <group>
      <Line
        points={[
          [start[0], y, start[1]],
          [end[0], y, end[1]],
        ]}
        color="#7A6A58"
        lineWidth={1.3}
      />
      <Line
        points={[
          [start[0] - nx * tick, y, start[1] - nz * tick],
          [start[0] + nx * tick, y, start[1] + nz * tick],
        ]}
        color="#7A6A58"
        lineWidth={1.3}
      />
      <Line
        points={[
          [end[0] - nx * tick, y, end[1] - nz * tick],
          [end[0] + nx * tick, y, end[1] + nz * tick],
        ]}
        color="#7A6A58"
        lineWidth={1.3}
      />
      <Html position={[mx, y + 0.02, mz]} center zIndexRange={[8, 0]}>
        <div className="pointer-events-none select-none whitespace-nowrap rounded bg-[#F7F2EA]/92 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-tight text-[#594A3B] shadow-sm ring-1 ring-[#D9CBB9]">
          {label}
        </div>
      </Html>
    </group>
  );
};

export const Plan2DOverlay: React.FC = () => {
  const cameraMode = useModelStore((s) => s.cameraMode);
  const showLockOverlay = useModelStore((s) => s.showLockOverlay);

  const plan = usePlan();
  const is2D = cameraMode === '2d';
  const showDoorSymbols = is2D || showLockOverlay;

  const { mainArc, mainLeaf } = useMemo(() => {
    // DOOR_MAIN: hinged inward-up swing arc at (6.165, 1.486), r = 0.862
    const mArc = buildArcPoints(6.165, 1.486, 0.862, Math.PI / 2, Math.PI, 0.025);
    const mLeaf: [number, number, number][] = [
      [6.165, 0.025, 1.486],
      [6.165 - 0.862, 0.025, 1.486],
    ];
    return { mainArc: mArc, mainLeaf: mLeaf };
  }, []);

  if (!is2D && !showLockOverlay) return null;

  const labels = [
    ...plan.rooms
      .filter((room) => !room.mergedWith)
      .map((room) => ({
        id: room.id,
        bounds: room.bounds,
        title: `${room.locked ? '🔒 ' : ''}${room.nameZh}`,
        detail: `${room.id === 'helper' ? '閣樓床及床下櫃，全部可移動' : room.nameEn} · ${room.areaSqft} ft²`,
      })),
    ...plan.extraZones.map((zone) => ({
      id: zone.id,
      bounds: zone.bounds,
      title: zone.nameZh,
      detail: `${zone.areaSqft} ft²`,
    })),
  ];

  return (
    <group name="plan-2d-and-lock-overlay">
      {/* 1. Architectural 2D Door Symbols (Main Door swing arc, then every other door as it is set) */}
      {showDoorSymbols && (
        <group name="door-plan-symbols">
          {/* Main Entrance Door inward-up swing arc */}
          <Line
            points={mainArc}
            color={showLockOverlay ? '#C2410C' : '#6B5A49'}
            lineWidth={1.6}
            dashed
            dashSize={0.08}
            gapSize={0.05}
          />
          <Line
            points={mainLeaf}
            color={showLockOverlay ? '#C2410C' : '#6B5A49'}
            lineWidth={1.8}
          />

          {plan.doors.map((door) =>
            door.id === 'DOOR_MAIN' ? null : (
              <DoorLines
                key={door.id}
                door={door}
                thickness={plan.walls.find((w) => w.id === door.wallId)!.thickness}
                locked={showLockOverlay}
              />
            )
          )}
        </group>
      )}

      {/* 2. Subtle Lock Overlay Floor Zones (Main Door Clearance + VBK Bathroom & Kitchen) */}
      {showLockOverlay && (
        <group name="lock-overlay-zones">
          <mesh position={[5.74, 0.015, 1.9]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.84, 0.94]} />
            <meshBasicMaterial color="#EA580C" transparent opacity={0.14} depthWrite={false} />
          </mesh>
          <mesh position={[3.695, 0.015, 1.0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.45, 1.98]} />
            <meshBasicMaterial color="#D97706" transparent opacity={0.1} depthWrite={false} />
          </mesh>
          <mesh position={[5.327, 0.015, -0.34]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[1.65, 2.04]} />
            <meshBasicMaterial color="#D97706" transparent opacity={0.1} depthWrite={false} />
          </mesh>
        </group>
      )}

      {/* 3. Crisp 2D Architectural Room Labels & Dimension Ticks (cameraMode === '2d' ONLY) */}
      {is2D && (
        <group name="plan-2d-annotations">
          {labels.map(({ id, bounds, title, detail }) => (
            <Html
              key={id}
              position={[(bounds.minX + bounds.maxX) * 0.5, 2.65, (bounds.minZ + bounds.maxZ) * 0.5]}
              center
              zIndexRange={[8, 0]}
            >
              <div className="pointer-events-none select-none rounded-lg border border-[#D8CBB8]/90 bg-[#FCF9F4]/88 px-2.5 py-1 text-center shadow-sm backdrop-blur-[2px]">
                <div className="whitespace-nowrap text-[11px] font-semibold tracking-wide text-[#3D3127]">{title}</div>
                <div className="whitespace-nowrap text-[9px] font-medium text-[#7B6B5B]">{detail}</div>
              </div>
            </Html>
          ))}

          {/* Architectural Dimension Ticks */}
          <DimensionLine start={[0, 5.08]} end={[6.165, 5.08]} label="6,165 mm" />
          <DimensionLine start={[-0.98, 0]} end={[-0.98, 4.525]} label="4,525 mm" />
          <DimensionLine start={[0, -0.52]} end={[2.875, -0.52]} label="2,875 mm" />
          <DimensionLine start={[4.49, -1.78]} end={[6.165, -1.78]} label="1,675 mm (VBK 梗廚)" />
          <DimensionLine start={[6.75, 2.348]} end={[6.75, 4.525]} label="2,177 mm 實牆" />
        </group>
      )}
    </group>
  );
};
