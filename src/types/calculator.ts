/** Вершина контура участка в метрах (плоскость XZ). */
export interface SchemeVertex {
  x: number;
  z: number;
}

/** Тип забора в калькуляторе. */
export type CalculatorFenceType = 'profiled' | 'chainlink' | 'mesh3d' | 'picket';

/** Особенности участка — упрощённый вопрос для пользователя. */
export type SiteCondition = 'flat' | 'sloped' | 'unknown';

/** Тип проёма на стороне схемы. */
export type OpeningType = 'wicket' | 'swing-gate' | 'sliding-gate';

/** Проём на стороне схемы. */
export interface SchemeOpening {
  id: string;
  segmentIndex: number;
  type: OpeningType;
  /** Позиция центра проёма вдоль стороны, 0–1. */
  position: number;
  width: number;
}

/** Скрытые инженерные параметры (дополнительные настройки). */
export interface AdvancedParams {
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
}

/** Состояние визуального конфигуратора. */
export interface CalculatorState {
  vertices: SchemeVertex[];
  closed: boolean;
  height: number;
  fenceType: CalculatorFenceType;
  color: string;
  siteCondition: SiteCondition;
  openings: SchemeOpening[];
  advanced: AdvancedParams;
}

/** Строка сметы. */
export interface EstimateRow {
  name: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  cost: number;
  note: string;
}

/** Группа сметы. */
export interface EstimateGroup {
  title: string;
  rows: EstimateRow[];
}

/** Результат расчёта. */
export interface EstimateResult {
  groups: EstimateGroup[];
  total: number;
  calculationLength: number;
  openingsWidth: number;
  effectiveHeight: number;
  totalLength: number;
  gateCount: number;
  wicketCount: number;
}

/** Краткая сводка для панели стоимости. */
export interface CostSummary {
  totalLength: number;
  height: number;
  fenceTypeLabel: string;
  gateCount: number;
  wicketCount: number;
  total: number;
}
