import { useMemo } from 'react';
import { Html, Line } from '@react-three/drei';
import * as THREE from 'three';
import { getBayAverageHeight, getBayCenter, getBayTiltX } from '../hooks/useFenceGeometry';
import { getSideLengthForCorners } from '../utils/geometry';
import type { FenceBay } from '../types';

interface OpeningsProps {
  bays: FenceBay[];
  gateMaterial: THREE.MeshStandardMaterial;
  postMaterial: THREE.MeshStandardMaterial;
}

/**
 * Рендерит ворота и калитку в проёмах передней стороны.
 * @param {OpeningsProps} props - Свойства компонента проёмов.
 * @returns {JSX.Element} Группа ворот и калиток.
 */
export const FenceOpenings = ({ bays, gateMaterial, postMaterial }: OpeningsProps) => {
  const openingMaterial = useMemo(
    () => gateMaterial.clone(),
    [gateMaterial],
  );

  return (
    <group>
      {bays.filter((bay) => bay.isOpening).map((bay, index) => {
        const center = getBayCenter(bay.start, bay.end);
        const avgHeight = getBayAverageHeight(bay.startHeight, bay.endHeight);
        const tiltX = getBayTiltX(bay.startHeight, bay.endHeight, bay.length);
        const isGate = bay.openingType === 'gate';
        const frameWidth = 0.06;
        const postDepth = 0.06;

        if (isGate) {
          const leafWidth = bay.length / 2 - 0.08;

          return (
            <group
              key={`opening-${index}`}
              position={[center[0], avgHeight / 2, center[2]]}
              rotation={[tiltX, bay.rotationY, 0]}
            >
              <mesh material={postMaterial} position={[-bay.length / 2 + frameWidth / 2, 0, 0]}>
                <boxGeometry args={[frameWidth, avgHeight, postDepth]} />
              </mesh>
              <mesh material={postMaterial} position={[bay.length / 2 - frameWidth / 2, 0, 0]}>
                <boxGeometry args={[frameWidth, avgHeight, postDepth]} />
              </mesh>
              <mesh material={postMaterial} position={[0, avgHeight / 2 - frameWidth / 2, 0]}>
                <boxGeometry args={[bay.length, frameWidth, postDepth]} />
              </mesh>
              <mesh material={openingMaterial} position={[-leafWidth / 2 - frameWidth, 0, postDepth * 0.6]}>
                <boxGeometry args={[leafWidth, avgHeight - 0.15, 0.04]} />
              </mesh>
              <mesh
                material={openingMaterial}
                position={[leafWidth / 2 + frameWidth, 0, postDepth * 0.6]}
                rotation={[0, 0.22, 0]}
              >
                <boxGeometry args={[leafWidth, avgHeight - 0.15, 0.04]} />
              </mesh>
              <Html position={[0, avgHeight / 2 + 0.25, 0]} center style={{ pointerEvents: 'none' }}>
                <span style={{
                  background: 'rgba(15,23,42,0.9)',
                  color: '#fff',
                  padding: '2px 8px',
                  borderRadius: 6,
                  fontSize: 11,
                  fontWeight: 700,
                }}
                >
                  Ворота {bay.length.toFixed(1)} м
                </span>
              </Html>
            </group>
          );
        }

        return (
          <group
            key={`opening-${index}`}
            position={[center[0], avgHeight / 2, center[2]]}
            rotation={[tiltX, bay.rotationY, 0]}
          >
            <mesh material={postMaterial} position={[-bay.length / 2 + frameWidth / 2, 0, 0]}>
              <boxGeometry args={[frameWidth, avgHeight, postDepth]} />
            </mesh>
            <mesh material={postMaterial} position={[bay.length / 2 - frameWidth / 2, 0, 0]}>
              <boxGeometry args={[frameWidth, avgHeight, postDepth]} />
            </mesh>
            <mesh
              material={openingMaterial}
              position={[0, 0, postDepth * 0.5]}
              rotation={[0, -0.35, 0]}
            >
              <boxGeometry args={[bay.length - 0.12, avgHeight - 0.12, 0.04]} />
            </mesh>
            <Html position={[0, avgHeight / 2 + 0.25, 0]} center style={{ pointerEvents: 'none' }}>
              <span style={{
                background: 'rgba(15,23,42,0.9)',
                color: '#fff',
                padding: '2px 8px',
                borderRadius: 6,
                fontSize: 11,
                fontWeight: 700,
              }}
              >
                Калитка
              </span>
            </Html>
          </group>
        );
      })}
    </group>
  );
};

interface DimensionsProps {
  length: number;
  height: number;
  center: [number, number, number];
  corners: number;
}

interface DimensionLabelProps {
  position: [number, number, number];
  text: string;
}

/**
 * HTML-подпись размера в 3D-сцене.
 * @param {DimensionLabelProps} props - Позиция и текст подписи.
 * @returns {JSX.Element} Html-метка размера.
 */
const DimensionLabel = ({ position, text }: DimensionLabelProps) => (
  <Html position={position} center style={{ pointerEvents: 'none' }}>
    <span
      style={{
        background: '#2563eb',
        color: '#fff',
        padding: '2px 8px',
        borderRadius: '4px',
        fontSize: '11px',
        fontWeight: 700,
        whiteSpace: 'nowrap',
      }}
    >
      {text}
    </span>
  </Html>
);

/**
 * Отображает линейки с размерами длины и высоты забора.
 * @param {DimensionsProps} props - Свойства компонента измерений.
 * @returns {JSX.Element} Группа линий и подписей размеров.
 */
export const FenceDimensions = ({ length, height, center, corners }: DimensionsProps) => {
  const displayLength = getSideLengthForCorners(length, corners);
  const lengthY = height + 0.6;
  const lengthStart: [number, number, number] = [center[0] - displayLength / 2, lengthY, center[2] + 0.8];
  const lengthEnd: [number, number, number] = [center[0] + displayLength / 2, lengthY, center[2] + 0.8];
  const heightStart: [number, number, number] = [center[0] + displayLength / 2 + 0.5, 0, center[2]];
  const heightEnd: [number, number, number] = [center[0] + displayLength / 2 + 0.5, height, center[2]];

  const lengthPoints = useMemo(
    () => [
      new THREE.Vector3(...lengthStart),
      new THREE.Vector3(...lengthEnd),
    ] as [THREE.Vector3, THREE.Vector3],
    [lengthStart, lengthEnd],
  );

  const heightPoints = useMemo(
    () => [
      new THREE.Vector3(...heightStart),
      new THREE.Vector3(...heightEnd),
    ] as [THREE.Vector3, THREE.Vector3],
    [heightStart, heightEnd],
  );

  return (
    <group>
      <Line points={lengthPoints} color="#2563eb" lineWidth={2} />
      <Line points={heightPoints} color="#2563eb" lineWidth={2} />
      <DimensionLabel
        position={[(lengthStart[0] + lengthEnd[0]) / 2, lengthY + 0.15, lengthStart[2]]}
        text={`${displayLength.toFixed(1)} м`}
      />
      <DimensionLabel
        position={[heightEnd[0] + 0.3, height / 2, heightEnd[2]]}
        text={`${height.toFixed(1)} м`}
      />
    </group>
  );
};
