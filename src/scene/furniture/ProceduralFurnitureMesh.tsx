import React, { useEffect, useMemo, useState } from 'react';
import * as THREE from 'three';
import {
  buildFallbackMesh,
  disposeObject3D,
  getProceduralBuilderForItem,
  loadGlbModel,
} from '../../plugins/furniturePlugins';
import { isHung } from '../../furniture/placement';
import { useModelStore } from '../../store/useModelStore';
import type { FurnitureCatalogItem } from '../../types/model';

interface ProceduralFurnitureMeshProps {
  item: FurnitureCatalogItem;
  colorHex: string;
}

const GlbFurnitureMesh: React.FC<{
  item: FurnitureCatalogItem;
  colorHex: string;
}> = ({ item, colorHex }) => {
  const [loadedGroup, setLoadedGroup] = useState<THREE.Group | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let active = true;
    let currentObj: THREE.Group | null = null;

    if (!item.glbUrl) {
      setLoadedGroup(null);
      setStatus('error');
      return;
    }

    setStatus('loading');
    loadGlbModel(item.glbUrl, item.dimensions)
      .then((group) => {
        if (!active) {
          disposeObject3D(group);
          return;
        }
        currentObj = group;
        setLoadedGroup(group);
        setStatus('ready');
      })
      .catch(() => {
        if (!active) return;
        setLoadedGroup(null);
        setStatus('error');
      });

    return () => {
      active = false;
      if (currentObj) {
        disposeObject3D(currentObj);
      }
    };
  }, [
    item.glbUrl,
    item.dimensions.width,
    item.dimensions.depth,
    item.dimensions.height,
  ]);

  // Preserve original material colors and apply gentle tint when non-default swatch is chosen
  useEffect(() => {
    if (!loadedGroup) return;
    const isCustomTint =
      colorHex.toLowerCase() !== item.defaultColor.toLowerCase();
    const tintColor = new THREE.Color(colorHex);

    loadedGroup.traverse((node) => {
      if ((node as THREE.Mesh).isMesh) {
        const mesh = node as THREE.Mesh;
        const mats = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        for (const mat of mats) {
          if (mat instanceof THREE.MeshStandardMaterial) {
            if (!mat.userData.__origColor) {
              mat.userData.__origColor = mat.color.clone();
            }
            const origColor = mat.userData.__origColor as THREE.Color;
            mat.color.copy(origColor);
            if (isCustomTint) {
              mat.color.lerp(tintColor, 0.35);
            }
            mat.needsUpdate = true;
          }
        }
      }
    });
  }, [loadedGroup, colorHex, item.defaultColor]);

  const fallbackGroup = useMemo(() => {
    return buildFallbackMesh(item, colorHex, {
      opacity: status === 'loading' ? 0.55 : 0.92,
    });
  }, [item, colorHex, status]);

  useEffect(() => {
    return () => {
      disposeObject3D(fallbackGroup);
    };
  }, [fallbackGroup]);

  if (status === 'ready' && loadedGroup) {
    return <primitive object={loadedGroup} />;
  }

  return <primitive object={fallbackGroup} />;
};

const ProceduralModelCore: React.FC<{
  item: FurnitureCatalogItem;
  colorHex: string;
}> = ({ item, colorHex }) => {
  const lightingPreset = useModelStore((s) => s.lightingPreset);

  const objectGroup = useMemo(() => {
    const builder = getProceduralBuilderForItem(item);
    return builder(item, colorHex);
  }, [item, colorHex]);

  useEffect(() => {
    return () => {
      disposeObject3D(objectGroup);
    };
  }, [objectGroup]);

  // Seen from above, a hanging cabinet must not hide the bed or desk under it
  const seeThrough = useModelStore((s) => s.cameraMode === '2d') && isHung(item);
  useEffect(() => {
    objectGroup.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;
      for (const mat of [node.material].flat() as THREE.Material[]) {
        mat.userData.solid ??= { transparent: mat.transparent, opacity: mat.opacity };
        const { transparent, opacity } = mat.userData.solid;
        mat.transparent = seeThrough || transparent;
        mat.opacity = seeThrough ? opacity * 0.35 : opacity;
        mat.depthWrite = !seeThrough;
        mat.needsUpdate = true;
      }
    });
  }, [objectGroup, seeThrough]);

  const isWarmLamp =
    item.category === 'lighting' || item.generatorKey === 'lamp_floor_pleated';
  const lampIntensity =
    lightingPreset === 'warm-evening'
      ? 1.15
      : lightingPreset === 'morning'
        ? 0.42
        : 0.32;

  return (
    <group>
      <primitive object={objectGroup} />
      {isWarmLamp && (
        <pointLight
          position={[0.08, Math.max(0.4, item.dimensions.height - 0.28), 0]}
          color="#FFDCA8"
          intensity={lampIntensity}
          distance={3.2}
          decay={2}
        />
      )}
    </group>
  );
};

/**
 * Renders either a high-craft Modern Minimalist Cream PBR procedural furniture model
 * or a normalized external GLB/GLTF model with automatic grounding & fallback safety.
 */
export const ProceduralFurnitureMesh: React.FC<ProceduralFurnitureMeshProps> = ({
  item,
  colorHex,
}) => {
  // Without a URL (model file not restored) this shows the plain fallback block
  if (item.sourceType === 'glb') {
    return <GlbFurnitureMesh item={item} colorHex={colorHex} />;
  }
  return <ProceduralModelCore item={item} colorHex={colorHex} />;
};
