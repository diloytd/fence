import { deriveAdvancedParams, deriveGeometryCounts, mapSiteConditionToSlope } from './auto-params';
import { getTotalLength } from './polygon-utils';
import type {
  AdvancedParams,
  CalculatorFenceType,
  CalculatorState,
  CostSummary,
  EstimateGroup,
  EstimateResult,
  EstimateRow,
  OpeningType,
  SchemeOpening,
} from '../types/calculator';

const RUB_FORMATTER = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 0,
});

const NUMBER_FORMATTER = new Intl.NumberFormat('ru-RU', {
  maximumFractionDigits: 2,
});

const STANDARD_LAG_LENGTH = 3;
const ROLL_AREA = 15;
const FASTENERS_PER_SQUARE_METER = 5;
const FASTENER_PRICE = 3;
const INSTALLATION_RATE = 0.4;

const SLOPE_MULTIPLIERS: Record<string, number> = {
  none: 1,
  small: 1.1,
  medium: 1.2,
  strong: 1.35,
};

const POSTS: Record<string, { label: string; price: number }> = {
  metal60: { label: 'Столбы металл 60×60', price: 450 },
  metal80: { label: 'Столбы металл 80×80', price: 680 },
  concrete: { label: 'Столбы бетонные', price: 950 },
  screw: { label: 'Винтовые сваи как столбы', price: 1200 },
};

const LAGS: Record<string, { label: string; price: number }> = {
  '40x20': { label: 'Лаги 40×20 мм, 3 м', price: 320 },
  '60x40': { label: 'Лаги 60×40 мм, 3 м', price: 480 },
};

const FOUNDATIONS: Record<string, { label: string; price: number; unit: string }> = {
  concrete: { label: 'Бетонирование столбов', price: 380, unit: 'шт' },
  strip: { label: 'Ленточный фундамент', price: 2100, unit: 'м' },
  pile: { label: 'Свайное основание', price: 1700, unit: 'шт' },
};

export const FENCE_TYPE_LABELS: Record<CalculatorFenceType, string> = {
  profiled: 'Профнастил',
  chainlink: 'Сетка-рабица',
  mesh3d: '3D-сетка',
  picket: 'Металлический штакетник',
};

const FENCE_USES_LAGS: Record<CalculatorFenceType, boolean> = {
  profiled: true,
  chainlink: false,
  mesh3d: false,
  picket: true,
};

/** Данные формы для расчёта и 3D. */
export interface CalculationFormData {
  length: number;
  height: number;
  slope: string;
  soil: string;
  corners: number;
  turns: number;
  fenceType: CalculatorFenceType;
  postType: string;
  postStep: number;
  lagRows: number;
  lagType: string;
  foundationType: string;
  metalThickness: string;
  profiledCoating: string;
  meshHeight: number;
  cellSize: string;
  wireThickness: string;
  chainlinkCoating: string;
  sectionSize: string;
  rodThickness: string;
  mesh3dCoating: string;
  picketWidth: number;
  picketGap: number;
  picketMount: string;
  hasSwingGate: boolean;
  swingGateWidth: number;
  hasSlidingGate: boolean;
  slidingGateWidth: number;
  hasWicket: boolean;
  color: string;
}

/**
 * Создаёт нормализованную строку сметы.
 * @param {string} name - Название позиции.
 * @param {number} quantity - Количество.
 * @param {string} unit - Единица измерения.
 * @param {number} unitPrice - Цена за единицу.
 * @param {string} [note] - Пояснение.
 * @returns {EstimateRow} Строка сметы.
 */
const createRow = (
  name: string,
  quantity: number,
  unit: string,
  unitPrice: number,
  note = '',
): EstimateRow => ({
  name,
  quantity,
  unit,
  unitPrice,
  cost: quantity * unitPrice,
  note,
});

/**
 * Возвращает ширину проёма по типу.
 * @param {OpeningType} type - Тип проёма.
 * @returns {number} Ширина в метрах.
 */
export const getOpeningWidth = (type: OpeningType): number => {
  if (type === 'wicket') {
    return 1;
  }

  return 4;
};

