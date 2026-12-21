import React, { useCallback, useEffect, useRef, useState } from 'react';
import { OrbitControls } from '@react-three/drei';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  cameraPoseRef,
  FRAMING_PLAN,
  inferRoomFromPosition,
  useModelStore,
} from '../../store/useModelStore';
import type { CameraMode, RoomId, TeleportRequest } from '../../types/model';
import {
  CAMERA_FOV,
  clamp2DTarget,
  clamp3DTarget,
  dampAngle,
  DEFAULT_2D_POSE,
  DEFAULT_3D_POSE,
  FP_EYE_HEIGHT,
  FP_KEY_TURN_SPEED,
  FP_MAX_PITCH,
  FP_PLAYER_RADIUS,
  FP_WALK_SPEED,
  getRoom2DFocus,
  moveWithWallSlide,
  normalizeAngle,
  resolveSafeFpPoint,
  resolveSafeFpSpawn,
  TOP_DOWN_Z_EPSILON,
  yawPitchFromDirection,
} from './collision';

const WORLD_UP = new THREE.Vector3(0, 1, 0);

interface OrbitTransition {
  toPos: THREE.Vector3;
  toTarget: THREE.Vector3;
  toQuat: THREE.Quaternion;
  toFov: number;
  lambda: number;
  isTopDown: boolean;
  elapsed: number;
}

interface FpGlideTarget {
  toPos: THREE.Vector3;
  toYaw: number | null;
  toPitch: number | null;
  lambda: number;
}

interface SavedFpPose {
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  roomId: RoomId;
}

interface ZoomEventDetail {
  delta?: number;
}

interface FpMoveEventDetail {
  forward?: number;
  strafe?: number;
}

const MOUSE_BUTTONS_3D_LOCKED = {
  LEFT: THREE.MOUSE.ROTATE,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.ROTATE,
};

const MOUSE_BUTTONS_3D_FREE = {
  LEFT: THREE.MOUSE.ROTATE,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.PAN,
};

const MOUSE_BUTTONS_2D = {
  LEFT: THREE.MOUSE.PAN,
  MIDDLE: THREE.MOUSE.DOLLY,
  RIGHT: THREE.MOUSE.PAN,
};

const TOUCHES_3D_LOCKED = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_ROTATE,
};

const TOUCHES_3D_FREE = {
  ONE: THREE.TOUCH.ROTATE,
  TWO: THREE.TOUCH.DOLLY_PAN,
};

const TOUCHES_2D = {
  ONE: THREE.TOUCH.PAN,
  TWO: THREE.TOUCH.DOLLY_PAN,
};

const LOOK_DRAG_SENSITIVITY = 0.0042;
const LOOK_TOUCH_SENSITIVITY = 0.0054;
const LOOK_DAMP_LAMBDA = 15;
const VELOCITY_ACCEL_LAMBDA = 12;
const VELOCITY_FRICTION_LAMBDA = 14;
const MODE_TRANSITION_LAMBDA = 7.5;
const TELEPORT_GLIDE_LAMBDA = 8.5;
const ZOOM_STEP_LAMBDA = 12;
const MAX_ORBIT_TRANSITION_SEC = 1.4;

function isTextInputFocused(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable
  );
}

/**
 * Silky-Smooth 60 FPS Camera & First-Person Walkthrough Engine
 * Exclusive ownership: `camera-navigator`
 *
 * Supports:
 * 1. 3D Perspective Orbit Mode (damped OrbitControls, 1-finger orbit + 2-finger pinch-zoom/pan,
 *    room focus glides, furniture-drag lock, `+`/`-`/reset mobile controls)
 * 2. 2D Top-Down Architectural Plan Mode (strict North-up low-distortion plan, 1-finger pan +
 *    2-finger pinch-zoom, room focus)
 * 3. First-Person Walkthrough Mode (Y=1.58m, mouse/touch drag-to-look inertia, WASD/Arrows +
 *    mobile walk D-pad + Q/E walking, independent X/Z circle-AABB wall-sliding collision across
 *    all rooms, floor dblclick & mini-map glides)
 * 4. Zero-rerender 60 FPS `cameraPoseRef` synchronization + change-only `activeRoom` detection
 */
