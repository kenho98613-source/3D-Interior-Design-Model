import * as THREE from 'three';
import { FRAMING_PLAN } from '../../store/useModelStore';
import type { CollisionBox, HelperRoomVariant, RoomId } from '../../types/model';

/** Eye-level camera height for First-Person walkthrough (meters) */
export const FP_EYE_HEIGHT = 1.58;

/** First-person player collision cylinder radius (meters) */
export const FP_PLAYER_RADIUS = 0.24;

/** Smooth interior walking speed (m/s) */
export const FP_WALK_SPEED = 2.1;

/** Optional Q/E yaw turn speed (rad/s) */
export const FP_KEY_TURN_SPEED = 1.85;

/** Maximum upward / downward look pitch in First-Person mode (+/- 55 degrees) */
export const FP_MAX_PITCH = THREE.MathUtils.degToRad(55);

/** Camera field of view presets per mode (degrees) */
export const CAMERA_FOV = {
  '3d': 45,
  '2d': 30,
  fp: 62,
} as const;

/** Default 3D Perspective hero camera anchored cleanly on Flat 304's true center origin */
export const DEFAULT_3D_POSE = {
  position: [3.08, 5.4, 7.65] as const,
  target: [3.08, 0.85, 1.95] as const,
};

/** Strict 3D free-pan target bounding box so unlocked panning can never drift into void/underground */
export const ORBIT_3D_TARGET_BOUNDS = {
  minX: 0.5,
  maxX: 5.65,
  minY: 0.25,
  maxY: 1.55,
  minZ: -0.8,
  maxZ: 4.0,
} as const;

/** Strict 2D architectural plan pan target bounds keeping Flat 304 always reachable */
export const ORBIT_2D_TARGET_BOUNDS = {
  minX: 0.2,
  maxX: 6.0,
  minZ: -1.2,
  maxZ: 4.4,
} as const;

/**
 * 2D Top-Down Architectural Plan pose:
 * +Z offset (0.08 m) guarantees stable strict North-up (-Z = screen up, +X = screen right)
 * with zero spherical azimuth twist inside OrbitControls, and height 15.8 m frames the
 * full Flat 304 footprint (Kitchen north to South wall) cleanly between top/bottom HUD pills.
 */
export const TOP_DOWN_Z_EPSILON = 0.08;
export const DEFAULT_2D_POSE = {
  target: [3.08, 0, 1.55] as const,
  height: 15.8,
};

/**
 * Clamp a 3D OrbitControls target inside Flat 304 bounds.
 * When `camPos` is supplied, shifts the camera by the exact clamped delta so
 * hitting a pan boundary stops smoothly without tilting the viewing angle.
 */
export function clamp3DTarget(
  target: THREE.Vector3,
  camPos?: THREE.Vector3
): boolean {
  const nextX = THREE.MathUtils.clamp(
    target.x,
    ORBIT_3D_TARGET_BOUNDS.minX,
    ORBIT_3D_TARGET_BOUNDS.maxX
  );
  const nextY = THREE.MathUtils.clamp(
    target.y,
    ORBIT_3D_TARGET_BOUNDS.minY,
    ORBIT_3D_TARGET_BOUNDS.maxY
  );
  const nextZ = THREE.MathUtils.clamp(
    target.z,
    ORBIT_3D_TARGET_BOUNDS.minZ,
    ORBIT_3D_TARGET_BOUNDS.maxZ
  );

  const dx = nextX - target.x;
  const dy = nextY - target.y;
  const dz = nextZ - target.z;
  if (dx === 0 && dy === 0 && dz === 0) return false;

  target.set(nextX, nextY, nextZ);
  if (camPos) {
    camPos.x += dx;
    camPos.y = Math.max(0.35, camPos.y + dy);
    camPos.z += dz;
  }
  return true;
}

/**
 * Clamp a 2D Top-Down OrbitControls target inside Flat 304 plan bounds while
 * keeping the overhead camera strictly aligned North-up with zero tilt.
 */
export function clamp2DTarget(
  target: THREE.Vector3,
  camPos?: THREE.Vector3
): boolean {
  const nextX = THREE.MathUtils.clamp(
    target.x,
    ORBIT_2D_TARGET_BOUNDS.minX,
    ORBIT_2D_TARGET_BOUNDS.maxX
  );
  const nextZ = THREE.MathUtils.clamp(
    target.z,
    ORBIT_2D_TARGET_BOUNDS.minZ,
    ORBIT_2D_TARGET_BOUNDS.maxZ
  );

  const dx = nextX - target.x;
  const dy = -target.y;
  const dz = nextZ - target.z;
  if (dx === 0 && Math.abs(dy) < 1e-5 && dz === 0) return false;

  target.set(nextX, 0, nextZ);
  if (camPos) {
    camPos.x += dx;
    camPos.z += dz;
  }
  return true;
}

/**
 * Standing showcase viewpoint right in front of the Helper's Room loft cabinet
 * when Option B is active (since Option B's lower pantry occupies the footprint).
 */
