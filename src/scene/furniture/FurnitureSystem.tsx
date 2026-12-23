import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useThree, type ThreeEvent } from '@react-three/fiber';
import * as THREE from 'three';
import { dimensionsOf, headroomOf, isHung, settle, sizedItem } from '../../furniture/placement';
import { currentPlan, useModelStore } from '../../store/useModelStore';
import type { FurnitureCatalogItem, FurnitureInstance } from '../../types/model';
import { ProceduralFurnitureMesh } from './ProceduralFurnitureMesh';
import { SelectionGizmo } from './SelectionGizmo';

const UP = new THREE.Vector3(0, 1, 0);
const DRAG_ACTIVATION_PX = 6;

interface PointerTrackerRefs {
  activePointers: React.MutableRefObject<Set<number>>;
  multiTouchActive: React.MutableRefObject<boolean>;
  abortActiveGesture: React.MutableRefObject<(() => void) | null>;
}

interface FurnitureNodeProps {
  instance: FurnitureInstance;
  item: FurnitureCatalogItem;
  selected: boolean;
  interactive: boolean;
  pointerTracker: PointerTrackerRefs;
  /** All pieces under the pointer, nearest first */
  onSelect: (instanceIds: string[]) => void;
}

const FurnitureNode: React.FC<FurnitureNodeProps> = ({
  instance,
  item: catalogItem,
  selected,
  interactive,
  pointerTracker,
  onSelect,
}) => {
  // Same object until the size really changes, so that moving a piece does not rebuild its model
  const { width, depth, height } = dimensionsOf(catalogItem, instance);
  const { options } = instance;
  const headroom = headroomOf(catalogItem, instance);
  const item = useMemo(
    () => ({ ...sizedItem(catalogItem, instance), dimensions: { width, depth, height } }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `instance` also changes on every move
    [catalogItem, width, depth, height, options, headroom]
  );

  const { camera, gl } = useThree();

  const [isDraggingThis, setIsDraggingThis] = useState(false);
  const [isRotatingThis, setIsRotatingThis] = useState(false);
  const [blockedBy, setBlockedBy] = useState<string | null>(null);

  const raycasterRef = useRef(new THREE.Raycaster());
  const ndcRef = useRef(new THREE.Vector2());
  const hitPointRef = useRef(new THREE.Vector3());
  const planeRef = useRef(new THREE.Plane());
  const cleanupDragRef = useRef<(() => void) | null>(null);
  const bumpTimerRef = useRef<number | null>(null);

  // Clean up any active window listeners if component unmounts, deselects, or switches to FP mode
  useEffect(() => {
    if ((!interactive || !selected) && cleanupDragRef.current) {
      cleanupDragRef.current();
      cleanupDragRef.current = null;
    }
    return () => {
      if (cleanupDragRef.current) {
        cleanupDragRef.current();
        cleanupDragRef.current = null;
      }
      if (bumpTimerRef.current !== null) {
        window.clearTimeout(bumpTimerRef.current);
        bumpTimerRef.current = null;
      }
    };
  }, [interactive, selected]);

  const intersectLevelFromClient = useCallback(
    (clientX: number, clientY: number, levelY = 0): THREE.Vector3 | null => {
      const rect = gl.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      ndcRef.current.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      raycasterRef.current.setFromCamera(ndcRef.current, camera);
      const hit = raycasterRef.current.ray.intersectPlane(
        planeRef.current.set(UP, -levelY),
        hitPointRef.current
      );
      return hit;
    },
    [camera, gl]
  );

  /**
   * Mobile-safe drag arming:
   * - Unselected items NEVER arm drag or disable OrbitControls (transparent to 1-finger orbit & 2-finger pinch-zoom).
   * - Already-selected items arm on single primary pointerdown, and ONLY enter drag (`setIsDraggingFurniture(true)`)
   *   once that single pointer moves > 6px while no second finger is down.
   * - If a 2nd finger touches down at any point, drag aborts immediately and OrbitControls handles pinch-zoom.
   */
  const handlePointerDownSelected = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!interactive || !selected || instance.locked) return;
      if (!e.isPrimary) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Never hijack multi-touch pinch-zoom
      if (
        pointerTracker.multiTouchActive.current ||
        pointerTracker.activePointers.current.size > 1
      ) {
        return;
      }

      // Cancel any previous drag cleanly
      if (cleanupDragRef.current) {
        cleanupDragRef.current();
        cleanupDragRef.current = null;
      }

      // A hanging cabinet must follow the pointer at its own height, not at the floor
      const levelY = isHung(item) ? e.point.y : 0;
      const startHit = intersectLevelFromClient(e.clientX, e.clientY, levelY);
      if (!startHit) return;

      const dragPointerId = e.pointerId;
      const offsetX = instance.position[0] - startHit.x;
      const offsetZ = instance.position[2] - startHit.z;
      const fixedY = instance.position[1];
      const startClientX = e.clientX;
      const startClientY = e.clientY;
      let hasMoved = false;
      let snapshotCommitted = false;
      let finished = false;

      if (bumpTimerRef.current !== null) {
        window.clearTimeout(bumpTimerRef.current);
        bumpTimerRef.current = null;
      }

      const finishDrag = (aborted = false) => {
        if (finished) return;
        finished = true;

        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerEnd);
        window.removeEventListener('pointercancel', onPointerEnd);
        window.removeEventListener('lostpointercapture', onPointerEnd);
        window.removeEventListener('blur', onWindowAbort);
        window.removeEventListener('touchcancel', onWindowAbort);

        cleanupDragRef.current = null;
        if (pointerTracker.abortActiveGesture.current === abortDrag) {
          pointerTracker.abortActiveGesture.current = null;
        }

        setIsDraggingThis(false);
        document.body.style.cursor = 'auto';
        useModelStore.getState().setIsDraggingFurniture(false);

        if (aborted) {
          setBlockedBy(null);
        } else {
          // Keep wall-bump hint briefly visible if drag ended against a locked wall
          bumpTimerRef.current = window.setTimeout(() => {
            setBlockedBy(null);
            bumpTimerRef.current = null;
          }, 650);
        }
      };

      const abortDrag = () => finishDrag(true);
      const onWindowAbort = () => finishDrag(true);
      const onPointerEnd = (ev: PointerEvent) => {
        if (ev.pointerId === dragPointerId || pointerTracker.activePointers.current.size === 0) {
          finishDrag(false);
        }
      };

      const onPointerMove = (ev: PointerEvent) => {
        if (finished) return;

        // Abort immediately if a second finger joins for pinch-zoom
        if (
          pointerTracker.multiTouchActive.current ||
          pointerTracker.activePointers.current.size > 1
        ) {
          finishDrag(true);
          return;
        }

        if (ev.pointerId !== dragPointerId) return;

        const distPx = Math.hypot(
          ev.clientX - startClientX,
          ev.clientY - startClientY
        );
        if (!hasMoved && distPx <= DRAG_ACTIVATION_PX) return;

        if (!hasMoved) {
          hasMoved = true;
          setIsDraggingThis(true);
          document.body.style.cursor = 'grabbing';
          useModelStore.getState().setIsDraggingFurniture(true);
        }

        const hit = intersectLevelFromClient(ev.clientX, ev.clientY, levelY);
        if (!hit) return;

        const latestStore = useModelStore.getState();
        const latestInst = latestStore.furniture.find(
          (f) => f.instanceId === instance.instanceId
        );
        if (!latestInst) return;

        if (!snapshotCommitted) {
          latestStore.commitHistorySnapshot();
          snapshotCommitted = true;
        }

        const desiredX = hit.x + offsetX;
        const desiredZ = hit.z + offsetZ;
        const snap = latestStore.snapGridMeters;
        const snappedX =
          snap > 0 ? Math.round(desiredX / snap) * snap : desiredX;
        const snappedZ =
          snap > 0 ? Math.round(desiredZ / snap) * snap : desiredZ;

        // Evaluate collision clamp to drive live wall-bump feedback
        setBlockedBy(settle(latestInst, item, currentPlan(), snappedX, snappedZ).blockedBy);

        latestStore.moveFurniture(
          instance.instanceId,
          [desiredX, fixedY, desiredZ],
          false
        );
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerEnd);
      window.addEventListener('pointercancel', onPointerEnd);
      window.addEventListener('lostpointercapture', onPointerEnd);
      window.addEventListener('blur', onWindowAbort);
      window.addEventListener('touchcancel', onWindowAbort);
      cleanupDragRef.current = abortDrag;
      pointerTracker.abortActiveGesture.current = abortDrag;
    },
    [interactive, selected, instance, item, pointerTracker, intersectLevelFromClient]
  );

  const handleStartRotate = useCallback(
    (e: ThreeEvent<PointerEvent>) => {
      if (!interactive || instance.locked || !e.isPrimary) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;

      // Never hijack multi-touch pinch-zoom
      if (
        pointerTracker.multiTouchActive.current ||
        pointerTracker.activePointers.current.size > 1
      ) {
        return;
      }

      e.stopPropagation();

      if (cleanupDragRef.current) {
        cleanupDragRef.current();
        cleanupDragRef.current = null;
      }

      const startHit = intersectLevelFromClient(e.clientX, e.clientY);
      if (!startHit) return;

      const rotatePointerId = e.pointerId;
      const store = useModelStore.getState();
      store.setIsDraggingFurniture(true);
      setIsRotatingThis(true);
      document.body.style.cursor = 'grabbing';

      const cx = instance.position[0];
      const cz = instance.position[2];
      const initialPointerAngle = Math.atan2(startHit.x - cx, startHit.z - cz);
      const angleOffset = instance.rotationY - initialPointerAngle;
      let snapshotCommitted = false;
      let finished = false;

      if (bumpTimerRef.current !== null) {
        window.clearTimeout(bumpTimerRef.current);
        bumpTimerRef.current = null;
      }

      const finishRotate = (aborted = false) => {
        if (finished) return;
        finished = true;

        window.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerEnd);
        window.removeEventListener('pointercancel', onPointerEnd);
        window.removeEventListener('lostpointercapture', onPointerEnd);
        window.removeEventListener('blur', onWindowAbort);
        window.removeEventListener('touchcancel', onWindowAbort);

        cleanupDragRef.current = null;
        if (pointerTracker.abortActiveGesture.current === abortRotate) {
          pointerTracker.abortActiveGesture.current = null;
        }

        setIsRotatingThis(false);
        document.body.style.cursor = 'auto';
        useModelStore.getState().setIsDraggingFurniture(false);

        if (aborted) {
          setBlockedBy(null);
        } else {
          bumpTimerRef.current = window.setTimeout(() => {
            setBlockedBy(null);
            bumpTimerRef.current = null;
          }, 650);
        }
      };

      const abortRotate = () => finishRotate(true);
      const onWindowAbort = () => finishRotate(true);
      const onPointerEnd = (ev: PointerEvent) => {
        if (ev.pointerId === rotatePointerId || pointerTracker.activePointers.current.size === 0) {
          finishRotate(false);
        }
      };

      const onPointerMove = (ev: PointerEvent) => {
        if (finished) return;

        // Abort immediately if a second finger joins for pinch-zoom
        if (
          pointerTracker.multiTouchActive.current ||
          pointerTracker.activePointers.current.size > 1
        ) {
          finishRotate(true);
          return;
        }

        if (ev.pointerId !== rotatePointerId) return;

        const hit = intersectLevelFromClient(ev.clientX, ev.clientY);
        if (!hit) return;

        const latestStore = useModelStore.getState();
        const latestInst = latestStore.furniture.find(
          (f) => f.instanceId === instance.instanceId
        );
        if (!latestInst) return;

        const nextRawAngle =
          Math.atan2(hit.x - latestInst.position[0], hit.z - latestInst.position[2]) +
          angleOffset;

        if (!snapshotCommitted) {
          latestStore.commitHistorySnapshot();
          snapshotCommitted = true;
        }

        const snapRad =
          latestStore.snapRotationDeg > 0
            ? (latestStore.snapRotationDeg * Math.PI) / 180
            : 0;
        const snappedRot =
          snapRad > 0 ? Math.round(nextRawAngle / snapRad) * snapRad : nextRawAngle;

        setBlockedBy(settle({ ...latestInst, rotationY: snappedRot }, item, currentPlan()).blockedBy);

        latestStore.rotateFurniture(instance.instanceId, nextRawAngle, false);
      };

      window.addEventListener('pointermove', onPointerMove);
      window.addEventListener('pointerup', onPointerEnd);
      window.addEventListener('pointercancel', onPointerEnd);
      window.addEventListener('lostpointercapture', onPointerEnd);
      window.addEventListener('blur', onWindowAbort);
      window.addEventListener('touchcancel', onWindowAbort);
      cleanupDragRef.current = abortRotate;
      pointerTracker.abortActiveGesture.current = abortRotate;
    },
    [interactive, instance, item, pointerTracker, intersectLevelFromClient]
  );

  const scale = instance.scale ?? 1;

  return (
    <group
      name={`furniture-${instance.instanceId}`}
      position={instance.position}
      rotation={[0, instance.rotationY, 0]}
      scale={[scale, scale, scale]}
    >
      {/* Clickable & Mobile-Safe Draggable 3D Furniture Mesh */}
      <group
        userData={{ instanceId: instance.instanceId }}
        onPointerDown={selected ? handlePointerDownSelected : undefined}
        onClick={(e) => {
          if (!interactive) return;
          // Ignore clicks resulting from orbit drags or multi-touch pinches
          if (
            e.delta > DRAG_ACTIVATION_PX ||
            pointerTracker.multiTouchActive.current ||
            pointerTracker.activePointers.current.size > 1
          ) {
            return;
          }
          e.stopPropagation();
          const ids = e.intersections
            .map((hit) => hit.eventObject.userData.instanceId as string | undefined)
            .filter((id): id is string => id !== undefined);
          onSelect([...new Set(ids)]);
        }}
        onPointerOver={(e) => {
          if (!interactive || instance.locked) return;
          e.stopPropagation();
          if (!isDraggingThis && !isRotatingThis) {
            document.body.style.cursor = selected ? 'grab' : 'pointer';
          }
        }}
        onPointerOut={() => {
          if (!isDraggingThis && !isRotatingThis) {
            document.body.style.cursor = 'auto';
          }
        }}
      >
        <ProceduralFurnitureMesh item={item} colorHex={instance.colorHex} />
      </group>

      {/* Warm Cream Atelier Floor Gizmo Ring + Draggable 15-deg Rotation Handle */}
      {selected && interactive && (
        <SelectionGizmo
          width={item.dimensions.width}
          depth={item.dimensions.depth}
          height={item.dimensions.height}
          elevationY={instance.position[1]}
          isDragging={isDraggingThis}
          isRotating={isRotatingThis}
          blockedBy={blockedBy}
          onStartRotate={item.mount === 'wall' ? undefined : handleStartRotate}
        />
      )}
    </group>
  );
};