export const CameraController: React.FC = () => {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, gl } = useThree();

  const cameraMode = useModelStore((s) => s.cameraMode);
  const isDraggingFurniture = useModelStore((s) => s.isDraggingFurniture);
  const teleportRequest = useModelStore((s) => s.teleportRequest);
  const helperVariant = useModelStore((s) => s.helperVariant);
  const lockOrbitOrigin = useModelStore((s) => s.lockOrbitOrigin);

  // Mode & transition tracking refs (zero React re-renders per frame)
  const prevModeRef = useRef<CameraMode>(cameraMode);
  const prevLockOrbitOriginRef = useRef<boolean>(lockOrbitOrigin);
  const lastProcessedTeleportIdRef = useRef<number>(0);
  const lastReportedRoomRef = useRef<RoomId>(useModelStore.getState().activeRoom);

  // Active transitions
  const orbitTransitionRef = useRef<OrbitTransition | null>(null);
  const [isOrbitTransitioning, setIsOrbitTransitioning] = useState(false);
  const fpGlideRef = useRef<FpGlideTarget | null>(null);

  // Locked 3D orbital pivot origin (defaults to Flat 304 true center [3.08, 0.85, 1.95];
  // updates cleanly when focusing a room via the room strip, resets on Reset View)
  const lockedOriginRef = useRef<THREE.Vector3>(
    new THREE.Vector3(...DEFAULT_3D_POSE.target)
  );

  // Saved poses for seamless mode switching
  const last3dPoseRef = useRef<{ pos: THREE.Vector3; target: THREE.Vector3 }>({
    pos: new THREE.Vector3(...DEFAULT_3D_POSE.position),
    target: new THREE.Vector3(...DEFAULT_3D_POSE.target),
  });
  const lastFpPoseRef = useRef<SavedFpPose | null>(null);

  // First-Person look, velocity, keyboard & mobile D-pad state
  const fpLookRef = useRef({
    currentYaw: -0.45,
    currentPitch: -0.05,
    targetYaw: -0.45,
    targetPitch: -0.05,
  });
  const fpTargetFovRef = useRef<number>(CAMERA_FOV.fp);
  const fpVelocityRef = useRef({ x: 0, z: 0 });
  const pressedKeysRef = useRef<Set<string>>(new Set());
  const mobileMoveRef = useRef({ forward: 0, strafe: 0 });
  const dragLookRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastX: number;
    lastY: number;
    pointerType: string;
  }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastY: 0,
    pointerType: 'mouse',
  });

  // Reusable math scratch objects (zero per-frame allocations)
  const scratchDirRef = useRef(new THREE.Vector3());
  const scratchVecRef = useRef(new THREE.Vector3());
  const scratchMatRef = useRef(new THREE.Matrix4());
  const scratchRaycasterRef = useRef(new THREE.Raycaster());
  const scratchFloorPlaneRef = useRef(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0));
  const scratchNdcRef = useRef(new THREE.Vector2());
  const scratchHitRef = useRef(new THREE.Vector3());

  /** Restore exact OrbitControls polar/azimuth/distance/pan/touch constraints for the given mode */
  const applyOrbitLimitsForMode = useCallback((mode: CameraMode) => {
    const controls = controlsRef.current;
    if (!controls) return;
    const locked = useModelStore.getState().lockOrbitOrigin;

    if (mode === '2d') {
      controls.minDistance = 3.2;
      controls.maxDistance = 24;
      controls.minPolarAngle = 0.001;
      controls.maxPolarAngle = 0.04;
      controls.minAzimuthAngle = 0;
      controls.maxAzimuthAngle = 0;
      controls.enablePan = true;
      controls.touches.ONE = TOUCHES_2D.ONE;
      controls.touches.TWO = TOUCHES_2D.TWO;
    } else {
      controls.minDistance = 2.2;
      controls.maxDistance = 13.5;
      controls.minPolarAngle = 0.08;
      controls.maxPolarAngle = Math.PI * 0.485;
      controls.minAzimuthAngle = -Infinity;
      controls.maxAzimuthAngle = Infinity;
      controls.enablePan = !locked;
      controls.touches.ONE = locked ? TOUCHES_3D_LOCKED.ONE : TOUCHES_3D_FREE.ONE;
      controls.touches.TWO = locked ? TOUCHES_3D_LOCKED.TWO : TOUCHES_3D_FREE.TWO;
    }
  }, []);

  /**
   * Ensure the WebGL canvas always owns touch gestures (`touch-action: none`) and prevents
   * iOS Safari proprietary `gesturestart` / `gesturechange` page-pinch hijacking so 1-finger
   * orbit/pan and 2-finger pinch-zoom always go straight to Three.js.
   */
  useEffect(() => {
    const dom = gl.domElement;
    dom.style.touchAction = 'none';
    dom.style.userSelect = 'none';
    dom.style.webkitUserSelect = 'none';

    const preventSafariGesture = (e: Event) => {
      e.preventDefault();
    };

    dom.addEventListener('gesturestart', preventSafariGesture, { passive: false });
    dom.addEventListener('gesturechange', preventSafariGesture, { passive: false });
    return () => {
      dom.removeEventListener('gesturestart', preventSafariGesture);
      dom.removeEventListener('gesturechange', preventSafariGesture);
    };
  }, [gl]);

  /** Initialize OrbitControls target & limits once on mount so re-renders never reset user pan */
  useEffect(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    lockedOriginRef.current.set(...DEFAULT_3D_POSE.target);
    controls.target.copy(lockedOriginRef.current);
    applyOrbitLimitsForMode(useModelStore.getState().cameraMode);
    controls.update();
  }, [applyOrbitLimitsForMode]);

  /** Keep OrbitControls.enabled & touchAction strictly synchronized with mode and furniture drag */
  useEffect(() => {
    gl.domElement.style.touchAction = 'none';
    const controls = controlsRef.current;
    if (!controls) return;
    controls.enabled = !isDraggingFurniture && cameraMode !== 'fp' && !isOrbitTransitioning;
  }, [cameraMode, gl, isDraggingFurniture, isOrbitTransitioning]);

  /** Flush any residual OrbitControls damping inertia cleanly */
  const flushOrbitControls = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    const prevDamp = controls.enableDamping;
    controls.enableDamping = false;
    controls.update();
    controls.enableDamping = prevDamp;
  }, []);

  /** End an active 3D/2D transition cleanly and hand control back to OrbitControls */
  const finishOrbitTransition = useCallback(
    (mode: CameraMode) => {
      orbitTransitionRef.current = null;
      setIsOrbitTransitioning(false);
      applyOrbitLimitsForMode(mode);
      flushOrbitControls();
      const controls = controlsRef.current;
      if (controls) {
        const state = useModelStore.getState();
        controls.enabled = !state.isDraggingFurniture && mode !== 'fp';
      }
    },
    [applyOrbitLimitsForMode, flushOrbitControls]
  );

  /** Begin a silky damped transition in 3D or 2D mode while pausing OrbitControls cleanly */
  const startOrbitTransition = useCallback(
    (
      toPos: THREE.Vector3,
      toTarget: THREE.Vector3,
      toFov: number,
      lambda: number = MODE_TRANSITION_LAMBDA,
      isTopDown: boolean = false
    ) => {
      fpGlideRef.current = null;
      const controls = controlsRef.current;
      if (controls) {
        // Pause OrbitControls & relax limits during the sweep so it never twists or snaps
        controls.enabled = false;
        controls.minDistance = 0.1;
        controls.maxDistance = 32;
        controls.minPolarAngle = 0.0005;
        controls.maxPolarAngle = Math.PI * 0.85;
        controls.minAzimuthAngle = -Infinity;
        controls.maxAzimuthAngle = Infinity;
        flushOrbitControls();
      }
      const toQuat = new THREE.Quaternion().setFromRotationMatrix(
        scratchMatRef.current.lookAt(toPos, toTarget, WORLD_UP)
      );
      orbitTransitionRef.current = {
        toPos: toPos.clone(),
        toTarget: toTarget.clone(),
        toQuat,
        toFov,
        lambda,
        isTopDown,
        elapsed: 0,
      };
      setIsOrbitTransitioning(true);
    },
    [flushOrbitControls]
  );

  /** Cancel any active OrbitControls glide immediately when the user grabs controls */
  const handleControlsStart = useCallback(() => {
    if (orbitTransitionRef.current) {
      finishOrbitTransition(useModelStore.getState().cameraMode);
    }
  }, [finishOrbitTransition]);

  /**
   * Capture-phase pointerdown / touchstart / wheel listener runs BEFORE OrbitControls'
   * bubble-phase handler so touching or pinching during a transition immediately unlocks
   * OrbitControls and lets the very first touch/pinch gesture take over smoothly.
   */
  useEffect(() => {
    if (!isOrbitTransitioning || cameraMode === 'fp') return;
    const dom = gl.domElement;

    const cancelOnUserInput = () => {
      if (!orbitTransitionRef.current) return;
      if (useModelStore.getState().isDraggingFurniture) return;
      finishOrbitTransition(useModelStore.getState().cameraMode);
    };

    dom.addEventListener('pointerdown', cancelOnUserInput, { capture: true, passive: true });
    dom.addEventListener('touchstart', cancelOnUserInput, { capture: true, passive: true });
    dom.addEventListener('wheel', cancelOnUserInput, { capture: true, passive: true });
    return () => {
      dom.removeEventListener('pointerdown', cancelOnUserInput, { capture: true });
      dom.removeEventListener('touchstart', cancelOnUserInput, { capture: true });
      dom.removeEventListener('wheel', cancelOnUserInput, { capture: true });
    };
  }, [cameraMode, finishOrbitTransition, gl, isOrbitTransitioning]);

  /** Seed FP orientation smoothly from current camera direction and begin an FP glide */
  const startFpEntryOrGlide = useCallback(
    (
      destX: number,
      destZ: number,
      destYaw: number | null,
      destPitch: number | null,
      comingFromMode: CameraMode,
      lambda: number = TELEPORT_GLIDE_LAMBDA
    ) => {
      if (orbitTransitionRef.current) {
        orbitTransitionRef.current = null;
        setIsOrbitTransitioning(false);
      }
      fpVelocityRef.current.x = 0;
      fpVelocityRef.current.z = 0;

      if (comingFromMode !== 'fp') {
        if (comingFromMode === '2d') {
          // Coming from straight overhead 2D: match target yaw immediately & pitch down cleanly
          // so the camera sweeps smoothly down into the room without spinning wildly.
          const initYaw = destYaw ?? fpLookRef.current.currentYaw;
          fpLookRef.current.currentYaw = initYaw;
          fpLookRef.current.targetYaw = initYaw;
          fpLookRef.current.currentPitch = -Math.PI * 0.42;
          fpLookRef.current.targetPitch = THREE.MathUtils.clamp(
            destPitch ?? -0.06,
            -FP_MAX_PITCH,
            FP_MAX_PITCH
          );
        } else {
          // Seed from current 3D view direction for seamless handoff
          camera.getWorldDirection(scratchDirRef.current);
          const { yaw, pitch } = yawPitchFromDirection(
            scratchDirRef.current.x,
            scratchDirRef.current.y,
            scratchDirRef.current.z
          );
          fpLookRef.current.currentYaw = yaw;
          fpLookRef.current.currentPitch = THREE.MathUtils.clamp(
            pitch,
            -Math.PI * 0.46,
            Math.PI * 0.46
          );
          fpLookRef.current.targetYaw = destYaw ?? yaw;
          fpLookRef.current.targetPitch = THREE.MathUtils.clamp(
            destPitch ?? -0.06,
            -FP_MAX_PITCH,
            FP_MAX_PITCH
          );
        }
      } else {
        if (destYaw !== null) {
          fpLookRef.current.targetYaw = destYaw;
        }
        if (destPitch !== null) {
          fpLookRef.current.targetPitch = THREE.MathUtils.clamp(
            destPitch,
            -FP_MAX_PITCH,
            FP_MAX_PITCH
          );
        }
      }

      fpGlideRef.current = {
        toPos: new THREE.Vector3(destX, FP_EYE_HEIGHT, destZ),
        toYaw: destYaw,
        toPitch:
          destPitch !== null
            ? THREE.MathUtils.clamp(destPitch, -FP_MAX_PITCH, FP_MAX_PITCH)
            : null,
        lambda,
      };
    },
    [camera]
  );

  /** Save the current mode's pose right before switching away from it */
  const snapshotOutgoingMode = useCallback(
    (fromMode: CameraMode) => {
      if (fromMode === '3d') {
        last3dPoseRef.current.pos.copy(camera.position);
        if (controlsRef.current) {
          last3dPoseRef.current.target.copy(controlsRef.current.target);
        }
      } else if (fromMode === 'fp') {
        const room = inferRoomFromPosition(camera.position.x, camera.position.z);
        lastFpPoseRef.current = {
          x: camera.position.x,
          y: FP_EYE_HEIGHT,
          z: camera.position.z,
          yaw: fpLookRef.current.currentYaw,
          pitch: fpLookRef.current.currentPitch,
          roomId: room,
        };
      }
    },
    [camera]
  );

  /** Prepare OrbitControls target cleanly when leaving FP mode so transitions start seamlessly */
  const seedOrbitTargetFromFp = useCallback(() => {
    const controls = controlsRef.current;
    if (!controls) return;
    camera.getWorldDirection(scratchDirRef.current);
    controls.target
      .copy(camera.position)
      .addScaledVector(scratchDirRef.current, 1.8);
    controls.target.y = THREE.MathUtils.clamp(controls.target.y, 0.2, 2.0);
  }, [camera]);

  /** Handle an explicit TeleportRequest (room strip click, mini-map click, or programmatic focus) */
  const executeTeleportRequest = useCallback(
    (req: TeleportRequest, activeMode: CameraMode, fromMode: CameraMode) => {
      const variant = useModelStore.getState().helperVariant;

      if (fromMode !== activeMode) {
        snapshotOutgoingMode(fromMode);
        if (fromMode === 'fp' && activeMode !== 'fp') {
          seedOrbitTargetFromFp();
        }
      }

      // --- FIRST-PERSON TELEPORT ---
      if (activeMode === 'fp') {
        if (req.position) {
          const safe = resolveSafeFpPoint(req.position[0], req.position[2], variant);
          let targetYaw: number | null =
            req.yaw !== undefined ? normalizeAngle(req.yaw) : null;
          let targetPitch: number | null =
            req.pitch !== undefined ? req.pitch : -0.05;

          if (targetYaw === null && req.target) {
            const look = yawPitchFromDirection(
              req.target[0] - safe.x,
              req.target[1] - FP_EYE_HEIGHT,
              req.target[2] - safe.z
            );
            targetYaw = look.yaw;
            targetPitch = THREE.MathUtils.clamp(look.pitch, -FP_MAX_PITCH, FP_MAX_PITCH);
          } else if (targetYaw === null) {
            const dx = safe.x - camera.position.x;
            const dz = safe.z - camera.position.z;
            if (fromMode === 'fp' && Math.hypot(dx, dz) > 0.35) {
              targetYaw = yawPitchFromDirection(dx, 0, dz).yaw;
            } else if (req.roomId) {
              targetYaw = resolveSafeFpSpawn(req.roomId, variant).yaw;
            } else {
              const inferred = inferRoomFromPosition(safe.x, safe.z);
              targetYaw = resolveSafeFpSpawn(inferred, variant).yaw;
            }
          }

          startFpEntryOrGlide(
            safe.x,
            safe.z,
            targetYaw,
            targetPitch,
            fromMode,
            TELEPORT_GLIDE_LAMBDA
          );
          return;
        }

        const targetRoomId = req.roomId ?? useModelStore.getState().activeRoom;
        const spawn = resolveSafeFpSpawn(targetRoomId, variant);
        startFpEntryOrGlide(
          spawn.x,
          spawn.z,
          req.yaw !== undefined ? normalizeAngle(req.yaw) : spawn.yaw,
          req.pitch !== undefined ? req.pitch : spawn.pitch,
          fromMode,
          TELEPORT_GLIDE_LAMBDA
        );
        return;
      }

      // --- 2D TOP-DOWN TELEPORT ---
      if (activeMode === '2d') {
        if (req.position) {
          const curHeight =
            fromMode === '2d'
              ? THREE.MathUtils.clamp(camera.position.y, 5.5, 13.5)
              : 10.5;
          startOrbitTransition(
            new THREE.Vector3(
              req.position[0],
              curHeight,
              req.position[2] + TOP_DOWN_Z_EPSILON
            ),
            new THREE.Vector3(req.position[0], 0, req.position[2]),
            CAMERA_FOV['2d'],
            TELEPORT_GLIDE_LAMBDA,
            true
          );
          return;
        }

        if (req.roomId) {
          const focus2d = getRoom2DFocus(req.roomId);
          startOrbitTransition(
            new THREE.Vector3(
              focus2d.target[0],
              focus2d.height,
              focus2d.target[2] + TOP_DOWN_Z_EPSILON
            ),
            new THREE.Vector3(...focus2d.target),
            CAMERA_FOV['2d'],
            TELEPORT_GLIDE_LAMBDA,
            true
          );
          return;
        }

        startOrbitTransition(
          new THREE.Vector3(
            DEFAULT_2D_POSE.target[0],
            DEFAULT_2D_POSE.height,
            DEFAULT_2D_POSE.target[2] + TOP_DOWN_Z_EPSILON
          ),
          new THREE.Vector3(...DEFAULT_2D_POSE.target),
          CAMERA_FOV['2d'],
          MODE_TRANSITION_LAMBDA,
          true
        );
        return;
      }

      // --- 3D PERSPECTIVE ORBIT TELEPORT ---
      if (req.position && req.target) {
        const nextTarget = new THREE.Vector3(...req.target);
        clamp3DTarget(nextTarget);
        lockedOriginRef.current.copy(nextTarget);
        startOrbitTransition(
          new THREE.Vector3(...req.position),
          nextTarget,
          CAMERA_FOV['3d'],
          TELEPORT_GLIDE_LAMBDA
        );
        return;
      }

      if (req.position) {
        // Mini-map click while in 3D mode: smoothly frame the clicked (x, z) floor spot
        const newTarget = new THREE.Vector3(req.position[0], 0.85, req.position[2]);
        clamp3DTarget(newTarget);
        lockedOriginRef.current.copy(newTarget);
        const currentTarget = controlsRef.current
          ? controlsRef.current.target
          : new THREE.Vector3(...DEFAULT_3D_POSE.target);
        const offset = scratchVecRef.current.copy(camera.position).sub(currentTarget);

        // If offset is nearly vertical (from 2D) or too close (from FP), use a pleasant 3/4 view angle
        if (offset.length() < 1.2 || fromMode !== '3d') {
          offset.set(0.3, 3.6, 3.6);
        } else {
          const dist = THREE.MathUtils.clamp(offset.length(), 3.2, 6.2);
          offset.normalize().multiplyScalar(dist);
          offset.y = Math.max(offset.y, 2.4);
        }

        startOrbitTransition(
          newTarget.clone().add(offset),
          newTarget,
          CAMERA_FOV['3d'],
          TELEPORT_GLIDE_LAMBDA
        );
        return;
      }

      if (req.roomId) {
        const room =
          FRAMING_PLAN.rooms.find((r) => r.id === req.roomId) ?? FRAMING_PLAN.rooms[0];
        const roomTarget = new THREE.Vector3(...room.orbitFocus.target);
        clamp3DTarget(roomTarget);
        lockedOriginRef.current.copy(roomTarget);
        startOrbitTransition(
          new THREE.Vector3(...room.orbitFocus.position),
          roomTarget,
          CAMERA_FOV['3d'],
          TELEPORT_GLIDE_LAMBDA
        );
      }
    },
    [
      camera,
      seedOrbitTargetFromFp,
      snapshotOutgoingMode,
      startFpEntryOrGlide,
      startOrbitTransition,
    ]
  );

  /** React to mode switches and teleport requests in a single coordinated effect */
  useEffect(() => {
    const fromMode = prevModeRef.current;

    // 1. Prioritize an incoming teleport request (may also carry targetMode)
    if (teleportRequest && teleportRequest.id !== lastProcessedTeleportIdRef.current) {
      lastProcessedTeleportIdRef.current = teleportRequest.id;
      prevModeRef.current = cameraMode;
      executeTeleportRequest(teleportRequest, cameraMode, fromMode);
      useModelStore.getState().clearTeleportRequest();
      return;
    }

    // 2. Otherwise handle plain cameraMode changes (top HUD segmented switcher)
    if (fromMode !== cameraMode) {
      prevModeRef.current = cameraMode;
      snapshotOutgoingMode(fromMode);

      if (cameraMode === '2d') {
        if (fromMode === 'fp') {
          seedOrbitTargetFromFp();
        }
        startOrbitTransition(
          new THREE.Vector3(
            DEFAULT_2D_POSE.target[0],
            DEFAULT_2D_POSE.height,
            DEFAULT_2D_POSE.target[2] + TOP_DOWN_Z_EPSILON
          ),
          new THREE.Vector3(...DEFAULT_2D_POSE.target),
          CAMERA_FOV['2d'],
          MODE_TRANSITION_LAMBDA,
          true
        );
      } else if (cameraMode === '3d') {
        if (fromMode === 'fp') {
          seedOrbitTargetFromFp();
        }
        startOrbitTransition(
          last3dPoseRef.current.pos,
          last3dPoseRef.current.target,
          CAMERA_FOV['3d'],
          MODE_TRANSITION_LAMBDA
        );
      } else {
        // Entering First-Person mode
        const state = useModelStore.getState();
        const saved = lastFpPoseRef.current;
        if (saved && saved.roomId === state.activeRoom) {
          const safe = resolveSafeFpPoint(saved.x, saved.z, state.helperVariant);
          startFpEntryOrGlide(
            safe.x,
            safe.z,
            saved.yaw,
            saved.pitch,
            fromMode,
            MODE_TRANSITION_LAMBDA
          );
        } else {
          const spawn = resolveSafeFpSpawn(state.activeRoom, state.helperVariant);
          startFpEntryOrGlide(
            spawn.x,
            spawn.z,
            spawn.yaw,
            spawn.pitch,
            fromMode,
            MODE_TRANSITION_LAMBDA
          );
        }
      }
    }
  }, [
    cameraMode,
    executeTeleportRequest,
    seedOrbitTargetFromFp,
    snapshotOutgoingMode,
    startFpEntryOrGlide,
    startOrbitTransition,
    teleportRequest,
  ]);

  /**
   * Synchronize 3D Origin Lock toggle (`lockOrbitOrigin`):
   * - Updates OrbitControls pan & touch bindings immediately.
   * - When switching from unlocked free-pan (`false`) back to locked origin (`true`) in 3D,
   *   re-anchors the orbital pivot cleanly to Flat 304's true center `[3.08, 0.85, 1.95]`
   *   while preserving the user's current viewing angle and distance.
   */
  useEffect(() => {
    const wasLocked = prevLockOrbitOriginRef.current;
    prevLockOrbitOriginRef.current = lockOrbitOrigin;

    const mode = useModelStore.getState().cameraMode;
    if (!orbitTransitionRef.current) {
      applyOrbitLimitsForMode(mode);
    }

    if (!wasLocked && lockOrbitOrigin && mode === '3d') {
      const origin = new THREE.Vector3(...DEFAULT_3D_POSE.target);
      lockedOriginRef.current.copy(origin);
      const controls = controlsRef.current;
      if (controls && controls.target.distanceTo(origin) > 0.06) {
        const offset = camera.position.clone().sub(controls.target);
        const dist = THREE.MathUtils.clamp(offset.length(), 2.2, 13.5);
        if (offset.lengthSq() < 0.01) {
          offset.set(0, 4.55, 5.7);
        } else {
          offset.normalize().multiplyScalar(dist);
          offset.y = Math.max(offset.y, 1.2);
        }
        startOrbitTransition(
          origin.clone().add(offset),
          origin,
          CAMERA_FOV['3d'],
          MODE_TRANSITION_LAMBDA,
          false
        );
      }
    }
  }, [applyOrbitLimitsForMode, camera, lockOrbitOrigin, startOrbitTransition]);

  /**
   * If the user toggles Helper's Room Option A <-> Option B while standing inside
   * the Helper's Room in FP mode, smoothly step them just outside so they never clip
   * inside Option B's lower pantry cabinet.
   */
  useEffect(() => {
    if (useModelStore.getState().cameraMode !== 'fp') return;
    const curX = camera.position.x;
    const curZ = camera.position.z;
    const safe = resolveSafeFpPoint(curX, curZ, helperVariant);
    if (Math.hypot(safe.x - curX, safe.z - curZ) > 0.03) {
      startFpEntryOrGlide(
        safe.x,
        safe.z,
        helperVariant === 'optionB' ? -Math.PI / 2 : null,
        helperVariant === 'optionB' ? -0.05 : null,
        'fp',
        10
      );
    }
  }, [camera, helperVariant, startFpEntryOrGlide]);

  /** Keyboard listeners for WASD / Arrows + Q/E in First-Person mode */
  useEffect(() => {
    const keys = pressedKeysRef.current;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (useModelStore.getState().cameraMode !== 'fp') return;
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      if (isTextInputFocused(e.target) || isTextInputFocused(document.activeElement)) {
        return;
      }

      const code = e.code;
      if (
        code === 'KeyW' ||
        code === 'KeyA' ||
        code === 'KeyS' ||
        code === 'KeyD' ||
        code === 'KeyQ' ||
        code === 'KeyE' ||
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        if (code.startsWith('Arrow')) {
          e.preventDefault();
        }
        keys.add(code);

        // User taking manual walking control cancels any active teleport glide immediately
        if (fpGlideRef.current) {
          fpGlideRef.current = null;
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keys.delete(e.code);
    };

    const handleBlur = () => {
      keys.clear();
      mobileMoveRef.current.forward = 0;
      mobileMoveRef.current.strafe = 0;
      dragLookRef.current.active = false;
      dragLookRef.current.pointerId = null;
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleBlur);
      keys.clear();
    };
  }, []);

  /**
   * Mobile / HUD Custom Events (`kohei:zoom`, `kohei:reset-view`, `kohei:fp-move`):
   * - `kohei:zoom` (`{ detail: { delta: -1 | 1 } }`): -1 zooms in, +1 zooms out
   * - `kohei:reset-view`: smoothly resets the active mode to its default hero framing
   * - `kohei:fp-move` (`{ detail: { forward, strafe } }`): mobile walk D-pad in FP mode
   */
  useEffect(() => {
    const handleZoomEvent = (event: Event) => {
      const detail = (event as CustomEvent<ZoomEventDetail>).detail;
      const delta = typeof detail?.delta === 'number' ? detail.delta : 0;
      if (delta === 0) return;

      const state = useModelStore.getState();
      const mode = state.cameraMode;

      if (mode === 'fp') {
        // Gentle optical zoom in FP mode (50..72 deg)
        fpTargetFovRef.current = THREE.MathUtils.clamp(
          fpTargetFovRef.current + (delta < 0 ? -5 : 5),
          50,
          72
        );
        return;
      }

      const controls = controlsRef.current;
      const activeTr = orbitTransitionRef.current;
      const basePos = activeTr ? activeTr.toPos : camera.position;
      const baseTarget = activeTr
        ? activeTr.toTarget
        : mode === '3d' && state.lockOrbitOrigin
          ? lockedOriginRef.current
          : controls
            ? controls.target
            : scratchVecRef.current.set(...DEFAULT_3D_POSE.target);

      const offset = basePos.clone().sub(baseTarget);
      const currentDist = Math.max(0.5, offset.length());
      const factor = delta < 0 ? 0.78 : 1.28;
      const minD = mode === '2d' ? 3.2 : 2.2;
      const maxD = mode === '2d' ? 24 : 13.5;
      const nextDist = THREE.MathUtils.clamp(currentDist * factor, minD, maxD);

      if (mode === '2d') {
        const clampedTarget = new THREE.Vector3(baseTarget.x, 0, baseTarget.z);
        clamp2DTarget(clampedTarget);
        startOrbitTransition(
          new THREE.Vector3(
            clampedTarget.x,
            nextDist,
            clampedTarget.z + TOP_DOWN_Z_EPSILON
          ),
          clampedTarget,
          CAMERA_FOV['2d'],
          ZOOM_STEP_LAMBDA,
          true
        );
      } else {
        const targetVec = baseTarget.clone();
        clamp3DTarget(targetVec);
        offset.normalize().multiplyScalar(nextDist);
        const nextPos = targetVec.clone().add(offset);
        nextPos.y = Math.max(nextPos.y, 0.4);
        startOrbitTransition(
          nextPos,
          targetVec,
          CAMERA_FOV['3d'],
          ZOOM_STEP_LAMBDA,
          false
        );
      }
    };

    const handleResetViewEvent = () => {
      const state = useModelStore.getState();
      const mode = state.cameraMode;

      if (mode === '2d') {
        startOrbitTransition(
          new THREE.Vector3(
            DEFAULT_2D_POSE.target[0],
            DEFAULT_2D_POSE.height,
            DEFAULT_2D_POSE.target[2] + TOP_DOWN_Z_EPSILON
          ),
          new THREE.Vector3(...DEFAULT_2D_POSE.target),
          CAMERA_FOV['2d'],
          MODE_TRANSITION_LAMBDA,
          true
        );
      } else if (mode === 'fp') {
        fpTargetFovRef.current = CAMERA_FOV.fp;
        const spawn = resolveSafeFpSpawn(state.activeRoom, state.helperVariant);
        startFpEntryOrGlide(
          spawn.x,
          spawn.z,
          spawn.yaw,
          spawn.pitch,
          'fp',
          MODE_TRANSITION_LAMBDA
        );
      } else {
        const defaultPos = new THREE.Vector3(...DEFAULT_3D_POSE.position);
        const defaultTarget = new THREE.Vector3(...DEFAULT_3D_POSE.target);
        lockedOriginRef.current.copy(defaultTarget);
        last3dPoseRef.current.pos.copy(defaultPos);
        last3dPoseRef.current.target.copy(defaultTarget);
        startOrbitTransition(
          defaultPos,
          defaultTarget,
          CAMERA_FOV['3d'],
          MODE_TRANSITION_LAMBDA,
          false
        );
      }
    };

    const handleFpMoveEvent = (event: Event) => {
      const detail = (event as CustomEvent<FpMoveEventDetail>).detail;
      const forward = THREE.MathUtils.clamp(
        typeof detail?.forward === 'number' ? detail.forward : 0,
        -1,
        1
      );
      const strafe = THREE.MathUtils.clamp(
        typeof detail?.strafe === 'number' ? detail.strafe : 0,
        -1,
        1
      );
      mobileMoveRef.current.forward = forward;
      mobileMoveRef.current.strafe = strafe;
      if ((forward !== 0 || strafe !== 0) && fpGlideRef.current) {
        fpGlideRef.current = null;
      }
    };

    window.addEventListener('kohei:zoom', handleZoomEvent);
    window.addEventListener('kohei:reset-view', handleResetViewEvent);
    window.addEventListener('kohei:fp-move', handleFpMoveEvent);
    return () => {
      window.removeEventListener('kohei:zoom', handleZoomEvent);
      window.removeEventListener('kohei:reset-view', handleResetViewEvent);
      window.removeEventListener('kohei:fp-move', handleFpMoveEvent);
    };
  }, [camera, startFpEntryOrGlide, startOrbitTransition]);

  /** Click-and-drag / 1-finger touch look + floor double-click glide in First-Person mode */
  useEffect(() => {
    const dom = gl.domElement;

    if (cameraMode !== 'fp') {
      dragLookRef.current.active = false;
      dragLookRef.current.pointerId = null;
      mobileMoveRef.current.forward = 0;
      mobileMoveRef.current.strafe = 0;
      fpTargetFovRef.current = CAMERA_FOV.fp;
      dom.style.cursor = '';
      return;
    }

    dom.style.cursor = 'grab';
    dom.style.touchAction = 'none';

    const handlePointerDown = (e: PointerEvent) => {
      if (useModelStore.getState().cameraMode !== 'fp') return;
      if (useModelStore.getState().isDraggingFurniture) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      // Ignore secondary touches while already looking with a primary finger
      if (dragLookRef.current.active && dragLookRef.current.pointerId !== e.pointerId) {
        return;
      }

      dragLookRef.current.active = true;
      dragLookRef.current.pointerId = e.pointerId;
      dragLookRef.current.lastX = e.clientX;
      dragLookRef.current.lastY = e.clientY;
      dragLookRef.current.pointerType = e.pointerType;
      dom.style.cursor = 'grabbing';

      // Allow user to freely steer orientation even if a teleport glide is finishing
      if (fpGlideRef.current) {
        fpGlideRef.current.toYaw = null;
        fpGlideRef.current.toPitch = null;
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const drag = dragLookRef.current;
      if (!drag.active) return;
      if (drag.pointerId !== null && e.pointerId !== drag.pointerId) return;
      if (useModelStore.getState().isDraggingFurniture) {
        drag.active = false;
        drag.pointerId = null;
        dom.style.cursor = 'grab';
        return;
      }

      const dx = e.clientX - drag.lastX;
      const dy = e.clientY - drag.lastY;
      drag.lastX = e.clientX;
      drag.lastY = e.clientY;

      const sensitivity =
        drag.pointerType === 'touch' ? LOOK_TOUCH_SENSITIVITY : LOOK_DRAG_SENSITIVITY;
      fpLookRef.current.targetYaw += dx * sensitivity;
      fpLookRef.current.targetPitch = THREE.MathUtils.clamp(
        fpLookRef.current.targetPitch + dy * sensitivity,
        -FP_MAX_PITCH,
        FP_MAX_PITCH
      );
    };

    const handlePointerUp = (e: PointerEvent) => {
      const drag = dragLookRef.current;
      if (!drag.active) return;
      if (drag.pointerId !== null && e.pointerId !== drag.pointerId) return;
      drag.active = false;
      drag.pointerId = null;
      dom.style.cursor = useModelStore.getState().cameraMode === 'fp' ? 'grab' : '';
    };

    const handleTouchMovePreventScroll = (e: TouchEvent) => {
      if (useModelStore.getState().cameraMode === 'fp') {
        e.preventDefault();
      }
    };

    const handleDoubleClick = (e: MouseEvent) => {
      const state = useModelStore.getState();
      if (state.cameraMode !== 'fp' || state.isDraggingFurniture) return;

      const rect = dom.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      scratchNdcRef.current.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      scratchRaycasterRef.current.setFromCamera(scratchNdcRef.current, camera);

      // Only glide when clicking downward onto the floor plane (y = 0)
      if (scratchRaycasterRef.current.ray.direction.y >= -0.02) return;

      const hit = scratchRaycasterRef.current.ray.intersectPlane(
        scratchFloorPlaneRef.current,
        scratchHitRef.current
      );
      if (!hit) return;

      const dist = Math.hypot(hit.x - camera.position.x, hit.z - camera.position.z);
      if (dist < 0.3 || dist > 14) return;

      // Ignore clicks far outside the apartment envelope
      const { envelope } = FRAMING_PLAN;
      if (
        hit.x < envelope.minX - 0.6 ||
        hit.x > envelope.maxX + 0.6 ||
        hit.z < envelope.minZ - 0.6 ||
        hit.z > envelope.maxZ + 0.6
      ) {
        return;
      }

      const safe = resolveSafeFpPoint(hit.x, hit.z, state.helperVariant);
      const travelDx = safe.x - camera.position.x;
      const travelDz = safe.z - camera.position.z;
      const nextYaw =
        Math.hypot(travelDx, travelDz) > 0.55
          ? yawPitchFromDirection(travelDx, 0, travelDz).yaw
          : null;

      startFpEntryOrGlide(safe.x, safe.z, nextYaw, null, 'fp', TELEPORT_GLIDE_LAMBDA);
    };

    dom.addEventListener('pointerdown', handlePointerDown);
    dom.addEventListener('touchmove', handleTouchMovePreventScroll, { passive: false });
    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    dom.addEventListener('dblclick', handleDoubleClick);

    return () => {
      dom.removeEventListener('pointerdown', handlePointerDown);
      dom.removeEventListener('touchmove', handleTouchMovePreventScroll);
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
      dom.removeEventListener('dblclick', handleDoubleClick);
      dom.style.cursor = '';
    };
  }, [camera, cameraMode, gl, startFpEntryOrGlide]);

  /** Main 60 FPS Camera, First-Person Physics, & Mini-Map Pose Sync Loop */
  useFrame((_, rawDelta) => {
    const dt = Math.min(rawDelta, 0.05);
    const pCam = camera as THREE.PerspectiveCamera;
    const mode = useModelStore.getState().cameraMode;

    // ------------------------------------------------------------------
    // 1. 3D & 2D DAMPED TRANSITIONS + FOV INTERPOLATION
    // ------------------------------------------------------------------
    if (mode !== 'fp') {
      const tr = orbitTransitionRef.current;
      const controls = controlsRef.current;

      if (tr) {
        tr.elapsed += dt;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, tr.toPos.x, tr.lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, tr.toPos.y, tr.lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, tr.toPos.z, tr.lambda, dt);

        if (controls) {
          controls.target.x = THREE.MathUtils.damp(controls.target.x, tr.toTarget.x, tr.lambda, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, tr.toTarget.y, tr.lambda, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, tr.toTarget.z, tr.lambda, dt);
        }

        camera.up.set(0, 1, 0);
        if (tr.isTopDown) {
          // Slerp directly toward exact North-up overhead quaternion so residual X offsets
          // from side-angled 3D views never twist the 2D plan near zenith.
          const slerpAlpha = 1 - Math.exp(-tr.lambda * 1.35 * dt);
          camera.quaternion.slerp(tr.toQuat, slerpAlpha);
        } else if (controls) {
          camera.lookAt(controls.target);
        }

        if (pCam.isPerspectiveCamera && Math.abs(pCam.fov - tr.toFov) > 0.01) {
          pCam.fov = THREE.MathUtils.damp(pCam.fov, tr.toFov, tr.lambda, dt);
          pCam.updateProjectionMatrix();
        }

        const posDone = camera.position.distanceToSquared(tr.toPos) < 0.0004;
        const targetDone =
          !controls || controls.target.distanceToSquared(tr.toTarget) < 0.0004;
        const quatDone = !tr.isTopDown || camera.quaternion.angleTo(tr.toQuat) < 0.004;
        const fovDone = !pCam.isPerspectiveCamera || Math.abs(pCam.fov - tr.toFov) < 0.05;
        const timedOut = tr.elapsed >= MAX_ORBIT_TRANSITION_SEC;

        if ((posDone && targetDone && quatDone && fovDone) || timedOut) {
          camera.position.copy(tr.toPos);
          if (controls) {
            controls.target.copy(tr.toTarget);
          }
          if (pCam.isPerspectiveCamera) {
            pCam.fov = tr.toFov;
            pCam.updateProjectionMatrix();
          }
          camera.up.set(0, 1, 0);
          if (tr.isTopDown) {
            camera.quaternion.copy(tr.toQuat);
          } else if (controls) {
            camera.lookAt(controls.target);
          }
          finishOrbitTransition(mode);
        }
      } else {
        // Ensure target mode FOV stays settled even if a previous transition was cancelled early
        const desiredFov = CAMERA_FOV[mode];
        if (pCam.isPerspectiveCamera && Math.abs(pCam.fov - desiredFov) > 0.02) {
          pCam.fov = THREE.MathUtils.damp(pCam.fov, desiredFov, MODE_TRANSITION_LAMBDA, dt);
          pCam.updateProjectionMatrix();
        }

        // Enforce 3D origin lock or bounded 3D/2D pan clamping so camera never drifts into dead space
        if (controls) {
          if (mode === '3d') {
            if (useModelStore.getState().lockOrbitOrigin) {
              if (controls.target.distanceToSquared(lockedOriginRef.current) > 1e-8) {
                controls.target.copy(lockedOriginRef.current);
              }
            } else {
              clamp3DTarget(controls.target, camera.position);
            }
          } else if (mode === '2d') {
            clamp2DTarget(controls.target, camera.position);
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // 2. FIRST-PERSON WALKTHROUGH (DRAG-LOOK + WASD + MOBILE D-PAD + WALL-SLIDING + GLIDE)
    // ------------------------------------------------------------------
    if (mode === 'fp') {
      const look = fpLookRef.current;
      const keys = pressedKeysRef.current;

      // Smooth FOV interpolation to target First-Person interior FOV
      const desiredFpFov = fpTargetFovRef.current;
      if (pCam.isPerspectiveCamera && Math.abs(pCam.fov - desiredFpFov) > 0.02) {
        pCam.fov = THREE.MathUtils.damp(pCam.fov, desiredFpFov, MODE_TRANSITION_LAMBDA, dt);
        pCam.updateProjectionMatrix();
      }

      // Optional Q / E yaw turning
      const turnLeft = keys.has('KeyQ') ? 1 : 0;
      const turnRight = keys.has('KeyE') ? 1 : 0;
      if (turnLeft !== turnRight) {
        look.targetYaw += (turnLeft - turnRight) * FP_KEY_TURN_SPEED * dt;
        if (fpGlideRef.current) {
          fpGlideRef.current.toYaw = null;
        }
      }

      const glide = fpGlideRef.current;
      if (glide) {
        camera.position.x = THREE.MathUtils.damp(
          camera.position.x,
          glide.toPos.x,
          glide.lambda,
          dt
        );
        camera.position.y = THREE.MathUtils.damp(
          camera.position.y,
          glide.toPos.y,
          glide.lambda,
          dt
        );
        camera.position.z = THREE.MathUtils.damp(
          camera.position.z,
          glide.toPos.z,
          glide.lambda,
          dt
        );

        if (glide.toYaw !== null) {
          look.currentYaw = dampAngle(look.currentYaw, glide.toYaw, glide.lambda, dt);
          look.targetYaw = look.currentYaw;
        } else {
          look.currentYaw = dampAngle(look.currentYaw, look.targetYaw, LOOK_DAMP_LAMBDA, dt);
        }

        if (glide.toPitch !== null) {
          look.currentPitch = THREE.MathUtils.damp(
            look.currentPitch,
            glide.toPitch,
            glide.lambda,
            dt
          );
          look.targetPitch = look.currentPitch;
        } else {
          look.currentPitch = THREE.MathUtils.damp(
            look.currentPitch,
            look.targetPitch,
            LOOK_DAMP_LAMBDA,
            dt
          );
        }

        const posDone = camera.position.distanceToSquared(glide.toPos) < 0.0004;
        const yawDone =
          glide.toYaw === null ||
          Math.abs(normalizeAngle(glide.toYaw - look.currentYaw)) < 0.015;
        const pitchDone =
          glide.toPitch === null ||
          Math.abs(glide.toPitch - look.currentPitch) < 0.015;

        if (posDone && yawDone && pitchDone) {
          camera.position.copy(glide.toPos);
          if (glide.toYaw !== null) {
            look.currentYaw = glide.toYaw;
            look.targetYaw = glide.toYaw;
          }
          if (glide.toPitch !== null) {
            look.currentPitch = glide.toPitch;
            look.targetPitch = glide.toPitch;
          }
          fpGlideRef.current = null;
        }
      } else {
        // Silky inertia-damped look orientation
        look.currentYaw = dampAngle(look.currentYaw, look.targetYaw, LOOK_DAMP_LAMBDA, dt);
        look.currentPitch = THREE.MathUtils.damp(
          look.currentPitch,
          look.targetPitch,
          LOOK_DAMP_LAMBDA,
          dt
        );

        // WASD / Arrow keys + Mobile Walk D-pad (`kohei:fp-move`) velocity-damped movement
        const keyFwd =
          (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
          (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
        const keyRight =
          (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
          (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);

        const moveFwd = THREE.MathUtils.clamp(keyFwd + mobileMoveRef.current.forward, -1, 1);
        const moveRight = THREE.MathUtils.clamp(keyRight + mobileMoveRef.current.strafe, -1, 1);

        let desiredVx = 0;
        let desiredVz = 0;
        const hasMoveInput = Math.abs(moveFwd) > 0.01 || Math.abs(moveRight) > 0.01;

        if (hasMoveInput) {
          const fwdX = -Math.sin(look.currentYaw);
          const fwdZ = -Math.cos(look.currentYaw);
          const rightX = Math.cos(look.currentYaw);
          const rightZ = -Math.sin(look.currentYaw);

          let dirX = fwdX * moveFwd + rightX * moveRight;
          let dirZ = fwdZ * moveFwd + rightZ * moveRight;
          const dirLen = Math.hypot(dirX, dirZ);
          if (dirLen > 1e-5) {
            dirX /= dirLen;
            dirZ /= dirLen;
          }
          desiredVx = dirX * FP_WALK_SPEED;
          desiredVz = dirZ * FP_WALK_SPEED;
        }

        const vel = fpVelocityRef.current;
        const velLambda = hasMoveInput ? VELOCITY_ACCEL_LAMBDA : VELOCITY_FRICTION_LAMBDA;
        vel.x = THREE.MathUtils.damp(vel.x, desiredVx, velLambda, dt);
        vel.z = THREE.MathUtils.damp(vel.z, desiredVz, velLambda, dt);
        if (Math.abs(vel.x) < 0.002) vel.x = 0;
        if (Math.abs(vel.z) < 0.002) vel.z = 0;

        if (vel.x !== 0 || vel.z !== 0) {
          const moved = moveWithWallSlide(
            camera.position.x,
            camera.position.z,
            vel.x * dt,
            vel.z * dt,
            useModelStore.getState().helperVariant,
            FP_PLAYER_RADIUS
          );
          camera.position.x = moved.x;
          camera.position.z = moved.z;
          if (moved.blockedX) vel.x = 0;
          if (moved.blockedZ) vel.z = 0;
        }

        camera.position.y = THREE.MathUtils.damp(camera.position.y, FP_EYE_HEIGHT, 12, dt);
      }

      // Apply clean horizon-locked YXZ orientation
      camera.up.set(0, 1, 0);
      camera.rotation.order = 'YXZ';
      camera.rotation.set(look.currentPitch, look.currentYaw, 0, 'YXZ');

      // Update activeRoom ONLY when walking freely and crossing into a different room
      if (!fpGlideRef.current) {
        const detectedRoom = inferRoomFromPosition(camera.position.x, camera.position.z);
        if (detectedRoom !== lastReportedRoomRef.current) {
          lastReportedRoomRef.current = detectedRoom;
          const store = useModelStore.getState();
          if (store.activeRoom !== detectedRoom) {
            store.setActiveRoom(detectedRoom);
          }
        }
      }
    }

    // ------------------------------------------------------------------
    // 3. ZERO-RERENDER 60 FPS MINI-MAP POSE SYNC (`cameraPoseRef`)
    // ------------------------------------------------------------------
    const pose = cameraPoseRef.current;
    pose.x = camera.position.x;
    pose.y = camera.position.y;
    pose.z = camera.position.z;
    pose.mode = mode;

    if (mode === 'fp') {
      pose.yaw = normalizeAngle(fpLookRef.current.currentYaw);
      pose.pitch = fpLookRef.current.currentPitch;
    } else if (mode === '2d' && !orbitTransitionRef.current) {
      pose.yaw = 0;
      pose.pitch = -Math.PI / 2;
    } else {
      camera.getWorldDirection(scratchDirRef.current);
      const { yaw, pitch } = yawPitchFromDirection(
        scratchDirRef.current.x,
        scratchDirRef.current.y,
        scratchDirRef.current.z
      );
      pose.yaw = yaw;
      pose.pitch = pitch;
    }

    if (rawDelta > 0) {
      const instantFps = Math.min(120, 1 / rawDelta);
      pose.fps = Math.round(THREE.MathUtils.lerp(pose.fps || 60, instantFps, 0.15));
    }
  });

  const is2D = cameraMode === '2d';
  const orbitEnabled =
    !isDraggingFurniture && cameraMode !== 'fp' && !isOrbitTransitioning;
  const allowPan = is2D || !lockOrbitOrigin;
  const activeMouseButtons = is2D
    ? MOUSE_BUTTONS_2D
    : lockOrbitOrigin
      ? MOUSE_BUTTONS_3D_LOCKED
      : MOUSE_BUTTONS_3D_FREE;
  const activeTouches = is2D
    ? TOUCHES_2D
    : lockOrbitOrigin
      ? TOUCHES_3D_LOCKED
      : TOUCHES_3D_FREE;

  return (
    <OrbitControls
      ref={controlsRef}
      domElement={gl.domElement}
      makeDefault
      enabled={orbitEnabled}
      enableDamping
      dampingFactor={0.07}
      enableRotate={!is2D}
      enablePan={allowPan}
      enableZoom
      screenSpacePanning={is2D}
      rotateSpeed={0.75}
      zoomSpeed={0.9}
      panSpeed={0.85}
      mouseButtons={activeMouseButtons}
      touches={activeTouches}
      onStart={handleControlsStart}
    />
  );
};