/**
 * Преобразует состояние конфигуратора в данные для расчёта.
 * @param {CalculatorState} state - Состояние конфигуратора.
 * @returns {CalculationFormData} Нормализованные данные формы.
 */
export const stateToFormData = (state: CalculatorState): CalculationFormData => {
  const advanced: AdvancedParams = state.advanced;
  const { corners, turns } = deriveGeometryCounts(state);
  const swingGate = state.openings.find((opening) => opening.type === 'swing-gate');
  const slidingGate = state.openings.find((opening) => opening.type === 'sliding-gate');
  const wicket = state.openings.find((opening) => opening.type === 'wicket');

  return {
    length: getTotalLength(state.vertices, state.closed),
    height: state.height,
    slope: mapSiteConditionToSlope(state.siteCondition),
    soil: 'unknown',
    corners,
    turns,
    fenceType: state.fenceType,
    postType: advanced.postType,
    postStep: advanced.postStep,
    lagRows: advanced.lagRows,
    lagType: advanced.lagType,
    foundationType: advanced.foundationType,
    metalThickness: advanced.metalThickness,
    profiledCoating: advanced.profiledCoating,
    meshHeight: advanced.meshHeight,
    cellSize: advanced.cellSize,
    wireThickness: advanced.wireThickness,
    chainlinkCoating: advanced.chainlinkCoating,
    sectionSize: advanced.sectionSize,
    rodThickness: advanced.rodThickness,
    mesh3dCoating: advanced.mesh3dCoating,
    picketWidth: advanced.picketWidth,
    picketGap: advanced.picketGap,
    picketMount: advanced.picketMount,
    hasSwingGate: Boolean(swingGate),
    swingGateWidth: swingGate?.width ?? 4,
    hasSlidingGate: Boolean(slidingGate),
    slidingGateWidth: slidingGate?.width ?? 4,
    hasWicket: Boolean(wicket),
    color: state.color,
  };
};

/**
 * Считает суммарную ширину проёмов.
 * @param {SchemeOpening[]} openings - Проёмы на схеме.
 * @returns {number} Суммарная ширина в метрах.
 */
const getOpeningsWidth = (openings: SchemeOpening[]): number => (
  openings.reduce((sum, opening) => sum + opening.width, 0)
);

/**
 * Валидирует данные перед расчётом.
 * @param {CalculationFormData} data - Данные формы.
 * @param {SchemeOpening[]} openings - Проёмы на схеме.
 * @returns {string[]} Список ошибок.
 */
export const validateFormData = (
  data: CalculationFormData,
  openings: SchemeOpening[],
): string[] => {
  const errors: string[] = [];
  const openingsWidth = getOpeningsWidth(openings);

  if (data.length <= 0) {
    errors.push('Длина забора должна быть больше 0.');
  }

  if (data.height < 0.5 || data.height > 5) {
    errors.push('Высота забора должна быть от 0.5 до 5 м.');
  }

  if (openingsWidth >= data.length) {
    errors.push('Суммарная ширина ворот и калитки должна быть меньше общей длины забора.');
  }

  return errors;
};

/**
 * Возвращает рабочую высоту для расчёта материалов.
 * @param {CalculationFormData} data - Данные формы.
 * @returns {number} Эффективная высота, м.
 */
const getEffectiveHeight = (data: CalculationFormData): number => {
  if (data.fenceType === 'chainlink') {
    return data.meshHeight;
  }

  if (data.fenceType === 'mesh3d') {
    return getSectionSettings(data.sectionSize).height;
  }

  return data.height;
};

/**
 * Считает количество столбов.
 * @param {number} calculationLength - Расчётная длина.
 * @param {number} postStep - Шаг столбов.
 * @param {number} corners - Количество углов.
 * @param {number} turns - Количество поворотов.
 * @returns {number} Количество столбов.
 */
const getPostCount = (
  calculationLength: number,
  postStep: number,
  corners: number,
  turns: number,
): number => Math.ceil(calculationLength / postStep + 1 + corners + turns);