/**
 * Interactive Furniture Rendering, Mobile-Safe Floor-Plane Drag, 15-deg Rotation Ring Gizmo,
 * Wall-Bump Clamping Feedback, and Keyboard Controls (Item Inspector lives externally in ItemInspectorDock).
 */
export const FurnitureSystem: React.FC = () => {
  const furniture = useModelStore((s) => s.furniture);
  const catalogItems = useModelStore((s) => s.catalogItems);
  const selectedFurnitureId = useModelStore((s) => s.selectedFurnitureId);
  const cameraMode = useModelStore((s) => s.cameraMode);
  const measureMode = useModelStore((s) => s.measureMode);

  const interactive = cameraMode !== 'fp' && !measureMode;

  const activePointersRef = useRef<Set<number>>(new Set());
  const multiTouchActiveRef = useRef<boolean>(false);
  const abortActiveGestureRef = useRef<(() => void) | null>(null);

  const pointerTracker = useMemo<PointerTrackerRefs>(
    () => ({
      activePointers: activePointersRef,
      multiTouchActive: multiTouchActiveRef,
      abortActiveGesture: abortActiveGestureRef,
    }),
    []
  );

  // Global multi-touch & failsafe release tracking so OrbitControls can NEVER be hijacked or stuck on mobile
  useEffect(() => {
    let resetMultiTouchTimer: number | null = null;

    const forceReleaseDrag = () => {
      if (abortActiveGestureRef.current) {
        abortActiveGestureRef.current();
        abortActiveGestureRef.current = null;
      }
      if (useModelStore.getState().isDraggingFurniture) {
        useModelStore.getState().setIsDraggingFurniture(false);
      }
      document.body.style.cursor = 'auto';
    };

    const onPointerDownCapture = (e: PointerEvent) => {
      if (resetMultiTouchTimer !== null) {
        window.clearTimeout(resetMultiTouchTimer);
        resetMultiTouchTimer = null;
      }
      activePointersRef.current.add(e.pointerId);
      if (activePointersRef.current.size > 1) {
        multiTouchActiveRef.current = true;
        forceReleaseDrag();
      }
    };

    const onPointerUpOrCancelCapture = (e: PointerEvent) => {
      activePointersRef.current.delete(e.pointerId);
      if (activePointersRef.current.size === 0) {
        if (multiTouchActiveRef.current) {
          // Keep flag briefly through synthetic click dispatch so pinch end never selects furniture
          resetMultiTouchTimer = window.setTimeout(() => {
            multiTouchActiveRef.current = false;
            resetMultiTouchTimer = null;
          }, 80);
        }
        if (!abortActiveGestureRef.current && useModelStore.getState().isDraggingFurniture) {
          useModelStore.getState().setIsDraggingFurniture(false);
        }
      }
    };

    const onTouchStartCapture = (e: TouchEvent) => {
      if (e.touches.length > 1) {
        if (resetMultiTouchTimer !== null) {
          window.clearTimeout(resetMultiTouchTimer);
          resetMultiTouchTimer = null;
        }
        multiTouchActiveRef.current = true;
        forceReleaseDrag();
      }
    };

    const onTouchEndOrCancelCapture = (e: TouchEvent) => {
      if (e.touches.length === 0) {
        activePointersRef.current.clear();
        forceReleaseDrag();
        if (multiTouchActiveRef.current) {
          resetMultiTouchTimer = window.setTimeout(() => {
            multiTouchActiveRef.current = false;
            resetMultiTouchTimer = null;
          }, 80);
        }
      }
    };

    const onWindowBlur = () => {
      activePointersRef.current.clear();
      multiTouchActiveRef.current = false;
      forceReleaseDrag();
    };

    const onVisibilityChange = () => {
      if (document.hidden) {
        onWindowBlur();
      }
    };

    window.addEventListener('pointerdown', onPointerDownCapture, { capture: true });
    window.addEventListener('pointerup', onPointerUpOrCancelCapture, { capture: true });
    window.addEventListener('pointercancel', onPointerUpOrCancelCapture, { capture: true });
    window.addEventListener('lostpointercapture', onPointerUpOrCancelCapture, { capture: true });
    window.addEventListener('touchstart', onTouchStartCapture, { capture: true, passive: true });
    window.addEventListener('touchend', onTouchEndOrCancelCapture, { capture: true, passive: true });
    window.addEventListener('touchcancel', onTouchEndOrCancelCapture, { capture: true, passive: true });
    window.addEventListener('blur', onWindowBlur);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      if (resetMultiTouchTimer !== null) {
        window.clearTimeout(resetMultiTouchTimer);
      }
      window.removeEventListener('pointerdown', onPointerDownCapture, { capture: true });
      window.removeEventListener('pointerup', onPointerUpOrCancelCapture, { capture: true });
      window.removeEventListener('pointercancel', onPointerUpOrCancelCapture, { capture: true });
      window.removeEventListener('lostpointercapture', onPointerUpOrCancelCapture, { capture: true });
      window.removeEventListener('touchstart', onTouchStartCapture, { capture: true });
      window.removeEventListener('touchend', onTouchEndOrCancelCapture, { capture: true });
      window.removeEventListener('touchcancel', onTouchEndOrCancelCapture, { capture: true });
      window.removeEventListener('blur', onWindowBlur);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      forceReleaseDrag();
    };
  }, []);

  const catalogMap = useMemo(
    () => new Map(catalogItems.map((c) => [c.id, c])),
    [catalogItems]
  );

  // Keyboard shortcuts for selected furniture: R / Shift+R rotate, Delete/Backspace remove, Esc deselect
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }

      const state = useModelStore.getState();
      if (state.cameraMode === 'fp' || state.measureMode || !state.selectedFurnitureId) return;

      const selectedId = state.selectedFurnitureId;
      const inst = state.furniture.find((f) => f.instanceId === selectedId);
      if (!inst) return;

      if (e.key === 'Escape') {
        e.preventDefault();
        state.selectFurniture(null);
        return;
      }

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        state.removeFurniture(selectedId);
        return;
      }

      if (
        (e.key === 'r' || e.key === 'R') &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.altKey
      ) {
        e.preventDefault();
        const stepDeg = state.snapRotationDeg > 0 ? state.snapRotationDeg : 15;
        const deltaRad = ((e.shiftKey ? -stepDeg : stepDeg) * Math.PI) / 180;
        state.rotateFurniture(selectedId, inst.rotationY + deltaRad, true);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  /** Clicking the same spot again reaches the piece behind, such as a bed under a ceiling cabinet */
  const selectNext = useCallback((ids: string[]) => {
    const { selectedFurnitureId: current, selectFurniture } = useModelStore.getState();
    const index = current ? ids.indexOf(current) : -1;
    selectFurniture(ids[(index + 1) % ids.length] ?? null);
  }, []);

  return (
    <group name="editable-furniture-layer">
      {furniture.map((inst) => {
        const item = catalogMap.get(inst.catalogId);
        if (!item) return null;
        return (
          <FurnitureNode
            key={inst.instanceId}
            instance={inst}
            item={item}
            selected={selectedFurnitureId === inst.instanceId}
            interactive={interactive}
            pointerTracker={pointerTracker}
            onSelect={selectNext}
          />
        );
      })}
    </group>
  );
};
