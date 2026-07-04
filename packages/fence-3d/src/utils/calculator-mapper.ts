import type { CoatingType, Fence3DProps, FenceType, FoundationType, SlopeType } from '../types';

/** Сырые значения формы калькулятора calc-fence. */
export interface CalculatorFormValues {
  length: number;
  height: number;
  fenceType: string;
  metalThickness?: string | number;
  profiledCoating?: string;
  mesh3dCoating?: string;
  chainlinkCoating?: string;
  postType: string;
  postStep: number;
  lagRows: number;
  lagType: string;
  foundationType: string;
  hasSwingGate?: boolean;
  hasSlidingGate?: boolean;
  hasWicket?: boolean;
  swingGateWidth?: number;
  slidingGateWidth?: number;
  corners: number;
  slope: string;
  color?: string;
}

/**
 * Преобразует тип забора из калькулятора в тип 3D-модели.
 * @param {string} fenceType - Значение поля fenceType формы.
 * @returns {FenceType} Тип для Fence3D.
 */
export const mapFenceType = (fenceType: string): FenceType => {
  if (fenceType === 'chainlink') {
    return 'rabitsa';
  }

  if (fenceType === 'mesh3d') {
    return '3d';
  }

  if (fenceType === 'picket' || fenceType === 'profiled') {
    return fenceType;
  }

  return 'profiled';
};

/**
 * Преобразует тип столба из калькулятора в строку сечения.
 * @param {string} postType - Значение postType формы.
 * @returns {string} Сечение столба «AxB».
 */
export const mapPostType = (postType: string): string => {
  const map: Record<string, string> = {
    metal60: '60×60',
    metal80: '80×80',
    concrete: '100×100',
    screw: '80×80',
  };

  return map[postType] ?? postType;
};

/**
 * Преобразует тип фундамента калькулятора в тип 3D-модели.
 * @param {string} foundationType - Значение foundationType формы.
 * @returns {FoundationType} Тип фундамента для Fence3D.
 */
export const mapFoundationType = (foundationType: string): FoundationType => {
  if (foundationType === 'pile') {
    return 'screw';
  }

  if (foundationType === 'strip') {
    return 'concrete';
  }

  if (foundationType === 'none') {
    return 'none';
  }

  return 'concrete';
};

/**
 * Определяет покрытие по типу забора и значению формы.
 * @param {CalculatorFormValues} values - Значения формы.
 * @returns {CoatingType} Тип покрытия для Fence3D.
 */
export const mapCoating = (values: CalculatorFormValues): CoatingType => {
  const coating = values.profiledCoating ?? values.mesh3dCoating ?? values.chainlinkCoating ?? 'zinc';

  return coating === 'zinc' ? 'galvanized' : 'painted';
};

/**
 * Преобразует уклон участка из калькулятора.
 * @param {string} slope - Значение поля slope.
 * @returns {SlopeType} Тип уклона для Fence3D.
 */
export const mapSlope = (slope: string): SlopeType => {
  const map: Record<string, SlopeType> = {
    flat: 'none',
    none: 'none',
    low: 'small',
    small: 'small',
    medium: 'medium',
    high: 'large',
    strong: 'large',
    large: 'large',
  };

  return map[slope] ?? 'none';
};

/**
 * Преобразует значения формы калькулятора в props компонента Fence3D.
 * @param {CalculatorFormValues} values - Текущие значения формы калькулятора.
 * @returns {Fence3DProps} Props для рендера 3D-модели.
 * @example
 * const props = mapCalculatorToFence3D(readFormData());
 * <Fence3D {...props} />
 */
export const mapCalculatorToFence3D = (values: CalculatorFormValues): Fence3DProps => {
  const hasGates = Boolean(values.hasSwingGate || values.hasSlidingGate);
  const gateWidth = values.hasSlidingGate
    ? values.slidingGateWidth ?? 4
    : values.swingGateWidth ?? 4;

  return {
    length: values.length,
    height: values.height,
    fenceType: mapFenceType(values.fenceType),
    metalThickness: Number(values.metalThickness) || 0.5,
    coating: mapCoating(values),
    postType: mapPostType(values.postType),
    postSpacing: values.postStep,
    lagRows: values.lagRows,
    lagSection: values.lagType.replace(/x/gi, '×'),
    foundationType: mapFoundationType(values.foundationType),
    hasGates,
    hasWicket: Boolean(values.hasWicket),
    gateWidth: hasGates ? Math.max(gateWidth, 3) : undefined,
    wicketWidth: values.hasWicket ? 1 : undefined,
    corners: Math.max(0, Math.floor(values.corners)),
    slope: mapSlope(values.slope),
    color: values.color ?? '#2c6fbb',
  };
};