/**
 * Считает количество лаг.
 * @param {number} calculationLength - Расчётная длина.
 * @param {number} rows - Количество рядов.
 * @returns {number} Количество лаг.
 */
const getLagCount = (calculationLength: number, rows: number): number => (
  Math.ceil((calculationLength * rows) / STANDARD_LAG_LENGTH)
);

/**
 * Возвращает настройки 3D-секции.
 * @param {string} sectionSize - Размер секции.
 * @returns {{ width: number; height: number; price: number }} Параметры секции.
 */
const getSectionSettings = (sectionSize: string) => {
  const sections: Record<string, { width: number; height: number; price: number }> = {
    '2.5x1.5': { width: 2.5, height: 1.5, price: 900 },
    '2.5x2': { width: 2.5, height: 2, price: 1200 },
    '3x2': { width: 3, height: 2, price: 1500 },
  };

  return sections[sectionSize];
};

/**
 * Считает материал для профнастила.
 * @param {CalculationFormData} data - Данные формы.
 * @param {number} calculationLength - Расчётная длина.
 * @returns {{ row: EstimateRow; area: number }} Строка и площадь.
 */
const calculateProfiledMaterial = (data: CalculationFormData, calculationLength: number) => {
  const thicknessPrices: Record<string, number> = { '0.4': 850, '0.5': 1050 };
  const coatingMultipliers: Record<string, number> = { zinc: 1, polyester: 1.15, matte: 1.3 };
  const sheets = Math.ceil(calculationLength / 1.1);
  const area = calculationLength * data.height;
  const unitPrice = 1.1 * data.height * thicknessPrices[data.metalThickness] * coatingMultipliers[data.profiledCoating];

  return {
    row: createRow('Профлист с полезной шириной 1.1 м', sheets, 'лист.', unitPrice),
    area,
  };
};

/**
 * Считает материал для рабицы.
 * @param {CalculationFormData} data - Данные формы.
 * @param {number} calculationLength - Расчётная длина.
 * @returns {{ row: EstimateRow; area: number }} Строка и площадь.
 */
const calculateChainlinkMaterial = (data: CalculationFormData, calculationLength: number) => {
  const wirePrices: Record<string, number> = { '1.8': 280, '2': 350, '2.5': 480 };
  const coatingMultiplier = data.chainlinkCoating === 'pvc' ? 1.4 : 1;
  const area = calculationLength * data.meshHeight;
  const rolls = Math.ceil(area / ROLL_AREA);
  const unitPrice = ROLL_AREA * wirePrices[data.wireThickness] * coatingMultiplier;

  return {
    row: createRow(`Рулоны рабицы ${data.cellSize}`, rolls, 'рул.', unitPrice),
    area,
  };
};

/**
 * Считает материал для 3D-сетки.
 * @param {CalculationFormData} data - Данные формы.
 * @param {number} calculationLength - Расчётная длина.
 * @returns {{ row: EstimateRow; area: number }} Строка и площадь.
 */
const calculateMesh3dMaterial = (data: CalculationFormData, calculationLength: number) => {
  const rodMultipliers: Record<string, number> = { '3': 1, '4': 1.3, '5': 1.6 };
  const coatingMultiplier = data.mesh3dCoating === 'polymer' ? 1.35 : 1;
  const section = getSectionSettings(data.sectionSize);
  const sectionCount = Math.ceil(calculationLength / section.width);
  const unitPrice = section.price * rodMultipliers[data.rodThickness] * coatingMultiplier;

  return {
    row: createRow(`3D-секции ${section.width}×${section.height} м`, sectionCount, 'секц.', unitPrice),
    area: calculationLength * section.height,
  };
};

/**
 * Считает материал для штакетника.
 * @param {CalculationFormData} data - Данные формы.
 * @param {number} calculationLength - Расчётная длина.
 * @returns {{ row: EstimateRow; area: number }} Строка и площадь.
 */
