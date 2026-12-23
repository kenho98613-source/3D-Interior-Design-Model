import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { moveDoor, moveWall, moveWallEnd, removePart, sideClearances } from '../../interior/edit';
import { doorFrame, solidRuns, spanOf, thicknessOf } from '../../interior/geometry';
import { partitionDoorId } from '../../interior/livePlan';
import { FRAMING_PLAN, useModelStore, usePlan } from '../../store/useModelStore';
import type { DoorOpening, InteriorLayout, PartitionWall, SelectedPart } from '../../types/model';
import { DoorAssembly } from './DoorAssembly';
import { useArchitectureTextures } from './materials';
import { clickIsForFurniture, furnitureIsInFront, OPENING, useWallFade, WallMaterial } from './WallMaterial';

const HEIGHT = FRAMING_PLAN.netCeilingHeightM;
const DRAG_START_PX = 6;
const MAX_GLASS_PANEL_M = 0.75;
const FRAME_COLOR = '#D7C7B2';
const ACCENT = '#C26A27';

const isSame = (a: SelectedPart | null, b: SelectedPart) => a?.type === b.type && a.id === b.id;

/** What a drag does: the layout after the pointer went from `from` to `to` on the plan */
type DragEdit = (before: InteriorLayout, from: THREE.Vector3, to: THREE.Vector3) => InteriorLayout;

/** Pointer-down handler that edits the walls while the pointer moves, as one undo step */
function usePlanDrag(edit: DragEdit): {
  dragging: boolean;
  onPointerDown: (e: ThreeEvent<PointerEvent>) => void;
} {
  const { camera, gl } = useThree();
  const [dragging, setDragging] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);
  const editRef = useRef(edit);
  editRef.current = edit;

  useEffect(() => () => stopRef.current?.(), []);

  const onPointerDown = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      const store = useModelStore.getState();
      if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) return;
      if (store.cameraMode === 'fp' || store.measureMode) return;
      e.stopPropagation();
      stopRef.current?.();

      // Follow the pointer at the height it grabbed, so the wall stays under it in 3D
      const plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -e.point.y);
      const ray = new THREE.Raycaster();
      const pointAt = (clientX: number, clientY: number) => {
        const rect = gl.domElement.getBoundingClientRect();
        ray.setFromCamera(
          new THREE.Vector2(
            ((clientX - rect.left) / rect.width) * 2 - 1,
            -((clientY - rect.top) / rect.height) * 2 + 1
          ),
          camera
        );
        return ray.ray.intersectPlane(plane, new THREE.Vector3());
      };

      const { pointerId, clientX: startX, clientY: startY } = e;
      const from = e.point.clone();
      const before = store.interior;
      let last = before;
      let moved = false;

      // Claimed at once: the orbit controls must not start turning the view
      store.setIsDraggingFurniture(true);

      const stop = () => {
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onUp);
        window.removeEventListener('pointercancel', onUp);
        window.removeEventListener('pointerdown', stop, true);
        window.removeEventListener('blur', stop);
        stopRef.current = null;
        setDragging(false);
        document.body.style.cursor = 'auto';
        useModelStore.getState().setIsDraggingFurniture(false);
      };
      const onUp = (ev: PointerEvent) => {
        if (ev.pointerId === pointerId) stop();
      };
      const onMove = (ev: PointerEvent) => {
        if (ev.pointerId !== pointerId) return;
        if (!moved && Math.hypot(ev.clientX - startX, ev.clientY - startY) <= DRAG_START_PX) return;
        const to = pointAt(ev.clientX, ev.clientY);
        if (!to) return;
        const next = editRef.current(before, from, to);
        if (!moved && next === before) return;
        const { interior, setInterior } = useModelStore.getState();
        // Undone or deleted during the drag: let go
        if (interior !== last) return stop();
        setInterior(next, !moved);
        last = next;
        if (!moved) {
          moved = true;
          setDragging(true);
          document.body.style.cursor = 'grabbing';
        }
      };

      window.addEventListener('pointermove', onMove);
      window.addEventListener('pointerup', onUp);
      window.addEventListener('pointercancel', onUp);
      // A second finger means pinch-zoom
      window.addEventListener('pointerdown', stop, true);
      window.addEventListener('blur', stop);
      stopRef.current = stop;
    },
    [camera, gl]
  );

  return { dragging, onPointerDown };
}

