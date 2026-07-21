import type { AdvancedParams, CalculatorFenceType, CalculatorState, SiteCondition } from '../types/calculator';

/**
 * Определяет уклон для расчёта по упрощённому вопросу пользователю.
 * @param {SiteCondition} siteCondition - Особенности участка.
 * @returns {string} Значение уклона для движка расчёта.
 */
export const mapSiteConditionToSlope = (siteCondition: SiteCondition): string => {
  if (siteCondition === 'sloped') {
    return 'medium';
  }

  return 'none';
};

/**
 * Автоматически подбирает инженерные параметры по типу забора и размерам.
 * @param {CalculatorFenceType} fenceType - Тип забора.
 * @param {number} height - Высота забора, м.
 * @returns {AdvancedParams} Скрытые параметры конструкции.
 */
export const deriveAdvancedParams = (
  fenceType: CalculatorFenceType,
  height: number,
): AdvancedParams => {
  const base: AdvancedParams = {
    postType: height > 2.2 ? 'metal80' : 'metal60',
    postStep: fenceType === 'chainlink' ? 3 : 2.5,
    lagRows: height > 2.5 ? 3 : 2,
    lagType: height > 2 ? '60x40' : '40x20',
    foundationType: 'concrete',
    metalThickness: '0.5',
    profiledCoating: 'polyester',
    meshHeight: Math.min(height, 2),
    cellSize: '50x50',
    wireThickness: '2',
    chainlinkCoating: 'zinc',
    sectionSize: height > 1.8 ? '2.5x2' : '2.5x1.5',
    rodThickness: '4',
    mesh3dCoating: 'polymer',
    picketWidth: 100,
    picketGap: 5,
    picketMount: 'single',
  };

  if (fenceType === 'chainlink') {
    return {
      ...base,
      postStep: 3,
      lagRows: 2,
    };
  }

  if (fenceType === 'mesh3d') {
    return {
      ...base,
      postStep: 2.5,
      lagRows: 2,
      postType: 'metal80',
    };
  }

  if (fenceType === 'picket') {
    return {
      ...base,
      picketGap: height > 2 ? 4 : 5,
    };
  }

  return base;
};

/**
 * Вычисляет corners и turns для движка расчёта из вершин схемы.
 * @param {CalculatorState} state - Состояние конфигуратора.
 * @returns {{ corners: number; turns: number }} Геометрические параметры.
 */
export const deriveGeometryCounts = (state: CalculatorState): { corners: number; turns: number } => {
  const vertexCount = state.vertices.length;

  if (vertexCount < 2) {
    return { corners: 0, turns: 0 };
  }

  if (state.closed) {
    return { corners: vertexCount, turns: 0 };
  }

  return { corners: 0, turns: Math.max(0, vertexCount - 2) };
};