export const HELPER_OPTION_B_FP_VIEW = {
  x: 4.32,
  y: FP_EYE_HEIGHT,
  z: 3.45,
  yaw: -Math.PI / 2,
  pitch: -0.04,
};

/** Wrap angle into [-PI, PI] */
export function normalizeAngle(angle: number): number {
  let a = angle;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

/** Frame-rate-independent shortest-path exponential angle damping */
export function dampAngle(
  current: number,
  target: number,
  lambda: number,
  dt: number
): number {
  const diff = normalizeAngle(target - current);
  return current + diff * (1 - Math.exp(-lambda * dt));
}

/**
 * Convert a 3D look direction vector into First-Person yaw & pitch matching
 * `RoomZone.fpSpawn` convention (Euler 'YXZ'):
 *   yaw = 0       -> looks toward -Z (North)
 *   yaw = +PI/2   -> looks toward -X (West)
 *   yaw = -PI/2   -> looks toward +X (East)
 *   yaw = PI      -> looks toward +Z (South)
 */
export function yawPitchFromDirection(
  dx: number,
  dy: number,
  dz: number
): { yaw: number; pitch: number } {
  const len = Math.hypot(dx, dy, dz);
  if (len < 1e-6) {
    return { yaw: 0, pitch: 0 };
  }
  const nx = dx / len;
  const ny = dy / len;
  const nz = dz / len;
  const yaw = Math.atan2(-nx, -nz);
  const pitch = Math.asin(THREE.MathUtils.clamp(ny, -1, 1));
  return { yaw, pitch };
}

/** Return active walk colliders filtered by the selected Helper's Room variant */
export function getActiveWalkColliders(
  helperVariant: HelperRoomVariant
): readonly CollisionBox[] {
  return FRAMING_PLAN.fpWalkColliders.filter(
    (col) => !col.variantOnly || col.variantOnly === helperVariant
  );
}

/**
 * Clamp (x, z) inside the outer L-shaped walkable envelope of Flat 304:
 *   - Main hall rectangle: X in [0, 6.165], Z in [0, 4.525]
 *   - Kitchen north-east wing: X in [4.49, 6.165], Z in [-1.375, 0.78]
 */
export function clampToWalkableEnvelope(
  x: number,
  z: number,
  radius: number = FP_PLAYER_RADIUS
): { x: number; z: number } {
  const { envelope } = FRAMING_PLAN;
  const minX = envelope.minX + radius;
  const maxX = envelope.maxX - radius;
  const minZ = envelope.minZ + radius;
  const maxZ = envelope.maxZ - radius;

  let cx = THREE.MathUtils.clamp(x, minX, maxX);
  let cz = THREE.MathUtils.clamp(z, minZ, maxZ);

  // Exclude the NW re-entrant lightwell outside Master/Bath (X < 4.50 && Z < 0.02)
  const kitchenWestBoundary = 4.5 + radius;
  const northWallBoundary = envelope.hallMinZ + 0.02 + radius;
  if (cx < kitchenWestBoundary && cz < northWallBoundary) {
    const distToSouth = northWallBoundary - cz;
    const distToEast = kitchenWestBoundary - cx;
    if (distToSouth <= distToEast) {
      cz = northWallBoundary;
    } else {
      cx = kitchenWestBoundary;
    }
  }

  return { x: cx, z: cz };
}

/**
 * Resolve circle-vs-AABB penetration against all active colliders.
 * Circle resolution smoothly guides the player around doorway corners
 * (Kitchen 680mm, Bathroom 780mm, Master 760mm, Single 900mm, Helper 720mm)
 * without snagging.
 */
export function resolveCircleColliders(
  x: number,
  z: number,
  colliders: readonly CollisionBox[],
  radius: number = FP_PLAYER_RADIUS
): { x: number; z: number; collided: boolean } {
  let px = x;
  let pz = z;
  let collided = false;
  const rSq = radius * radius;

  for (let pass = 0; pass < 4; pass++) {
    let anyPush = false;

    for (let i = 0; i < colliders.length; i++) {
      const col = colliders[i];
      const closestX = THREE.MathUtils.clamp(px, col.minX, col.maxX);
      const closestZ = THREE.MathUtils.clamp(pz, col.minZ, col.maxZ);
      const dx = px - closestX;
      const dz = pz - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < rSq) {
        collided = true;
        anyPush = true;

        if (distSq > 1e-10) {
          const dist = Math.sqrt(distSq);
          const push = radius - dist + 0.0005;
          px += (dx / dist) * push;
          pz += (dz / dist) * push;
        } else {
          // Circle center is inside the AABB: push out along the shallowest face
          const penLeft = Math.abs(px - col.minX);
          const penRight = Math.abs(col.maxX - px);
          const penTop = Math.abs(pz - col.minZ);
          const penBottom = Math.abs(col.maxZ - pz);
          const minPen = Math.min(penLeft, penRight, penTop, penBottom);

          if (minPen === penLeft) {
            px = col.minX - radius - 0.001;
          } else if (minPen === penRight) {
            px = col.maxX + radius + 0.001;
          } else if (minPen === penTop) {
            pz = col.minZ - radius - 0.001;
          } else {
            pz = col.maxZ + radius + 0.001;
          }
        }
      }
    }

    const clamped = clampToWalkableEnvelope(px, pz, radius);
    if (clamped.x !== px || clamped.z !== pz) {
      collided = true;
      px = clamped.x;
      pz = clamped.z;
    }

    if (!anyPush) break;
  }

  return { x: px, z: pz, collided };
}

