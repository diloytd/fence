import type { Fence3DProps, FenceOpeningPlacement } from '@calc-fence/fence-3d';
import { mapCalculatorToFence3D } from '@calc-fence/fence-3d';
import { deriveGeometryCounts } from './auto-params';
import { stateToFormData } from './calculator-engine';
import type { CalculatorState } from '../types/calculator';

/**
 * Преобразует состояние конфигуратора в props для 3D-модели.
 * @param {CalculatorState} state - Состояние конфигуратора.
 * @param {number} [highlightedSegmentIndex=-1] - Подсвеченная сторона.
 * @returns {Fence3DProps} Props для Fence3D.
 */
export const mapStateToFence3D = (
  state: CalculatorState,
  highlightedSegmentIndex = -1,
): Fence3DProps => {
  const formData = stateToFormData(state);
  const base = mapCalculatorToFence3D({
    ...formData,
    fenceType: formData.fenceType,
    corners: deriveGeometryCounts(state).corners,
    color: state.color,
  });

  const openings: FenceOpeningPlacement[] = state.openings.map((opening) => ({
    segmentIndex: opening.segmentIndex,
    position: opening.position,
    width: opening.width,
    type: opening.type,
  }));

  return {
    ...base,
    vertices: state.vertices,
    closed: state.closed,
    openings,
    hasGates: false,
    hasWicket: false,
    highlightedSegmentIndex,
    color: state.color,
  };
};
