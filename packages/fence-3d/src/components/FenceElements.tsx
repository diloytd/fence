import { useState } from 'react';
import { Html } from '@react-three/drei';
import * as THREE from 'three';
import { getBayAverageHeight, getBayCenter, getBayTiltX } from '../hooks/useFenceGeometry';
import type { FenceBay, FenceGeometry, FenceType, TooltipInfo } from '../types';

interface FenceLagsProps {
  geometry: FenceGeometry;
  fenceType: FenceType;
  lagMaterial: THREE.MeshStandardMaterial;
  highlightedSegmentIndex?: number;
  onSegmentHover?: (segmentIndex: number) => void;
}

/**
 * Рендерит горизонтальные лаги между столбами.
 * @param {FenceLagsProps} props - Свойства компонента лаг.
 * @returns {JSX.Element | null} Группа лаг или null для типов без лаг.
 */
export const FenceLags = ({
  geometry,
  fenceType,
  lagMaterial,
  highlightedSegmentIndex = -1,
  onSegmentHover,
}: FenceLagsProps) => {
  const [tooltip, setTooltip] = useState<TooltipInfo | null>(null);
  const usesLags = fenceType === 'profiled' || fenceType === 'picket';

  if (!usesLags) {
    return null;
  }

  const { bays, lagYPositions, lagSize } = geometry;

  const handlePointerOver = (segmentIndex: number) => {
    onSegmentHover?.(segmentIndex);
    setTooltip({
      title: 'Лага',
      description: `${Math.round(lagSize.width * 1000)}×${Math.round(lagSize.depth * 1000)} мм, ${lagYPositions.length} ряд(а)`,
    });
  };

  const handlePointerOut = () => {
    onSegmentHover?.(-1);
    setTooltip(null);
  };

  return (
    <group>
      {bays.filter((bay) => !bay.isOpening).map((bay, bayIndex) => (
        lagYPositions.map((lagY, lagIndex) => {
          const center = getBayCenter(bay.start, bay.end);
          const tiltX = getBayTiltX(bay.startHeight, bay.endHeight, bay.length);
          const isHighlighted = bay.segmentIndex === highlightedSegmentIndex;
          const material = isHighlighted ? lagMaterial.clone() : lagMaterial;

          if (isHighlighted) {
            material.emissive = new THREE.Color('#2563eb');
            material.emissiveIntensity = 0.35;
          }

          return (
            <mesh
              key={`lag-${bayIndex}-${lagIndex}`}
              material={material}
              position={[center[0], lagY, center[2]]}
              rotation={[tiltX, bay.rotationY, 0]}
              onPointerOver={() => handlePointerOver(bay.segmentIndex)}
              onPointerOut={handlePointerOut}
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
  highlightedSegmentIndex?: number;
  onSegmentHover?: (segmentIndex: number) => void;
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
  highlightedSegmentIndex = -1,
  onSegmentHover,
}: FillingsProps) => {
  const fillBays = bays.filter((bay) => !bay.isOpening);

  const handlePointerOver = (segmentIndex: number) => {
    onSegmentHover?.(segmentIndex);
  };

  const handlePointerOut = () => {
    onSegmentHover?.(-1);
  };

  return (
    <group>
      {fillBays.map((bay, index) => {
        const center = getBayCenter(bay.start, bay.end);
        const avgHeight = getBayAverageHeight(bay.startHeight, bay.endHeight);
        const tiltX = getBayTiltX(bay.startHeight, bay.endHeight, bay.length);
        const key = `fill-${index}`;
        const isHighlighted = bay.segmentIndex === highlightedSegmentIndex;
        const hoverProps = {
          onPointerOver: () => handlePointerOver(bay.segmentIndex),
          onPointerOut: handlePointerOut,
        };

        if (fenceType === 'profiled') {
          return (
            <ProfiledPanel
              key={key}
              bay={bay}
              center={center}
              avgHeight={avgHeight}
              tiltX={tiltX}
              fillMaterial={fillMaterial}
              sheetDepth={geometry.sheetDepth}
              isHighlighted={isHighlighted}
              hoverProps={hoverProps}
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
              isHighlighted={isHighlighted}
              hoverProps={hoverProps}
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
              isHighlighted={isHighlighted}
              hoverProps={hoverProps}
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
            isHighlighted={isHighlighted}
            hoverProps={hoverProps}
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
  isHighlighted?: boolean;
  hoverProps?: {
    onPointerOver: () => void;
    onPointerOut: () => void;
  };
}

interface ProfiledPanelProps extends PanelProps {
  sheetDepth: number;
  fillMaterial: THREE.MeshStandardMaterial;
}

/**
 * Возвращает материал с подсветкой для выделенной стороны.
 * @param {THREE.MeshStandardMaterial} baseMaterial - Базовый материал.
 * @param {boolean} isHighlighted - Нужна ли подсветка.
 * @returns {THREE.MeshStandardMaterial} Материал для рендера.
 */
const getPanelMaterial = (
  baseMaterial: THREE.MeshStandardMaterial,
  isHighlighted = false,
): THREE.MeshStandardMaterial => {
  if (!isHighlighted) {
    return baseMaterial;
  }

  const material = baseMaterial.clone();
  material.emissive = new THREE.Color('#2563eb');
  material.emissiveIntensity = 0.35;

  return material;
};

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
  fillMaterial,
  isHighlighted = false,
  hoverProps,
}: ProfiledPanelProps) => {
  const waveCount = Math.max(Math.round(bay.length / 0.35), 2);
  const material = getPanelMaterial(fillMaterial, isHighlighted);

  return (
    <group
      position={[center[0], avgHeight / 2, center[2]]}
      rotation={[tiltX, bay.rotationY, 0]}
      {...hoverProps}
    >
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
  isHighlighted = false,
  hoverProps,
}: PicketPanelProps) => {
  const picketWidth = 0.1;
  const gap = 0.05;
  const count = Math.max(Math.floor(bay.length / (picketWidth + gap)), 1);
  const panelMaterial = getPanelMaterial(material, isHighlighted);

  return (
    <group
      position={[center[0], avgHeight / 2, center[2]]}
      rotation={[tiltX, bay.rotationY, 0]}
      {...hoverProps}
    >
      {Array.from({ length: count }).map((_, picketIndex) => {
        const x = -bay.length / 2 + picketWidth / 2 + picketIndex * (picketWidth + gap);
        const offsetZ = picketIndex % 2 === 0 ? 0 : sheetDepth * 2;

        return (
          <mesh
            key={`picket-${picketIndex}`}
            material={panelMaterial}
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
  isHighlighted = false,
  hoverProps,
}: RabitsaPanelProps) => {
  const cellSize = 0.05;
  const cols = Math.max(Math.floor(bay.length / cellSize), 2);
  const rows = Math.max(Math.floor(avgHeight / cellSize), 2);
  const panelMaterial = getPanelMaterial(material, isHighlighted);

  return (
    <group
      position={[center[0], avgHeight / 2, center[2]]}
      rotation={[tiltX, bay.rotationY, 0]}
      {...hoverProps}
    >
      {Array.from({ length: cols + 1 }).map((_, colIndex) => {
        const x = -bay.length / 2 + colIndex * (bay.length / cols);

        return (
          <mesh key={`v-${colIndex}`} material={panelMaterial} position={[x, 0, 0]}>
            <boxGeometry args={[wireSize, avgHeight, wireSize]} />
          </mesh>
        );
      })}
      {Array.from({ length: rows + 1 }).map((_, rowIndex) => {
        const y = -avgHeight / 2 + rowIndex * (avgHeight / rows);

        return (
          <mesh key={`h-${rowIndex}`} material={panelMaterial} position={[0, y, 0]}>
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
  isHighlighted = false,
  hoverProps,
}: Mesh3DPanelProps) => {
  const ribs = Math.max(Math.floor(bay.length / 0.25), 2);
  const panelMaterial = getPanelMaterial(material, isHighlighted);

  return (
    <group
      position={[center[0], avgHeight / 2, center[2]]}
      rotation={[tiltX, bay.rotationY, 0]}
      {...hoverProps}
    >
      <mesh material={panelMaterial}>
        <boxGeometry args={[bay.length, avgHeight, wireSize * 2]} />
      </mesh>
      {Array.from({ length: ribs }).map((_, ribIndex) => {
        const x = -bay.length / 2 + (ribIndex + 0.5) * (bay.length / ribs);

        return (
          <mesh key={`rib-${ribIndex}`} material={panelMaterial} position={[x, 0, wireSize * 3]} rotation={[0, 0, Math.PI / 6]}>
            <boxGeometry args={[wireSize, avgHeight * 0.95, wireSize * 4]} />
          </mesh>
        );
      })}
      <mesh material={panelMaterial} position={[0, avgHeight * 0.25, wireSize * 2]}>
        <boxGeometry args={[bay.length, wireSize, wireSize]} />
      </mesh>
      <mesh material={panelMaterial} position={[0, -avgHeight * 0.25, wireSize * 2]}>
        <boxGeometry args={[bay.length, wireSize, wireSize]} />
      </mesh>
    </group>
  );
};
