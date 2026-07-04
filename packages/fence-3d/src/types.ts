export type FenceType = 'profiled' | 'rabitsa' | '3d' | 'picket';

export type CoatingType = 'galvanized' | 'painted';

export type FoundationType = 'concrete' | 'screw' | 'none';

export type SlopeType = 'none' | 'small' | 'medium' | 'large';

export type CornersCount = number;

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
  openingType?: 'gate' | 'wicket';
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