/** Click to select, then drag; the first click never moves anything */
function usePart(part: SelectedPart, edit: DragEdit) {
  const selected = useModelStore((s) => isSame(s.selectedPart, part));
  const drag = usePlanDrag(edit);
  return {
    selected,
    dragging: drag.dragging,
    handlers: {
      // Once selected, the wall wins from furniture behind it, but not from furniture before it
      onPointerDown: selected
        ? (e: ThreeEvent<PointerEvent>) => {
            if (!furnitureIsInFront(e)) drag.onPointerDown(e);
          }
        : undefined,
      onClick: (e: ThreeEvent<MouseEvent>) => {
        const { cameraMode, measureMode, selectPart } = useModelStore.getState();
        if (e.delta > DRAG_START_PX) {
          // The end of a drag is not a click on whatever is behind the wall
          if (selected) e.stopPropagation();
          return;
        }
        if (cameraMode === 'fp' || measureMode || clickIsForFurniture(e)) return;
        e.stopPropagation();
        selectPart(part);
      },
      onPointerOver: (e: ThreeEvent<PointerEvent>) => {
        const { cameraMode, measureMode } = useModelStore.getState();
        if (cameraMode === 'fp' || measureMode || clickIsForFurniture(e)) return;
        document.body.style.cursor = selected ? 'grab' : 'pointer';
      },
      onPointerOut: () => {
        if (!useModelStore.getState().isDraggingFurniture) document.body.style.cursor = 'auto';
      },
    },
  };
}

const FrameBar: React.FC<{ at: [number, number, number]; size: [number, number, number] }> = ({ at, size }) => (
  <mesh position={at} castShadow>
    <boxGeometry args={size} />
    <meshStandardMaterial color={FRAME_COLOR} roughness={0.35} metalness={0.45} />
  </mesh>
);

/** Full-height reeded glass in slim frames. Local X runs along the wall from its start. */
const GlassPartition: React.FC<{ wall: PartitionWall; length: number }> = ({ wall, length }) => {
  const textures = useArchitectureTextures();
  const fade = useWallFade();
  const { door } = wall;
  const posts = [0.018, length - 0.018, ...(door ? [door.offset, door.offset + door.width] : [])];
  return (
    <>
      <FrameBar at={[length / 2, 0.006, 0]} size={[length, 0.012, 0.042]} />
      <FrameBar at={[length / 2, HEIGHT - 0.024, 0]} size={[length, 0.048, 0.052]} />
      {posts.map((x, i) => (
        <FrameBar key={i} at={[x, HEIGHT / 2, 0]} size={[0.036, HEIGHT, 0.05]} />
      ))}
      {solidRuns(wall).flatMap(([a, b]) => {
        const count = Math.max(1, Math.ceil((b - a) / MAX_GLASS_PANEL_M));
        const width = (b - a) / count;
        if (width < 0.06) return [];
        return Array.from({ length: count }, (_, i) => {
          const x = a + width * (i + 0.5);
          return (
            <group key={`${a}-${i}`} position={[x, 0, 0]}>
              {i > 0 && <FrameBar at={[-width / 2, HEIGHT / 2, 0]} size={[0.028, HEIGHT, 0.042]} />}
              <FrameBar at={[0, 0.92, 0]} size={[width - 0.03, 0.02, 0.034]} />
              <FrameBar at={[0, 0.032, 0]} size={[width - 0.02, 0.04, 0.036]} />
              <mesh position={[0, HEIGHT / 2, 0]}>
                <boxGeometry args={[width - 0.04, HEIGHT - 0.1, 0.012]} />
                <meshPhysicalMaterial
                  color="#FBF7EF"
                  transparent
                  opacity={fade.transparent ? 0.2 : 0.46}
                  roughness={0.18}
                  metalness={0.05}
                  transmission={fade.transparent ? 0 : 0.35}
                  bumpMap={textures.reededGlassBump}
                  bumpScale={0.012}
                  alphaMap={textures.reededGlassAlpha}
                  depthWrite={false}
                />
              </mesh>
            </group>
          );
        });
      })}
    </>
  );
};