const calculatePicketMaterial = (data: CalculationFormData, calculationLength: number) => {
  const plankWidthMeters = data.picketWidth / 1000;
  const gapMeters = data.picketGap / 100;
  const mountMultiplier = data.picketMount === 'double' ? 2 : 1;
  const pickets = Math.ceil((calculationLength / (plankWidthMeters + gapMeters)) * mountMultiplier);

  return {
    row: createRow('Металлический штакетник', pickets, 'шт.', 80, 'Длина каждой планки равна высоте забора.'),
    area: calculationLength * data.height,
  };
};

/**
 * Считает основной материал по типу забора.
 * @param {CalculationFormData} data - Данные формы.
 * @param {number} calculationLength - Расчётная длина.
 * @returns {{ row: EstimateRow; area: number }} Строка и площадь.
 */
const calculateMainMaterial = (data: CalculationFormData, calculationLength: number) => {
  if (data.fenceType === 'profiled') {
    return calculateProfiledMaterial(data, calculationLength);
  }

  if (data.fenceType === 'chainlink') {
    return calculateChainlinkMaterial(data, calculationLength);
  }

  if (data.fenceType === 'mesh3d') {
    return calculateMesh3dMaterial(data, calculationLength);
  }

  return calculatePicketMaterial(data, calculationLength);
};

/**
 * Считает строку фундамента.
 * @param {CalculationFormData} data - Данные формы.
 * @param {number} calculationLength - Расчётная длина.
 * @param {number} postCount - Количество столбов.
 * @returns {EstimateRow} Строка фундамента.
 */
const calculateFoundationRow = (
  data: CalculationFormData,
  calculationLength: number,
  postCount: number,
): EstimateRow => {
  const foundation = FOUNDATIONS[data.foundationType];
  const multiplier = SLOPE_MULTIPLIERS[data.slope] ?? 1;
  const quantity = data.foundationType === 'strip' ? calculationLength : postCount;
  const unitPrice = foundation.price * multiplier;
  const note = multiplier > 1 ? `Коэффициент условий участка: ×${formatNumber(multiplier)}.` : '';

  return createRow(foundation.label, quantity, foundation.unit, unitPrice, note);
};

/**
 * Считает дополнительные элементы.
 * @param {SchemeOpening[]} openings - Проёмы на схеме.
 * @returns {EstimateRow[]} Строки дополнительных элементов.
 */
const calculateAdditionalRows = (openings: SchemeOpening[]): EstimateRow[] => {
  const rows: EstimateRow[] = [];

  openings.forEach((opening) => {
    if (opening.type === 'swing-gate') {
      rows.push(createRow('Ворота распашные', 1, 'проём', 15000, `Ширина ${formatNumber(opening.width)} м вычтена из длины забора.`));
      return;
    }

    if (opening.type === 'sliding-gate') {
      rows.push(createRow('Ворота откатные', 1, 'проём', 35000, `Ширина ${formatNumber(opening.width)} м вычтена из длины забора.`));
      return;
    }

    rows.push(createRow('Калитка', 1, 'шт.', 8000, 'Ширина 1 м вычтена из длины забора.'));
  });

  return rows;
};

/**
 * Строит полную смету.
 * @param {CalculationFormData} data - Данные формы.
 * @param {SchemeOpening[]} openings - Проёмы на схеме.
 * @returns {EstimateResult} Результат расчёта.
 */
