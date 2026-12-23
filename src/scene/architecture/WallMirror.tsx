import React, { useEffect, useMemo } from 'react';
import * as THREE from 'three';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
import { useModelStore } from '../../store/useModelStore';

/**
 * Flat mirror facing local +Z. A true reflection draws the whole flat a second time, so it is only
 * used while walking inside the bathroom; from elsewhere the mirror is a plain silver surface.
 */
export const WallMirror: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  const reflects = useModelStore((s) => s.cameraMode === 'fp' && s.activeRoom === 'bath');
  return reflects ? (
    <TrueReflection width={width} height={height} />
  ) : (
    <mesh>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial color="#DDE3E2" roughness={0.18} metalness={0.35} />
    </mesh>
  );
};

/** The reflector blends this over the picture; linear mid-grey leaves the colours as they are */
const NEUTRAL = new THREE.Color().setRGB(0.5, 0.5, 0.5);

const TrueReflection: React.FC<{ width: number; height: number }> = ({ width, height }) => {
  const mirror = useMemo(
    () =>
      new Reflector(new THREE.PlaneGeometry(width, height), {
        color: NEUTRAL,
        textureWidth: 1024,
        textureHeight: Math.round((1024 * height) / width),
        clipBias: 0.002,
      }),
    [width, height]
  );
  useEffect(
    () => () => {
      mirror.geometry.dispose();
      mirror.dispose();
    },
    [mirror]
  );
  return <primitive object={mirror} />;
};
