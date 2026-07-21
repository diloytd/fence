import { useMemo } from 'react';
import { computeFenceGeometry } from '../utils/geometry';
import type { Fence3DProps, FenceGeometry } from '../types';

/**
 * Вычисляет геометрию забора при изменении props.
 * @param {Fence3DProps} props - Пропсы 3D-модели.
 * @returns {FenceGeometry} Пересчитанная геометрия.
 */
export const useFenceGeometry = (props: Fence3DProps): FenceGeometry => useMemo(
  () => computeFenceGeometry({
    length: props.length,
    height: props.height,
    corners: props.corners,
    vertices: props.vertices,
    closed: props.closed,
    openings: props.openings,
    postSpacing: props.postSpacing,
    postType: props.postType,
    lagSection: props.lagSection,
    lagRows: props.lagRows,
    metalThickness: props.metalThickness,
    slope: props.slope,
    hasGates: props.hasGates,
    hasWicket: props.hasWicket,
    gateWidth: props.gateWidth,
    wicketWidth: props.wicketWidth,
  }),
  [
    props.length,
    props.height,
    props.corners,
    props.vertices,
    props.closed,
    props.openings,
    props.postSpacing,
    props.postType,
    props.lagSection,
    props.lagRows,
    props.metalThickness,
    props.slope,
    props.hasGates,
    props.hasWicket,
    props.gateWidth,
    props.wicketWidth,
  ],
);

/**
 * Возвращает среднюю высоту пролёта для позиционирования элементов.
 * @param {number} startHeight - Высота в начале пролёта.
 * @param {number} endHeight - Высота в конце пролёта.
 * @returns {number} Средняя высота.
 */
export const getBayAverageHeight = (startHeight: number, endHeight: number): number => (
  (startHeight + endHeight) / 2
);

/**
 * Возвращает центр пролёта в мировых координатах.
 * @param {[number, number, number]} start - Начало пролёта.
 * @param {[number, number, number]} end - Конец пролёта.
 * @returns {[number, number, number]} Центр пролёта.
 */
export const getBayCenter = (
  start: [number, number, number],
  end: [number, number, number],
): [number, number, number] => [
  (start[0] + end[0]) / 2,
  0,
  (start[2] + end[2]) / 2,
];

/**
 * Вычисляет угол наклона пролёта по рельефу.
 * @param {number} startHeight - Высота в начале.
 * @param {number} endHeight - Высота в конце.
 * @param {number} length - Длина пролёта.
 * @returns {number} Угол наклона по оси X (радианы).
 */
export const getBayTiltX = (startHeight: number, endHeight: number, length: number): number => {
  if (length <= 0) {
    return 0;
  }

  return Math.atan2(endHeight - startHeight, length);
};