export const buildEstimate = (
  data: CalculationFormData,
  openings: SchemeOpening[],
): EstimateResult => {
  const openingsWidth = getOpeningsWidth(openings);
  const calculationLength = data.length - openingsWidth;
  const postCount = getPostCount(calculationLength, data.postStep, data.corners, data.turns);
  const post = POSTS[data.postType];
  const materialResult = calculateMainMaterial(data, calculationLength);
  const materials: EstimateRow[] = [
    createRow(post.label, postCount, 'шт.', post.price),
    materialResult.row,
  ];

  if (FENCE_USES_LAGS[data.fenceType]) {
    const lag = LAGS[data.lagType];
    const lagCount = getLagCount(calculationLength, data.lagRows);
    const lagUnitPrice = data.fenceType === 'profiled' && data.lagRows === 3 ? lag.price * 1.25 : lag.price;
    const lagNote = data.fenceType === 'profiled' && data.lagRows === 3
      ? 'Для профнастила с 3 лагами применён коэффициент усиления каркаса ×1.25.'
      : '';
    materials.push(createRow(lag.label, lagCount, 'шт.', lagUnitPrice, lagNote));
  }

  const fastenerCount = Math.ceil(materialResult.area * FASTENERS_PER_SQUARE_METER);
  materials.push(createRow('Саморезы и крепёж', fastenerCount, 'шт.', FASTENER_PRICE));

  const materialSubtotal = materials.reduce((sum, row) => sum + row.cost, 0);
  const workRows = [
    calculateFoundationRow(data, calculationLength, postCount),
    createRow('Монтаж', 1, 'работа', materialSubtotal * INSTALLATION_RATE, '40% от стоимости материалов.'),
  ];

  const additionalRows = calculateAdditionalRows(openings);
  const groups: EstimateGroup[] = [
    { title: 'Материалы', rows: materials },
    { title: 'Фундамент и работы', rows: workRows },
  ];

  if (additionalRows.length > 0) {
    groups.push({ title: 'Дополнительные элементы', rows: additionalRows });
  }

  const total = groups.reduce(
    (groupSum, group) => groupSum + group.rows.reduce((rowSum, row) => rowSum + row.cost, 0),
    0,
  );

  return {
    groups,
    total,
    calculationLength,
    openingsWidth,
    effectiveHeight: getEffectiveHeight(data),
    totalLength: data.length,
    gateCount: openings.filter((opening) => opening.type !== 'wicket').length,
    wicketCount: openings.filter((opening) => opening.type === 'wicket').length,
  };
};

/**
 * Выполняет расчёт из состояния конфигуратора.
 * @param {CalculatorState} state - Состояние конфигуратора.
 * @returns {{ errors: string[]; estimate: EstimateResult | null }} Результат или ошибки.
 */
export const calculateFromState = (state: CalculatorState): {
  errors: string[];
  estimate: EstimateResult | null;
} => {
  const data = stateToFormData(state);
  const errors = validateFormData(data, state.openings);

  if (errors.length > 0) {
    return { errors, estimate: null };
  }

  return { errors: [], estimate: buildEstimate(data, state.openings) };
};

/**
 * Формирует краткую сводку для панели стоимости.
 * @param {CalculatorState} state - Состояние конфигуратора.
 * @param {EstimateResult | null} estimate - Результат расчёта.
 * @returns {CostSummary} Краткая сводка.
 */
export const buildCostSummary = (
  state: CalculatorState,
  estimate: EstimateResult | null,
): CostSummary => ({
  totalLength: estimate?.totalLength ?? getTotalLength(state.vertices, state.closed),
  height: state.height,
  fenceTypeLabel: FENCE_TYPE_LABELS[state.fenceType],
  gateCount: estimate?.gateCount ?? state.openings.filter((opening) => opening.type !== 'wicket').length,
  wicketCount: estimate?.wicketCount ?? state.openings.filter((opening) => opening.type === 'wicket').length,
  total: estimate?.total ?? 0,
});

/**
 * Форматирует сумму в рублях.
 * @param {number} value - Сумма.
 * @returns {string} Отформатированная строка.
 */
export const formatMoney = (value: number): string => RUB_FORMATTER.format(Math.round(value));

/**
 * Форматирует число.
 * @param {number} value - Число.
 * @returns {string} Отформатированная строка.
 */
export const formatNumber = (value: number): string => NUMBER_FORMATTER.format(value);

/**
 * Создаёт начальное состояние конфигуратора.
 * @returns {CalculatorState} Стартовое состояние.
 */
export const createDefaultState = (): CalculatorState => {
  const fenceType: CalculatorFenceType = 'profiled';

  return {
    vertices: [
      { x: -5, z: 5 },
      { x: 5, z: 5 },
      { x: 5, z: -5 },
      { x: -5, z: -5 },
    ],
    closed: true,
    height: 2,
    fenceType,
    color: '#2c6fbb',
    siteCondition: 'flat',
    openings: [],
    advanced: deriveAdvancedParams(fenceType, 2),
  };
};