/** Plastered partition with skirting on both faces */
const SolidPartition: React.FC<{ wall: PartitionWall; doorHeight: number }> = ({ wall, doorHeight }) => {
  const fade = useWallFade();
  const thickness = thicknessOf(wall);
  const { door } = wall;
  const boxes = solidRuns(wall).map(([a, b]) => ({ x: (a + b) / 2, y: HEIGHT / 2, w: b - a, h: HEIGHT }));
  const runs = [...boxes];
  if (door) {
    boxes.push({
      x: door.offset + door.width / 2,
      y: (doorHeight + HEIGHT) / 2,
      w: door.width,
      h: HEIGHT - doorHeight,
    });
  }
  return (
    <>
      {boxes.map((b, i) => (
        <mesh key={i} position={[b.x, b.y, 0]} castShadow={!fade.transparent} receiveShadow>
          <boxGeometry args={[b.w, b.h, thickness]} />
          <WallMaterial />
        </mesh>
      ))}
      {runs.map((b, i) => (
        <mesh key={`skirting-${i}`} position={[b.x, 0.032, 0]}>
          <boxGeometry args={[b.w, 0.064, thickness + 0.012]} />
          <meshStandardMaterial
            key={fade.transparent ? 'faded' : 'solid'}
            color="#EFE7DC"
            roughness={0.5}
            {...fade}
          />
        </mesh>
      ))}
    </>
  );
};

/** Ball on one end of the selected wall, to make it longer or shorter */
const EndHandle: React.FC<{ wall: PartitionWall; end: 'start' | 'end'; x: number; y: number }> = ({
  wall,
  end,
  x,
  y,
}) => {
  const { axis, from, to } = spanOf(wall);
  const grabbed = useRef(0);
  const drag = usePlanDrag((before, a, b) =>
    moveWallEnd(before, wall.id, end, grabbed.current + b[axis] - a[axis], true)
  );
  return (
    <mesh
      position={[x, y, 0]}
      renderOrder={20}
      onPointerDown={(e) => {
        grabbed.current = end === 'start' ? from : to;
        drag.onPointerDown(e);
      }}
      onClick={(e) => e.stopPropagation()}
      onPointerOver={() => {
        document.body.style.cursor = axis === 'x' ? 'ew-resize' : 'ns-resize';
      }}
      onPointerOut={() => {
        if (!useModelStore.getState().isDraggingFurniture) document.body.style.cursor = 'auto';
      }}
    >
      <sphereGeometry args={[0.085, 20, 16]} />
      <meshBasicMaterial color={ACCENT} depthTest={false} transparent toneMapped={false} />
    </mesh>
  );
};

const formatMm = (m: number) => Math.round(m * 1000).toLocaleString('en-US');

/** Clear widths on both sides of the selected wall, updated while it moves */
const Clearances: React.FC<{ wall: PartitionWall }> = ({ wall }) => {
  const interior = useModelStore((s) => s.interior);
  const { axis, from, to, at } = spanOf(wall);
  const { low, high } = sideClearances(interior, wall);
  const middle = (from + to) / 2;
  const half = thicknessOf(wall) / 2;
  const labels = [
    { value: low, across: at - half - Math.min(low / 2, 0.45) },
    { value: high, across: at + half + Math.min(high / 2, 0.45) },
  ];
  return (
    <>
      {labels.map(({ value, across }, i) =>
        value < 0.01 ? null : (
          <Html
            key={i}
            position={axis === 'x' ? [middle, HEIGHT + 0.1, across] : [across, HEIGHT + 0.1, middle]}
            center
            zIndexRange={[9, 0]}
          >
            <div className="pointer-events-none select-none whitespace-nowrap rounded-full bg-[#9E5220] px-2 py-0.5 font-mono text-[11px] font-semibold text-white shadow">
              {axis === 'x' ? (i === 0 ? '↑' : '↓') : i === 0 ? '←' : '→'} {formatMm(value)} mm
            </div>
          </Html>
        )
      )}
    </>
  );
};

const PartitionDoorNode: React.FC<{ door: DoorOpening; wall: PartitionWall }> = ({ door, wall }) => {
  const { axis } = spanOf(wall);
  const { selected, handlers } = usePart({ type: 'door', id: door.id }, (before, a, b) => {
    const old = before.partitions.find((w) => w.id === wall.id)?.door;
    return old ? moveDoor(before, wall.id, old.offset + old.width / 2 + b[axis] - a[axis], true) : before;
  });
  return (
    <group name={`door-${door.id}`} {...handlers}>
      <DoorAssembly door={door} thickness={thicknessOf(wall)} frame={wall.kind === 'solid'} />
      <OpeningPane door={door} thickness={thicknessOf(wall)} selected={selected} />
    </group>
  );
};