/**
 * Move the first-person player by (dx, dz) with independent X and Z axis resolution
 * and automatic sub-stepping so diagonal movement slides smoothly along walls
 * and passes cleanly through every doorway without tunneling or sticking.
 */
export function moveWithWallSlide(
  curX: number,
  curZ: number,
  dx: number,
  dz: number,
  helperVariant: HelperRoomVariant,
  radius: number = FP_PLAYER_RADIUS
): { x: number; z: number; blockedX: boolean; blockedZ: boolean } {
  const colliders = getActiveWalkColliders(helperVariant);
  const totalDist = Math.hypot(dx, dz);
  if (totalDist < 1e-6) {
    const settled = resolveCircleColliders(curX, curZ, colliders, radius);
    return { x: settled.x, z: settled.z, blockedX: false, blockedZ: false };
  }

  const maxStep = radius * 0.45;
  const steps = Math.max(1, Math.ceil(totalDist / maxStep));
  const stepX = dx / steps;
  const stepZ = dz / steps;

  let x = curX;
  let z = curZ;
  let blockedX = false;
  let blockedZ = false;

  for (let s = 0; s < steps; s++) {
    // 1. Resolve X movement independently
    if (Math.abs(stepX) > 1e-7) {
      const resX = resolveCircleColliders(x + stepX, z, colliders, radius);
      if (Math.abs(resX.x - (x + stepX)) > Math.abs(stepX) * 0.55) {
        blockedX = true;
      }
      x = resX.x;
      z = resX.z;
    }

    // 2. Resolve Z movement independently
    if (Math.abs(stepZ) > 1e-7) {
      const resZ = resolveCircleColliders(x, z + stepZ, colliders, radius);
      if (Math.abs(resZ.z - (z + stepZ)) > Math.abs(stepZ) * 0.55) {
        blockedZ = true;
      }
      x = resZ.x;
      z = resZ.z;
    }
  }

  return { x, z, blockedX, blockedZ };
}

/** Resolve any target (x, z) (e.g., from floor double-click or mini-map click) to a walkable spot */
export function resolveSafeFpPoint(
  x: number,
  z: number,
  helperVariant: HelperRoomVariant,
  radius: number = FP_PLAYER_RADIUS
): { x: number; z: number } {
  const clamped = clampToWalkableEnvelope(x, z, radius);
  const colliders = getActiveWalkColliders(helperVariant);
  const resolved = resolveCircleColliders(clamped.x, clamped.z, colliders, radius);
  return { x: resolved.x, z: resolved.z };
}

/** Return a guaranteed-walkable First-Person spawn pose for a given room & helper variant */
export function resolveSafeFpSpawn(
  roomId: RoomId,
  helperVariant: HelperRoomVariant
): { x: number; y: number; z: number; yaw: number; pitch: number } {
  // Option B fills the helper room footprint with a lower pantry + upper loft bed,
  // so frame it cleanly from eye-level just outside the cabinet wall.
  if (roomId === 'helper' && helperVariant === 'optionB') {
    return { ...HELPER_OPTION_B_FP_VIEW };
  }

  const room =
    FRAMING_PLAN.rooms.find((r) => r.id === roomId) ?? FRAMING_PLAN.rooms[0];
  const safe = resolveSafeFpPoint(
    room.fpSpawn.position[0],
    room.fpSpawn.position[2],
    helperVariant
  );

  return {
    x: safe.x,
    y: FP_EYE_HEIGHT,
    z: safe.z,
    yaw: room.fpSpawn.yaw,
    pitch: THREE.MathUtils.clamp(
      room.fpSpawn.pitch ?? -0.06,
      -FP_MAX_PITCH,
      FP_MAX_PITCH
    ),
  };
}

/** Compute an ideal 2D top-down framing target and altitude for a specific room */
export function getRoom2DFocus(roomId: RoomId): {
  target: [number, number, number];
  height: number;
} {
  const room =
    FRAMING_PLAN.rooms.find((r) => r.id === roomId) ?? FRAMING_PLAN.rooms[0];
  const { minX, maxX, minZ, maxZ } = room.bounds;
  const cx = (minX + maxX) * 0.5;
  const cz = (minZ + maxZ) * 0.5;
  const span = Math.max(maxX - minX, maxZ - minZ);
  const height = THREE.MathUtils.clamp(span * 2.25, 5.4, 11.2);
  return {
    target: [cx, 0, cz],
    height,
  };
}
