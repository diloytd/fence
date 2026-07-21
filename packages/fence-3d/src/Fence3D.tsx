import { Suspense, memo, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { Grid, OrbitControls, ContactShadows } from '@react-three/drei';
import { BuildAnimation } from './components/BuildAnimation';
import { FencePosts } from './components/FencePosts';
import { FenceLags, FenceFillings } from './components/FenceElements';
import { FenceOpenings, FenceDimensions } from './components/FenceOpenings';
import { useFenceGeometry } from './hooks/useFenceGeometry';
import { useFenceMaterials } from './utils/materials';
import type { Fence3DProps } from './types';

interface FenceSceneProps extends Fence3DProps {}

/**
 * Внутренняя 3D-сцена забора с освещением и элементами конструкции.
 * @param {FenceSceneProps} props - Пропсы модели забора.
 * @returns {JSX.Element} Группа объектов Three.js.
 */
const FenceScene = ({
  length,
  height,
  fenceType,
  metalThickness,
  coating,
  postType,
  postSpacing,
  lagRows,
  lagSection,
  foundationType,
  hasGates,
  hasWicket,
  gateWidth,
  wicketWidth,
  corners,
  vertices,
  closed,
  openings,
  highlightedSegmentIndex = -1,
  onSegmentHover,
  slope,
  color,
}: FenceSceneProps) => {
  const geometry = useFenceGeometry({
    length,
    height,
    fenceType,
    metalThickness,
    coating,
    postType,
    postSpacing,
    lagRows,
    lagSection,
    foundationType,
    hasGates,
    hasWicket,
    gateWidth,
    wicketWidth,
    corners,
    vertices,
    closed,
    openings,
    highlightedSegmentIndex,
    slope,
    color,
  });

  const materials = useFenceMaterials(coating, color);

  const buildKey = useMemo(
    () => JSON.stringify({
      length, height, fenceType, metalThickness, coating, postType,
      postSpacing, lagRows, lagSection, foundationType, hasGates,
      hasWicket, gateWidth, wicketWidth, corners, vertices, closed, openings,
      highlightedSegmentIndex, onSegmentHover, slope, color,
    }),
    [
      length, height, fenceType, metalThickness, coating, postType,
      postSpacing, lagRows, lagSection, foundationType, hasGates,
      hasWicket, gateWidth, wicketWidth, corners, vertices, closed, openings,
      highlightedSegmentIndex, onSegmentHover, slope, color,
    ],
  );

  return (
    <>
      <ambientLight intensity={0.55} />
      <directionalLight position={[8, 12, 6]} intensity={1.1} castShadow />
      <directionalLight position={[-6, 8, -4]} intensity={0.35} />

      <Grid
        args={[60, 60]}
        cellSize={1}
        cellThickness={0.6}
        sectionSize={5}
        sectionThickness={1.2}
        fadeDistance={45}
        fadeStrength={1}
        infiniteGrid
        position={[geometry.center[0], -0.01, geometry.center[2]]}
      />

      <BuildAnimation buildKey={buildKey}>
        <FencePosts
          geometry={geometry}
          height={height}
          slope={slope}
          postMaterial={materials.post}
          reinforcedMaterial={materials.postReinforced}
          foundationType={foundationType}
          concreteMaterial={materials.concrete}
          screwMaterial={materials.screw}
        />

        <FenceLags
          geometry={geometry}
          fenceType={fenceType}
          lagMaterial={materials.lag}
          highlightedSegmentIndex={highlightedSegmentIndex}
          onSegmentHover={onSegmentHover}
        />

        <FenceFillings
          bays={geometry.bays}
          geometry={geometry}
          fenceType={fenceType}
          fillMaterial={materials.fill}
          fillPicketMaterial={materials.fillPicket}
          meshMaterial={materials.mesh}
          mesh3dMaterial={materials.mesh3d}
          metalThickness={metalThickness}
          highlightedSegmentIndex={highlightedSegmentIndex}
          onSegmentHover={onSegmentHover}
        />

        <FenceOpenings bays={geometry.bays} gateMaterial={materials.gate} postMaterial={materials.post} />
      </BuildAnimation>

      <FenceDimensions
        length={length}
        height={height}
        center={geometry.center}
        corners={corners}
      />

      <ContactShadows
        position={[geometry.center[0], 0, geometry.center[2]]}
        opacity={0.35}
        scale={Math.max(length, 10)}
        blur={2.5}
        far={4}
      />

      <OrbitControls
        makeDefault
        target={geometry.center}
        maxPolarAngle={Math.PI / 2.05}
        minDistance={2}
        maxDistance={geometry.cameraDistance * 2.5}
      />
    </>
  );
};

/**
 * Интерактивная 3D-модель забора, синхронизированная с параметрами калькулятора.
 * @param {Fence3DProps} props - Входные параметры забора.
 * @returns {JSX.Element} Canvas с 3D-моделью.
 * @example
 * <Fence3D
 *   length={20}
 *   height={2}
 *   fenceType="profiled"
 *   metalThickness={0.5}
 *   coating="painted"
 *   postType="60×60"
 *   postSpacing={2.5}
 *   lagRows={2}
 *   lagSection="40×20"
 *   foundationType="concrete"
 *   hasGates
 *   hasWicket={false}
 *   corners={4}
 *   slope="none"
 *   color="#2c6fbb"
 * />
 */
export const Fence3D = memo(({
  className,
  canvasHeight = 420,
  ...sceneProps
}: Fence3DProps) => {
  const cameraPosition = useMemo((): [number, number, number] => {
    const dist = Math.max(sceneProps.length * 0.35, sceneProps.height * 3, 10);

    return [dist * 0.55, dist * 0.42, dist * 0.65];
  }, [sceneProps.length, sceneProps.height]);

  return (
    <div
      className={className}
      style={{
        width: '100%',
        height: canvasHeight,
        borderRadius: 16,
        overflow: 'hidden',
        background: 'linear-gradient(180deg, #dbeafe 0%, #f8fafc 60%)',
      }}
      aria-label="3D-модель забора"
      role="img"
    >
      <Canvas
        shadows
        camera={{ position: cameraPosition, fov: 45, near: 0.1, far: 200 }}
        gl={{ antialias: true, alpha: true }}
      >
        <Suspense fallback={null}>
          <FenceScene {...sceneProps} />
        </Suspense>
      </Canvas>
    </div>
  );
});

Fence3D.displayName = 'Fence3D';

export default Fence3D;
