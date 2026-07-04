import { useMemo, useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getHeightAt } from '../utils/geometry';
import type { FenceGeometry, FoundationType, SlopeType, TooltipInfo } from '../types';

interface FencePostsProps {
  geometry: FenceGeometry;
  height: number;
  slope: SlopeType;
  postMaterial: THREE.MeshStandardMaterial;
  reinforcedMaterial: THREE.MeshStandardMaterial;
  foundationType: FoundationType;
  concreteMaterial: THREE.MeshStandardMaterial;
  screwMaterial: THREE.MeshStandardMaterial;
}

/**
 * Рендерит столбы забора с тултипами и фундаментами.
 * @param {FencePostsProps} props - Свойства компонента столбов.
 * @returns {JSX.Element} Группа столбов и фундаментов.
 */
export const FencePosts = ({
  geometry,
  height,
  slope,
  postMaterial,
  reinforcedMaterial,
  foundationType,
  concreteMaterial,
  screwMaterial,
}: FencePostsProps) => {
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null);
  const { posts, postSize } = geometry;

  const postGeometry = useMemo(() => new THREE.BoxGeometry(1, 1, 1), []);

  const handlePointerOver = (reinforced: boolean) => {
    setTooltip({
      title: reinforced ? 'Усиленный угловой столб' : 'Столб',
      description: reinforced
        ? `${Math.round(postSize.width * 1200)}×${Math.round(postSize.depth * 1200)} мм`
        : `${Math.round(postSize.width * 1000)}×${Math.round(postSize.depth * 1000)} мм`,
    });
  };

  const handlePointerOut = () => setTooltip(null);

  return (
    <group>
      {posts.map((post, index) => {
        const postHeight = getHeightAt(height, post.slopeT, slope);
        const isReinforced = post.isReinforced;
        const width = isReinforced ? postSize.width * 1.2 : postSize.width;
        const depth = isReinforced ? postSize.depth * 1.2 : postSize.depth;
        const material = isReinforced ? reinforcedMaterial : postMaterial;

        return (
          <mesh
            key={`post-${index}`}
            geometry={postGeometry}
            material={material}
            position={[post.position[0], postHeight / 2, post.position[2]]}
            rotation={[0, post.rotationY, 0]}
            scale={[width, postHeight, depth]}
            onPointerOver={() => handlePointerOver(isReinforced)}
            onPointerOut={handlePointerOut}
          />
        );
      })}

      {foundationType !== 'none' && posts.map((post, index) => {
        const foundationSize = postSize.width * 1.6;
        const foundationHeight = foundationType === 'concrete' ? 0.35 : 0.15;
        const y = foundationType === 'screw' ? 0.08 : foundationHeight / 2;

        return (
          <mesh
            key={`foundation-${index}`}
            material={foundationType === 'screw' ? screwMaterial : concreteMaterial}
            position={[post.position[0], y, post.position[2]]}
            rotation={[0, post.rotationY, 0]}
          >
            {foundationType === 'screw' ? (
              <cylinderGeometry args={[foundationSize * 0.35, foundationSize * 0.5, 0.16, 8]} />
            ) : (
              <boxGeometry args={[foundationSize, foundationHeight, foundationSize]} />
            )}
          </mesh>
        );
      })}

      {tooltip && (
        <Html position={[0, height + 0.8, 0]} center style={{ pointerEvents: 'none' }}>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.92)',
              color: '#fff',
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 16px rgba(0,0,0,0.25)',
            }}
          >
            <strong>{tooltip.title}</strong>
            <div style={{ opacity: 0.85, marginTop: 2 }}>{tooltip.description}</div>
          </div>
        </Html>
      )}
    </group>
  );
};
