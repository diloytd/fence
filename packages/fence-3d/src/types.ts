export type FenceType = 'profiled' | 'rabitsa' | '3d' | 'picket';

export type CoatingType = 'galvanized' | 'painted';

export type FoundationType = 'concrete' | 'screw' | 'none';

export type SlopeType = 'none' | 'small' | 'medium' | 'large';

export type CornersCount = number;

/** Вершина контура забора в плоскости XZ (метры). */
export interface FenceVertex {
  x: number;
  z: number;
}

/** Проём на стороне забора для 3D-визуализации. */
export interface FenceOpeningPlacement {
  /** Индекс стороны (сегмента). */
  segmentIndex: number;
  /** Позиция центра проёма вдоль стороны, 0–1. */
  position: number;
  /** Ширина проёма в метрах. */
  width: number;
  /** Тип проёма. */
  type: 'wicket' | 'swing-gate' | 'sliding-gate';
}

/**
 * Пропсы 3D-модели забора, синхронизированные с параметрами калькулятора.
 */
export interface Fence3DProps {
  /** Длина забора в метрах (0.5–50). */
  length: number;
  /** Высота забора в метрах (0.5–5). */
  height: number;
  /** Тип заполнения забора. */
  fenceType: FenceType;
  /** Толщина металла в мм (0.3, 0.4, 0.5). */
  metalThickness: number;
  /** Тип покрытия металла. */
  coating: CoatingType;
  /** Тип столбов, например «60×60». */
  postType: string;
  /** Шаг столбов в метрах. */
  postSpacing: number;
  /** Количество горизонтальных рядов лаг (1–3). */
  lagRows: number;
  /** Сечение лаг, например «40×20». */
  lagSection: string;
  /** Тип фундамента. */
  foundationType: FoundationType;
  /** Наличие ворот. */
  hasGates: boolean;
  /** Наличие калитки. */
  hasWicket: boolean;
  /** Ширина ворот в метрах (по умолчанию 4). */
  gateWidth?: number;
  /** Ширина калитки в метрах (по умолчанию 1). */
  wicketWidth?: number;
  /** Количество углов: 0 — прямая, 2 — П-образный, 3 — треугольник, 4 — прямоугольник, 5+ — многоугольник. */
  corners: CornersCount;
  /** Произвольный контур участка. При наличии заменяет corners/length для геометрии. */
  vertices?: FenceVertex[];
  /** Замкнутый ли контур. */
  closed?: boolean;
  /** Проёмы на сторонах схемы. */
  openings?: FenceOpeningPlacement[];
  /** Индекс подсвеченной стороны (-1 — нет подсветки). */
  highlightedSegmentIndex?: number;
  /** Колбэк при наведении на сторону в 3D. */
  onSegmentHover?: (segmentIndex: number) => void;
  /** Уклон участка. */
  slope: SlopeType;
  /** Цвет окрашенного покрытия (hex). */
  color: string;
  /** CSS-класс контейнера Canvas. */
  className?: string;
  /** Высота Canvas в px. */
  canvasHeight?: number;
}

/** Одна сторона/сегмент забора в мировых координатах. */
export interface FenceSegment {
  start: [number, number, number];
  end: [number, number, number];
  length: number;
  rotationY: number;
  index: number;
}

/** Позиция столба на сегменте. */
export interface PostPlacement {
  position: [number, number, number];
  rotationY: number;
  isCorner: boolean;
  isReinforced: boolean;
  segmentIndex: number;
  slopeT: number;
}

/** Промежуток между двумя столбами для заполнения и лаг. */
export interface FenceBay {
  start: [number, number, number];
  end: [number, number, number];
  length: number;
  rotationY: number;
  startHeight: number;
  endHeight: number;
  segmentIndex: number;
  isOpening?: boolean;
  openingType?: 'gate' | 'wicket' | 'sliding-gate';
}

/** Распарсенные размеры профиля «AxB» в метрах. */
export interface ProfileSize {
  width: number;
  depth: number;
}

/** Палитра материалов сцены. */
export interface FencePalette {
  post: string;
  lag: string;
  fill: string;
  mesh: string;
  concrete: string;
  ground: string;
}

/** Вычисленная геометрия забора для рендера. */
export interface FenceGeometry {
  segments: FenceSegment[];
  posts: PostPlacement[];
  bays: FenceBay[];
  lagYPositions: number[];
  postSize: ProfileSize;
  lagSize: ProfileSize;
  sheetDepth: number;
  totalPerimeter: number;
  center: [number, number, number];
  cameraDistance: number;
}

/** Подпись для тултипа при наведении. */
export interface TooltipInfo {
  title: string;
  description: string;
}
