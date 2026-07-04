import { useRef, useEffect, type ReactNode } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface BuildAnimationProps {
  /** Дочерние 3D-элементы. */
  children: ReactNode;
  /** Ключ для перезапуска анимации при смене параметров. */
  buildKey: string;
}

/**
 * Анимирует «вырастание» забора снизу вверх при изменении параметров.
 * @param {BuildAnimationProps} props - Свойства группы анимации.
 * @returns {JSX.Element} Группа с анимированным scale.y.
 */
export const BuildAnimation = ({ children, buildKey }: BuildAnimationProps) => {
  const groupRef = useRef<THREE.Group>(null);
  const progressRef = useRef(0);

  useEffect(() => {
    progressRef.current = 0;
  }, [buildKey]);

  useFrame((_, delta) => {
    if (!groupRef.current) {
      return;
    }

    progressRef.current = THREE.MathUtils.clamp(progressRef.current + delta * 1.8, 0, 1);
    const eased = 1 - Math.pow(1 - progressRef.current, 3);
    groupRef.current.scale.y = eased;
  });

  return (
    <group ref={groupRef} scale={[1, 0.001, 1]}>
      {children}
    </group>
  );
};
