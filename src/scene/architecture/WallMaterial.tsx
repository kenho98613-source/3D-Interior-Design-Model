import React from 'react';
import { FRAMING_PLAN, useModelStore } from '../../store/useModelStore';
import { useArchitectureTextures } from './materials';

const SEE_THROUGH = 0.24;

/** Props for any surface that belongs to a wall, so that it fades together with the walls. */
export function useWallFade(): { transparent: boolean; opacity: number; depthWrite: boolean } {
  const faded = useModelStore((s) => s.translucentWalls);
  return faded
    ? { transparent: true, opacity: SEE_THROUGH, depthWrite: false }
    : { transparent: false, opacity: 1, depthWrite: true };
}

/** Painted or tiled wall finish. */
export const WallMaterial: React.FC<{ tiled?: boolean }> = ({ tiled = false }) => {
  const textures = useArchitectureTextures();
  const fade = useWallFade();
  return (
    <meshStandardMaterial
      // Three.js only picks up `transparent` on a new material
      key={fade.transparent ? 'faded' : 'solid'}
      color={tiled ? '#F5F1EB' : FRAMING_PLAN.stylePalette.wallCreamHex}
      map={tiled ? textures.kitchenWallTileMap : textures.creamPlasterMap}
      bumpMap={tiled ? undefined : textures.creamPlasterBump}
      bumpScale={0.004}
      roughness={tiled ? 0.42 : 0.88}
      metalness={0.02}
      {...fade}
    />
  );
};

/** `userData` of an invisible surface: furniture seen through it goes first */
export const OPENING = { opening: true } as const;

/**
 * True when a click on a wall or door should go to the furniture behind it: through a see-through
 * wall or an open doorway, what the user sees and aims at is the furniture.
 */
export function clickIsForFurniture(e: {
  object: { userData: Record<string, unknown> };
  intersections: readonly { eventObject: { userData: Record<string, unknown> } }[];
}): boolean {
  return (
    (useModelStore.getState().translucentWalls || e.object.userData.opening === true) &&
    e.intersections.some((hit) => hit.eventObject.userData.instanceId !== undefined)
  );
}