/** Makes the empty opening clickable, and tints it while the door is selected */
export const OpeningPane: React.FC<{ door: DoorOpening; thickness: number; selected: boolean }> = ({
  door,
  thickness,
  selected,
}) => {
  const { centre, along } = doorFrame(door);
  const cameraMode = useModelStore((s) => s.cameraMode);
  return (
    <group position={[centre[0], 0, centre[1]]} rotation={[0, -Math.atan2(along[1], along[0]), 0]}>
      <mesh position={[0, door.height / 2, 0]} visible={cameraMode !== 'fp'} userData={OPENING}>
        <boxGeometry args={[door.width - 0.03, door.height - 0.03, thickness + (selected ? 0.03 : 0)]} />
        <meshBasicMaterial color={ACCENT} transparent opacity={selected ? 0.3 : 0} depthWrite={false} />
      </mesh>
      {/* From above, the wall over the door would hide it */}
      {cameraMode === '2d' && (
        <mesh position={[0, HEIGHT + 0.014, 0]}>
          <boxGeometry args={[door.width, 0.008, thickness + 0.03]} />
          <meshBasicMaterial color={selected ? ACCENT : '#FFFDF8'} toneMapped={false} />
        </mesh>
      )}
    </group>
  );
};

const PartitionNode: React.FC<{ wall: PartitionWall; door: DoorOpening | null }> = ({ wall, door }) => {
  const cameraMode = useModelStore((s) => s.cameraMode);
  const { axis, from, to, at } = spanOf(wall);
  const length = to - from;
  const thickness = thicknessOf(wall);
  const across = axis === 'x' ? 'z' : 'x';
  const { selected, handlers } = usePart({ type: 'wall', id: wall.id }, (before, a, b) => {
    const old = before.partitions.find((w) => w.id === wall.id);
    return old ? moveWall(before, wall.id, spanOf(old).at + b[across] - a[across], true) : before;
  });
  const handleY = cameraMode === '2d' ? HEIGHT + 0.05 : 1.1;

  return (
    <group name={`partition-${wall.id}`}>
      <group position={axis === 'x' ? [from, 0, at] : [at, 0, from]} rotation={[0, axis === 'x' ? 0 : -Math.PI / 2, 0]}>
        <group {...handlers}>
          {wall.kind === 'glass' ? (
            <GlassPartition wall={wall} length={length} />
          ) : (
            <SolidPartition wall={wall} doorHeight={door?.height ?? 0} />
          )}
          {cameraMode === '2d' && (
            <mesh position={[length / 2, HEIGHT + 0.004, 0]}>
              <boxGeometry args={[length, 0.006, thickness + 0.004]} />
              <meshStandardMaterial color={selected ? ACCENT : wall.kind === 'glass' ? '#A9CBDD' : '#DFD6CA'} roughness={0.7} />
            </mesh>
          )}
          {/* Wider than the wall, so that a finger can hit it; also carries the selection tint */}
          {solidRuns(wall).map(([a, b]) => (
            <mesh key={a} position={[(a + b) / 2, HEIGHT / 2, 0]} userData={OPENING}>
              <boxGeometry args={[b - a, HEIGHT + 0.01, thickness + 0.05]} />
              <meshBasicMaterial color={ACCENT} transparent opacity={selected ? 0.16 : 0} depthWrite={false} />
            </mesh>
          ))}
        </group>
        {selected && (
          <>
            <EndHandle wall={wall} end="start" x={0} y={handleY} />
            <EndHandle wall={wall} end="end" x={length} y={handleY} />
          </>
        )}
      </group>
      {door && <PartitionDoorNode door={door} wall={wall} />}
      {selected && <Clearances wall={wall} />}
    </group>
  );
};

/** Movable partitions with their doors. Click one to select it, then drag it. */
export const PartitionLayer: React.FC = () => {
  const partitions = useModelStore((s) => s.interior.partitions);
  const plan = usePlan();
  const doors = useMemo(() => new Map(plan.doors.map((d) => [d.id, d])), [plan]);

  // Escape lets go of the selected wall or door, Delete removes it if it may be removed
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const { selectedPart: part, interior, cameraMode, measureMode, selectPart, setInterior } =
        useModelStore.getState();
      const target = e.target as HTMLElement | null;
      if (!part || cameraMode === 'fp' || measureMode || target?.closest('input, textarea, select, [contenteditable]')) return;
      if (e.key === 'Escape') {
        selectPart(null);
      } else if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        const next = removePart(interior, part);
        if (next === interior) return;
        setInterior(next, true);
        selectPart(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <group name="movable-partitions">
      {partitions.map((wall) => (
        <PartitionNode key={wall.id} wall={wall} door={doors.get(partitionDoorId(wall.id)) ?? null} />
      ))}
    </group>
  );
};
