import { useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getBayAverageHeight, getBayCenter, getBayTiltX } from '../hooks/useFenceGeometry';
import type { FenceBay, FenceGeometry, FenceType, TooltipInfo } from '../types';

interface FenceLagsProps {
  geometry: FenceGeometry;
  fenceType: FenceType;
  lagMaterial: THREE.MeshStandardMaterial;
}

/**
 * Рендерит горизонтальные лаги между столбами.
 * @param {FenceLagsProps} props - Свойства компонента лаг.
 * @returns {JSX.Element | null} Группа лаг или null для типов без лаг.
 */
export const FenceLags = ({ geometry, fenceType, lagMaterial }: FenceLagsProps) => {
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null);
  const usesLags = fenceType === 'profiled' || fenceType === 'picket';

  if (!usesLags) {
    return null;
  }

  const { bays, lagYPositions, lagSize } = geometry;

  const handlePointerOver = () => {
    setTooltip({
      title: 'Лага',
      description: `${Math.round(lagSize.width * 1000)}×${Math.round(lagSize.depth * 1000)} мм, ${lagYPositions.length} ряд(а)`,
    });
  };

  return (
    <group>
      {bays.filter((bay) => !bay.isOpening).map((bay, bayIndex) => (
        lagYPositions.map((lagY, lagIndex) => {
          const center = getBayCenter(bay.start, bay.end);
          const tiltX = getBayTiltX(bay.startHeight, bay.endHeight, bay.length);

          return (
            <mesh
              key={`lag-${bayIndex}-${lagIndex}`}
              material={lagMaterial}
              position={[center[0], lagY, center[2]]}
              rotation={[tiltX, bay.rotationY, 0]}
              onPointerOver={handlePointerOver}
              onPointerOut={() => setTooltip(null)}
            >
              <boxGeometry args={[bay.length, lagSize.depth, lagSize.width]} />
            </mesh>
          );
        })
      ))}

      {tooltip && (
        <Html position={[0, lagYPositions[lagYPositions.length - 1] + 0.5, 0]} center style={{ pointerEvents: 'none' }}>
          <div
            style={{
              background: 'rgba(15, 23, 42, 0.92)',
              color: '#fff',
              padding: '8px 12px',
              borderRadius: '8px',
              fontSize: '12px',
              whiteSpace: 'nowrap',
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

interface FillingsProps {
  bays: FenceBay[];
  geometry: FenceGeometry;
  fenceType: FenceType;
  fillMaterial: THREE.MeshStandardMaterial;
  fillPicketMaterial: THREE.MeshStandardMaterial;
  meshMaterial: THREE.MeshStandardMaterial;
  mesh3dMaterial: THREE.MeshStandardMaterial;
  metalThickness: number;
}

/**
 * Рендерит заполнение пролётов в зависимости от типа забора.
 * @param {FillingsProps} props - Свойства компонента заполнения.
 * @returns {JSX.Element} Группа элементов заполнения.
 */
export const FenceFillings = ({
  bays,
  geometry,
  fenceType,
  fillMaterial,
  fillPicketMaterial,
  meshMaterial,
  mesh3dMaterial,
  metalThickness,
}: FillingsProps) => {
  const fillBays = bays.filter((bay) => !bay.isOpening);

  return (
    <group>
      {fillBays.map((bay, index) => {
        const center = getBayCenter(bay.start, bay.end);
        const avgHeight = getBayAverageHeight(bay.startHeight, bay.endHeight);
        const tiltX = getBayTiltX(bay.startHeight, bay.endHeight, bay.length);
        const key = `fill-${index}`;

        if (fenceType === 'profiled') {
          return (
            <ProfiledPanel
              key={key}
              bay={bay}
              center={center}
              avgHeight={avgHeight}
              tiltX={tiltX}
              sheetDepth={geometry.sheetDepth}
              material={fillMaterial}
            />
          );
        }

        if (fenceType === 'picket') {
          return (
            <PicketPanel
              key={key}
              bay={bay}
              center={center}
              avgHeight={avgHeight}
              tiltX={tiltX}
              material={fillPicketMaterial}
              sheetDepth={geometry.sheetDepth}
            />
          );
        }

        if (fenceType === 'rabitsa') {
          return (
            <RabitsaPanel
              key={key}
              bay={bay}
              center={center}
              avgHeight={avgHeight}
              tiltX={tiltX}
              material={meshMaterial}
              wireSize={metalThickness / 1000}
            />
          );
        }

        return (
          <Mesh3DPanel
            key={key}
            bay={bay}
            center={center}
            avgHeight={avgHeight}
            tiltX={tiltX}
            material={mesh3dMaterial}
            wireSize={Math.max(metalThickness / 800, 0.004)}
          />
        );
      })}
    </group>
  );
};

interface PanelProps {
  bay: FenceBay;
  center: [number, number, number];
  avgHeight: number;
  tiltX: number;
}

interface ProfiledPanelProps extends PanelProps {
  sheetDepth: number;
  material: THREE.MeshStandardMaterial;
}

/**
 * Панель профнастила с волнами.
 * @param {ProfiledPanelProps} props - Свойства панели.
 * @returns {JSX.Element} Mesh профлиста.
 */
const ProfiledPanel = ({
  bay,
  center,
  avgHeight,
  tiltX,
  sheetDepth,
  material,
}: ProfiledPanelProps) => {
  const waveCount = Math.max(Math.round(bay.length / 0.35), 2);

  return (
    <group position={[center[0], avgHeight / 2, center[2]]} rotation={[tiltX, bay.rotationY, 0]}>
      <mesh material={material} position={[0, 0, sheetDepth * 2]}>
        <boxGeometry args={[bay.length, avgHeight, sheetDepth]} />
      </mesh>
      {Array.from({ length: waveCount }).map((_, waveIndex) => {
        const x = -bay.length / 2 + (waveIndex + 0.5) * (bay.length / waveCount);

        return (
          <mesh
            key={`wave-${waveIndex}`}
            material={material}
            position={[x, 0, sheetDepth * 3]}
            rotation={[0, 0, 0]}
          >
            <boxGeometry args={[bay.length / waveCount * 0.85, avgHeight, sheetDepth * 1.5]} />
          </mesh>
        );
      })}
    </group>
  );
};

interface PicketPanelProps extends PanelProps {
  material: THREE.MeshStandardMaterial;
  sheetDepth: number;
}

/**
 * Штакетник с зазорами в шахматном порядке.
 * @param {PicketPanelProps} props - Свойства панели.
 * @returns {JSX.Element} Группа планок штaketника.
 */
const PicketPanel = ({
  bay,
  center,
  avgHeight,
  tiltX,
  material,
  sheetDepth,
}: PicketPanelProps) => {
  const picketWidth = 0.1;
  const gap = 0.05;
  const count = Math.max(Math.floor(bay.length / (picketWidth + gap)), 1);

  return (
    <group position={[center[0], avgHeight / 2, center[2]]} rotation={[tiltX, bay.rotationY, 0]}>
      {Array.from({ length: count }).map((_, picketIndex) => {
        const x = -bay.length / 2 + picketWidth / 2 + picketIndex * (picketWidth + gap);
        const offsetZ = picketIndex % 2 === 0 ? 0 : sheetDepth * 2;

        return (
          <mesh
            key={`picket-${picketIndex}`}
            material={material}
            position={[x, 0, offsetZ]}
          >
            <boxGeometry args={[picketWidth, avgHeight, sheetDepth * 3]} />
          </mesh>
        );
      })}
    </group>
  );
};

interface RabitsaPanelProps extends PanelProps {
  material: THREE.MeshStandardMaterial;
  wireSize: number;
}

/**
 * Сетка-рабица из перекрещивающихся проволок.
 * @param {RabitsaPanelProps} props - Свойства панели.
 * @returns {JSX.Element} Группа проволок сетки.
 */
const RabitsaPanel = ({
  bay,
  center,
  avgHeight,
  tiltX,
  material,
  wireSize,
}: RabitsaPanelProps) => {
  const cellSize = 0.05;
  const cols = Math.max(Math.floor(bay.length / cellSize), 2);
  const rows = Math.max(Math.floor(avgHeight / cellSize), 2);

  return (
    <group position={[center[0], avgHeight / 2, center[2]]} rotation={[tiltX, bay.rotationY, 0]}>
      {Array.from({ length: cols + 1 }).map((_, colIndex) => {
        const x = -bay.length / 2 + colIndex * (bay.length / cols);

        return (
          <mesh key={`v-${colIndex}`} material={material} position={[x, 0, 0]}>
            <boxGeometry args={[wireSize, avgHeight, wireSize]} />
          </mesh>
        );
      })}
      {Array.from({ length: rows + 1 }).map((_, rowIndex) => {
        const y = -avgHeight / 2 + rowIndex * (avgHeight / rows);

        return (
          <mesh key={`h-${rowIndex}`} material={material} position={[0, y, 0]}>
            <boxGeometry args={[bay.length, wireSize, wireSize]} />
          </mesh>
        );
      })}
    </group>
  );
};

interface Mesh3DPanelProps extends PanelProps {
  material: THREE.MeshStandardMaterial;
  wireSize: number;
}

/**
 * 3D-сетка с V-образными рёбрами жёсткости.
 * @param {Mesh3DPanelProps} props - Свойства панели.
 * @returns {JSX.Element} Секционная 3D-панель.
 */
const Mesh3DPanel = ({
  bay,
  center,
  avgHeight,
  tiltX,
  material,
  wireSize,
}: Mesh3DPanelProps) => {
  const ribs = Math.max(Math.floor(bay.length / 0.25), 2);

  return (
    <group position={[center[0], avgHeight / 2, center[2]]} rotation={[tiltX, bay.rotationY, 0]}>
      <mesh material={material}>
        <boxGeometry args={[bay.length, avgHeight, wireSize * 2]} />
      </mesh>
      {Array.from({ length: ribs }).map((_, ribIndex) => {
        const x = -bay.length / 2 + (ribIndex + 0.5) * (bay.length / ribs);

        return (
          <mesh key={`rib-${ribIndex}`} material={material} position={[x, 0, wireSize * 3]} rotation={[0, 0, Math.PI / 6]}>
            <boxGeometry args={[wireSize, avgHeight * 0.95, wireSize * 4]} />
          </mesh>
        );
      })}
      <mesh material={material} position={[0, avgHeight * 0.25, wireSize * 2]}>
        <boxGeometry args={[bay.length, wireSize, wireSize]} />
      </mesh>
      <mesh material={material} position={[0, -avgHeight * 0.25, wireSize * 2]}>
        <boxGeometry args={[bay.length, wireSize, wireSize]} />
      </mesh>
    </group>
  );
};
