import type {
  CornersCount,
  FenceBay,
  FenceGeometry,
  FenceOpeningPlacement,
  FenceSegment,
  FenceVertex,
  PostPlacement,
  ProfileSize,
  SlopeType,
} from '../types';

const DEFAULT_GATE_WIDTH = 4;
const DEFAULT_WICKET_WIDTH = 1;

/**
 * Возвращает расстояние от начала сегмента до точки вдоль линии сегмента.
 * @param {[number, number, number]} point - Точка в мировых координатах.
 * @param {FenceSegment} segment - Сегмент контура.
 * @returns {number} Расстояние в метрах от start сегмента.
 */
const getDistanceOnSegment = (
  point: [number, number, number],
  segment: FenceSegment,
): number => {
  const dx = segment.end[0] - segment.start[0];
  const dz = segment.end[2] - segment.start[2];
  const len2 = dx * dx + dz * dz;

  if (len2 === 0) {
    return 0;
  }

  const t = ((point[0] - segment.start[0]) * dx + (point[2] - segment.start[2]) * dz) / len2;

  return Math.max(0, Math.min(1, t)) * segment.length;
};

/**
 * Интерполирует slopeT вдоль сегмента по расстоянию от start.
 * @param {PostPlacement[]} segmentPosts - Столбы сегмента.
 * @param {FenceSegment} segment - Сегмент контура.
 * @param {number} distance - Расстояние от start, м.
 * @returns {number} Нормализованная позиция для расчёта уклона.
 */
const getSlopeTAtDistance = (
  segmentPosts: PostPlacement[],
  segment: FenceSegment,
  distance: number,
): number => {
  for (let i = 0; i < segmentPosts.length - 1; i += 1) {
    const startDistance = getDistanceOnSegment(segmentPosts[i].position, segment);
    const endDistance = getDistanceOnSegment(segmentPosts[i + 1].position, segment);

    if (distance >= startDistance - 0.001 && distance <= endDistance + 0.001) {
      const span = endDistance - startDistance;

      if (span <= 0) {
        return segmentPosts[i].slopeT;
      }

      const localT = (distance - startDistance) / span;

      return segmentPosts[i].slopeT + localT * (segmentPosts[i + 1].slopeT - segmentPosts[i].slopeT);
    }
  }

  return segmentPosts[0]?.slopeT ?? 0;
};

/**
 * Создаёт пролёт забора между двумя точками на сегменте.
 * @param {FenceSegment} segment - Сегмент контура.
 * @param {number} distanceStart - Начало пролёта, м от start сегмента.
 * @param {number} distanceEnd - Конец пролёта, м от start сегмента.
 * @param {number} segmentIndex - Индекс сегмента.
 * @param {number} baseHeight - Базовая высота, м.
 * @param {SlopeType} slope - Уклон.
 * @param {PostPlacement[]} segmentPosts - Столбы сегмента для расчёта slopeT.
 * @param {object} [opening] - Параметры проёма (ворота/калитка).
 * @returns {FenceBay | null} Пролёт или null если слишком короткий.
 */
const createBayFromDistances = (
  segment: FenceSegment,
  distanceStart: number,
  distanceEnd: number,
  segmentIndex: number,
  baseHeight: number,
  slope: SlopeType,
  segmentPosts: PostPlacement[],
  opening?: { isOpening: true; openingType: 'gate' | 'wicket' | 'sliding-gate' },
): FenceBay | null => {
  const bayLength = distanceEnd - distanceStart;

  if (bayLength < 0.05) {
    return null;
  }

  const start = lerpPoint(segment.start, segment.end, distanceStart / segment.length);
  const end = lerpPoint(segment.start, segment.end, distanceEnd / segment.length);
  const dx = end[0] - start[0];
  const dz = end[2] - start[2];
  const startHeight = getHeightAt(baseHeight, getSlopeTAtDistance(segmentPosts, segment, distanceStart), slope);
  const endHeight = getHeightAt(baseHeight, getSlopeTAtDistance(segmentPosts, segment, distanceEnd), slope);

  return {
    start,
    end,
    length: bayLength,
    rotationY: Math.atan2(-dz, dx),
    startHeight,
    endHeight,
    segmentIndex,
    ...opening,
  };
};

/**
 * Вырезает зону проёма из интервала пролётов между столбами.
 * @param {number} intervalStart - Начало интервала, м.
 * @param {number} intervalEnd - Конец интервала, м.
 * @param {number} openingStart - Начало проёма, м.
 * @param {number} openingEnd - Конец проёма, м.
 * @returns {Array<[number, number]>} Части интервала без проёма.
 */
const subtractOpeningFromInterval = (
  intervalStart: number,
  intervalEnd: number,
  openingStart: number,
  openingEnd: number,
): Array<[number, number]> => {
  const parts: Array<[number, number]> = [];

  if (intervalEnd <= openingStart || intervalStart >= openingEnd) {
    return [[intervalStart, intervalEnd]];
  }

  if (intervalStart < openingStart) {
    parts.push([intervalStart, Math.min(intervalEnd, openingStart)]);
  }

  if (intervalEnd > openingEnd) {
    parts.push([Math.max(intervalStart, openingEnd), intervalEnd]);
  }

  return parts;
};

/**
 * Парсит строку сечения «60×60» в метры.
 * @param {string} section - Строка сечения профиля.
 * @returns {ProfileSize} Ширина и глубина в метрах.
 */
export const parseProfileSection = (section: string): ProfileSize => {
  const normalized = section.replace(/[x×]/gi, 'x');
  const parts = normalized.match(/(\d+(?:\.\d+)?)/g);

  if (!parts || parts.length < 2) {
    return { width: 0.06, depth: 0.06 };
  }

  return {
    width: Number(parts[0]) / 1000,
    depth: Number(parts[1]) / 1000,
  };
};

/**
 * Возвращает коэффициент перепада высоты для типа уклона.
 * @param {SlopeType} slope - Тип уклона участка.
 * @returns {number} Доля изменения высоты от базовой.
 */
export const getSlopeFactor = (slope: SlopeType): number => {
  switch (slope) {
    case 'small':
      return 0.05;
    case 'medium':
      return 0.1;
    case 'large':
      return 0.2;
    default:
      return 0;
  }
};

/**
 * Вычисляет высоту столба в точке с учётом ступенчатого уклона.
 * @param {number} baseHeight - Базовая высота забора, м.
 * @param {number} t - Нормализованная позиция 0–1 вдоль периметра.
 * @param {SlopeType} slope - Тип уклона.
 * @returns {number} Высота в метрах.
 */
export const getHeightAt = (baseHeight: number, t: number, slope: SlopeType): number => {
  const factor = getSlopeFactor(slope);

  if (factor === 0) {
    return baseHeight;
  }

  const steps = 4;
  const stepIndex = Math.floor(t * steps);
  const stepT = stepIndex / steps;

  return baseHeight * (1 + factor * stepT);
};

/**
 * Строит замкнутый правильный многоугольник с заданным числом сторон.
 * @param {number} perimeter - Периметр контура, м.
 * @param {number} sides - Число сторон и углов.
 * @returns {FenceSegment[]} Сегменты, индекс 0 — передняя сторона (+Z).
 */
const buildClosedPolygonSegments = (perimeter: number, sides: number): FenceSegment[] => {
  const sideLength = perimeter / sides;
  const radius = sideLength / (2 * Math.sin(Math.PI / sides));

  const vertices: Array<[number, number, number]> = Array.from({ length: sides }, (_, index) => {
    const angle = Math.PI / 2 - (2 * Math.PI * index) / sides;

    return [radius * Math.cos(angle), 0, radius * Math.sin(angle)];
  });

  const frontEdgeIndex = vertices.reduce((bestIndex, start, index) => {
    const end = vertices[(index + 1) % sides];
    const midZ = (start[2] + end[2]) / 2;
    const bestStart = vertices[bestIndex];
    const bestEnd = vertices[(bestIndex + 1) % sides];
    const bestMidZ = (bestStart[2] + bestEnd[2]) / 2;

    return midZ > bestMidZ ? index : bestIndex;
  }, 0);

  const segments: FenceSegment[] = [];

  for (let offset = 0; offset < sides; offset += 1) {
    const vertexIndex = (frontEdgeIndex + offset) % sides;
    const start = vertices[vertexIndex];
    const end = vertices[(vertexIndex + 1) % sides];
    const dx = end[0] - start[0];
    const dz = end[2] - start[2];

    segments.push({
      start,
      end,
      length: sideLength,
      rotationY: Math.atan2(-dz, dx),
      index: offset,
    });
  }

  return segments;
};

/**
 * Строит сегменты контура из массива вершин схемы участка.
 * @param {FenceVertex[]} vertices - Вершины контура в метрах.
 * @param {boolean} [closed=true] - Замкнут ли контур.
 * @returns {FenceSegment[]} Сегменты сторон забора.
 */
export const buildSegmentsFromVertices = (
  vertices: FenceVertex[],
  closed = true,
): FenceSegment[] => {
  if (vertices.length < 2) {
    return [];
  }

  const points: Array<[number, number, number]> = vertices.map((vertex) => [vertex.x, 0, vertex.z]);
  const segmentCount = closed ? points.length : points.length - 1;
  const segments: FenceSegment[] = [];

  for (let index = 0; index < segmentCount; index += 1) {
    const start = points[index];
    const end = points[(index + 1) % points.length];
    const dx = end[0] - start[0];
    const dz = end[2] - start[2];
    const length = Math.sqrt(dx * dx + dz * dz);

    if (length < 0.01) {
      continue;
    }

    segments.push({
      start,
      end,
      length,
      rotationY: Math.atan2(-dz, dx),
      index: segments.length,
    });
  }

  return segments;
};

/**
 * Строит сегменты контура забора по количеству углов и общей длине.
 * @param {number} length - Общая длина/периметр, м.
 * @param {number} corners - Количество углов.
 * @returns {FenceSegment[]} Массив сегментов контура.
 */
export const buildSegments = (length: number, corners: number): FenceSegment[] => {
  const safeLength = Math.max(length, 0.5);
  const cornerCount = Math.max(0, Math.floor(corners));

  if (cornerCount === 0) {
    const half = safeLength / 2;

    return [{
      start: [-half, 0, 0],
      end: [half, 0, 0],
      length: safeLength,
      rotationY: 0,
      index: 0,
    }];
  }

  if (cornerCount === 1) {
    const leg = safeLength / 2;

    return [
      { start: [0, 0, 0], end: [leg, 0, 0], length: leg, rotationY: 0, index: 0 },
      { start: [leg, 0, 0], end: [leg, 0, -leg], length: leg, rotationY: -Math.PI / 2, index: 1 },
    ];
  }

  if (cornerCount === 2) {
    const side = safeLength / 3;
    const halfSide = side / 2;

    return [
      {
        start: [-halfSide, 0, 0],
        end: [halfSide, 0, 0],
        length: side,
        rotationY: 0,
        index: 0,
      },
      {
        start: [halfSide, 0, 0],
        end: [halfSide, 0, -side],
        length: side,
        rotationY: -Math.PI / 2,
        index: 1,
      },
      {
        start: [halfSide, 0, -side],
        end: [-halfSide, 0, -side],
        length: side,
        rotationY: Math.PI,
        index: 2,
      },
    ];
  }

  if (cornerCount === 3) {
    return buildClosedPolygonSegments(safeLength, 3);
  }

  if (cornerCount === 4) {
    const side = safeLength / 4;
    const half = side / 2;

    return [
      { start: [-half, 0, half], end: [half, 0, half], length: side, rotationY: 0, index: 0 },
      { start: [half, 0, half], end: [half, 0, -half], length: side, rotationY: -Math.PI / 2, index: 1 },
      { start: [half, 0, -half], end: [-half, 0, -half], length: side, rotationY: Math.PI, index: 2 },
      { start: [-half, 0, -half], end: [-half, 0, half], length: side, rotationY: Math.PI / 2, index: 3 },
    ];
  }

  return buildClosedPolygonSegments(safeLength, cornerCount);
};

/**
 * Возвращает длину одной стороны контура для подписи размеров.
 * @param {number} length - Общая длина/периметр, м.
 * @param {number} corners - Количество углов.
 * @returns {number} Длина стороны, м.
 */
export const getSideLengthForCorners = (length: number, corners: number): number => {
  const cornerCount = Math.max(0, Math.floor(corners));

  if (cornerCount === 0) {
    return length;
  }

  if (cornerCount === 1) {
    return length / 2;
  }

  if (cornerCount === 2) {
    return length / 3;
  }

  return length / cornerCount;
};

/**
 * Линейно интерполирует точку между start и end.
 * @param {[number, number, number]} start - Начальная точка.
 * @param {[number, number, number]} end - Конечная точка.
 * @param {number} t - Параметр 0–1.
 * @returns {[number, number, number]} Интерполированная позиция.
 */
const lerpPoint = (
  start: [number, number, number],
  end: [number, number, number],
  t: number,
): [number, number, number] => [
  start[0] + (end[0] - start[0]) * t,
  start[1] + (end[1] - start[1]) * t,
  start[2] + (end[2] - start[2]) * t,
];

/**
 * Расставляет столбы вдоль одного сегмента (включая оба угла).
 * @param {FenceSegment} segment - Сегмент контура.
 * @param {number} segmentIndex - Индекс сегмента.
 * @param {number} spacing - Шаг столбов, м.
 * @param {number} accumulated - Пройденная длина до сегмента.
 * @param {number} totalLength - Общая длина контура.
 * @returns {PostPlacement[]} Столбы на сегменте.
 */
const buildSegmentPosts = (
  segment: FenceSegment,
  segmentIndex: number,
  spacing: number,
  accumulated: number,
  totalLength: number,
): PostPlacement[] => {
  const postCount = Math.max(Math.ceil(segment.length / spacing), 1);
  const segmentPosts: PostPlacement[] = [];

  for (let i = 0; i <= postCount; i += 1) {
    const localT = postCount === 0 ? 0 : i / postCount;
    const position = lerpPoint(segment.start, segment.end, localT);
    const distanceAlong = accumulated + segment.length * localT;
    const slopeT = totalLength > 0 ? distanceAlong / totalLength : 0;

    segmentPosts.push({
      position,
      rotationY: segment.rotationY,
      isCorner: i === 0 || i === postCount,
      isReinforced: i === 0 || i === postCount,
      segmentIndex,
      slopeT,
    });
  }

  return segmentPosts;
};

/**
 * Расставляет столбы вдоль сегментов с заданным шагом.
 * Угловые столбы не дублируются в общем списке для рендера.
 * @param {FenceSegment[]} segments - Сегменты контура.
 * @param {number} postSpacing - Шаг столбов, м.
 * @param {number} baseHeight - Базовая высота, м.
 * @param {SlopeType} slope - Уклон.
 * @returns {{ posts: PostPlacement[]; postsBySegment: PostPlacement[][] }} Столбы для рендера и по сегментам.
 */
export const buildPosts = (
  segments: FenceSegment[],
  postSpacing: number,
  _baseHeight: number,
  _slope: SlopeType,
): { posts: PostPlacement[]; postsBySegment: PostPlacement[][] } => {
  const spacing = Math.max(postSpacing, 0.5);
  const totalLength = segments.reduce((sum, segment) => sum + segment.length, 0);
  const postsBySegment: PostPlacement[][] = [];
  const posts: PostPlacement[] = [];
  let accumulated = 0;

  segments.forEach((segment, segmentIndex) => {
    const segmentPosts = buildSegmentPosts(segment, segmentIndex, spacing, accumulated, totalLength);
    postsBySegment.push(segmentPosts);

    segmentPosts.forEach((post, index) => {
      const isSharedCorner = segmentIndex > 0 && index === 0;

      if (isSharedCorner) {
        return;
      }

      posts.push(post);
    });

    accumulated += segment.length;
  });

  return { posts, postsBySegment };
};

/**
 * Преобразует размещения проёмов в интервалы вдоль сегмента.
 * @param {FenceSegment} segment - Сегмент контура.
 * @param {FenceOpeningPlacement[]} openings - Проёмы на сторонах.
 * @returns {Array<{ start: number; end: number; openingType: 'gate' | 'wicket' | 'sliding-gate' }>} Интервалы проёмов.
 */
const getSegmentOpeningIntervals = (
  segment: FenceSegment,
  openings: FenceOpeningPlacement[],
): Array<{ start: number; end: number; openingType: 'gate' | 'wicket' | 'sliding-gate' }> => (
  openings
    .filter((opening) => opening.segmentIndex === segment.index)
    .map((opening) => {
      const halfWidth = opening.width / 2;
      const center = opening.position * segment.length;

      return {
        start: Math.max(0, center - halfWidth),
        end: Math.min(segment.length, center + halfWidth),
        openingType: opening.type === 'wicket' ? 'wicket' : opening.type === 'sliding-gate' ? 'sliding-gate' : 'gate',
      };
    })
    .filter((interval) => interval.end - interval.start > 0.05)
);

/**
 * Вычитает несколько проёмов из интервала между столбами.
 * @param {number} intervalStart - Начало интервала, м.
 * @param {number} intervalEnd - Конец интервала, м.
 * @param {Array<{ start: number; end: number }>} openingIntervals - Проёмы на сегменте.
 * @returns {Array<[number, number]>} Оставшиеся части интервала.
 */
const subtractMultipleOpenings = (
  intervalStart: number,
  intervalEnd: number,
  openingIntervals: Array<{ start: number; end: number }>,
): Array<[number, number]> => {
  let parts: Array<[number, number]> = [[intervalStart, intervalEnd]];

  openingIntervals.forEach((opening) => {
    parts = parts.flatMap((part) => subtractOpeningFromInterval(part[0], part[1], opening.start, opening.end));
  });

  return parts.filter(([start, end]) => end - start > 0.05);
};

/**
 * Формирует пролёты на одном сегменте с учётом проёмов.
 * @param {FenceSegment} segment - Сегмент контура.
 * @param {PostPlacement[]} segmentPosts - Столбы сегмента.
 * @param {number} baseHeight - Базовая высота, м.
 * @param {SlopeType} slope - Уклон.
 * @param {FenceOpeningPlacement[]} [customOpenings] - Проёмы на сторонах схемы.
 * @param {boolean} [hasGates] - Есть ворота (legacy, сегмент 0).
 * @param {boolean} [hasWicket] - Есть калитка (legacy).
 * @param {number} [gateWidth] - Ширина ворот, м.
 * @param {number} [wicketWidth] - Ширина калитки, м.
 * @returns {FenceBay[]} Пролёты сегмента.
 */
const buildSegmentBays = (
  segment: FenceSegment,
  segmentPosts: PostPlacement[],
  baseHeight: number,
  slope: SlopeType,
  customOpenings: FenceOpeningPlacement[] = [],
  hasGates = false,
  hasWicket = false,
  gateWidth = DEFAULT_GATE_WIDTH,
  wicketWidth = DEFAULT_WICKET_WIDTH,
): FenceBay[] => {
  const bays: FenceBay[] = [];
  const segmentOpenings = getSegmentOpeningIntervals(segment, customOpenings);
  const isFrontSegment = segment.index === 0 && segmentOpenings.length === 0;
  const totalOpening = (hasGates ? gateWidth : 0) + (hasWicket ? wicketWidth : 0);
  const canPlaceLegacyOpening = isFrontSegment && totalOpening > 0 && segment.length >= totalOpening + 0.4;
  const legacyOpeningStart = canPlaceLegacyOpening ? (segment.length - totalOpening) / 2 : null;
  const legacyOpeningEnd = legacyOpeningStart !== null ? legacyOpeningStart + totalOpening : null;

  const legacyIntervals = legacyOpeningStart !== null && legacyOpeningEnd !== null
    ? [{ start: legacyOpeningStart, end: legacyOpeningEnd }]
    : [];

  const openingIntervals = segmentOpenings.length > 0 ? segmentOpenings : legacyIntervals;

  for (let i = 0; i < segmentPosts.length - 1; i += 1) {
    const intervalStart = getDistanceOnSegment(segmentPosts[i].position, segment);
    const intervalEnd = getDistanceOnSegment(segmentPosts[i + 1].position, segment);
    const fillIntervals = openingIntervals.length > 0
      ? subtractMultipleOpenings(intervalStart, intervalEnd, openingIntervals)
      : [[intervalStart, intervalEnd] as [number, number]];

    fillIntervals.forEach(([fillStart, fillEnd]) => {
      const bay = createBayFromDistances(
        segment,
        fillStart,
        fillEnd,
        segment.index,
        baseHeight,
        slope,
        segmentPosts,
      );

      if (bay) {
        bays.push(bay);
      }
    });
  }

  if (segmentOpenings.length > 0) {
    segmentOpenings.forEach((opening) => {
      const openingBay = createBayFromDistances(
        segment,
        opening.start,
        opening.end,
        segment.index,
        baseHeight,
        slope,
        segmentPosts,
        {
          isOpening: true,
          openingType: opening.openingType,
        },
      );

      if (openingBay) {
        bays.push(openingBay);
      }
    });

    return bays;
  }

  if (canPlaceLegacyOpening && legacyOpeningStart !== null) {
    if (hasGates) {
      const gateBay = createBayFromDistances(
        segment,
        legacyOpeningStart,
        legacyOpeningStart + gateWidth,
        segment.index,
        baseHeight,
        slope,
        segmentPosts,
        { isOpening: true, openingType: 'gate' },
      );

      if (gateBay) {
        bays.push(gateBay);
      }
    }

    if (hasWicket) {
      const wicketStart = legacyOpeningStart + (hasGates ? gateWidth : 0);
      const wicketBay = createBayFromDistances(
        segment,
        wicketStart,
        wicketStart + wicketWidth,
        segment.index,
        baseHeight,
        slope,
        segmentPosts,
        { isOpening: true, openingType: 'wicket' },
      );

      if (wicketBay) {
        bays.push(wicketBay);
      }
    }
  }

  return bays;
};

/**
 * Формирует пролёты между столбами с учётом проёмов.
 * @param {FenceSegment[]} segments - Сегменты контура.
 * @param {PostPlacement[][]} postsBySegment - Столбы по сегментам.
 * @param {number} baseHeight - Базовая высота, м.
 * @param {SlopeType} slope - Уклон.
 * @param {boolean} hasGates - Есть ворота.
 * @param {boolean} hasWicket - Есть калитка.
 * @param {number} gateWidth - Ширина ворот, м.
 * @param {number} wicketWidth - Ширина калитки, м.
 * @returns {FenceBay[]} Пролёты для лаг и заполнения.
 */
export const buildBays = (
  segments: FenceSegment[],
  postsBySegment: PostPlacement[][],
  baseHeight: number,
  slope: SlopeType,
  hasGates: boolean,
  hasWicket: boolean,
  gateWidth: number = DEFAULT_GATE_WIDTH,
  wicketWidth: number = DEFAULT_WICKET_WIDTH,
  customOpenings: FenceOpeningPlacement[] = [],
): FenceBay[] => (
  segments.flatMap((segment, segmentIndex) => (
    buildSegmentBays(
      segment,
      postsBySegment[segmentIndex] ?? [],
      baseHeight,
      slope,
      customOpenings,
      hasGates,
      hasWicket,
      gateWidth,
      wicketWidth,
    )
  ))
);

/**
 * Вычисляет Y-позиции лаг: нижняя 0.3 м, верхняя height−0.3 м.
 * @param {number} height - Высота забора, м.
 * @param {number} lagRows - Количество рядов лаг.
 * @returns {number[]} Массив высот лаг.
 */
export const getLagYPositions = (height: number, lagRows: number): number[] => {
  const rows = Math.max(1, Math.min(3, lagRows));
  const bottom = 0.3;
  const top = Math.max(height - 0.3, bottom + 0.1);

  if (rows === 1) {
    return [(bottom + top) / 2];
  }

  if (rows === 2) {
    return [bottom, top];
  }

  return [bottom, (bottom + top) / 2, top];
};

/**
 * Собирает полную геометрию забора из входных параметров.
 * @param {object} params - Параметры забора.
 * @returns {FenceGeometry} Готовая геометрия для рендера.
 */
export const computeFenceGeometry = (params: {
  length: number;
  height: number;
  corners: CornersCount;
  vertices?: FenceVertex[];
  closed?: boolean;
  openings?: FenceOpeningPlacement[];
  postSpacing: number;
  postType: string;
  lagSection: string;
  lagRows: number;
  metalThickness: number;
  slope: SlopeType;
  hasGates: boolean;
  hasWicket: boolean;
  gateWidth?: number;
  wicketWidth?: number;
}): FenceGeometry => {
  const segments = params.vertices && params.vertices.length >= 2
    ? buildSegmentsFromVertices(params.vertices, params.closed ?? true)
    : buildSegments(params.length, params.corners);
  const { posts, postsBySegment } = buildPosts(segments, params.postSpacing, params.height, params.slope);
  const bays = buildBays(
    segments,
    postsBySegment,
    params.height,
    params.slope,
    params.hasGates,
    params.hasWicket,
    params.gateWidth ?? DEFAULT_GATE_WIDTH,
    params.wicketWidth ?? DEFAULT_WICKET_WIDTH,
    params.openings ?? [],
  );
  const lagYPositions = getLagYPositions(params.height, params.lagRows);
  const postSize = parseProfileSection(params.postType);
  const lagSize = parseProfileSection(params.lagSection);
  const sheetDepth = Math.max(params.metalThickness / 1000, 0.0003);
  const totalPerimeter = segments.reduce((sum, segment) => sum + segment.length, 0);

  let minX = Infinity;
  let maxX = -Infinity;
  let minZ = Infinity;
  let maxZ = -Infinity;

  posts.forEach((post) => {
    minX = Math.min(minX, post.position[0]);
    maxX = Math.max(maxX, post.position[0]);
    minZ = Math.min(minZ, post.position[2]);
    maxZ = Math.max(maxZ, post.position[2]);
  });

  const center: [number, number, number] = [(minX + maxX) / 2, 0, (minZ + maxZ) / 2];
  const span = Math.max(maxX - minX, maxZ - minZ, params.length);
  const cameraDistance = Math.max(span * 1.4, params.height * 2.5, 6);

  return {
    segments,
    posts,
    bays,
    lagYPositions,
    postSize,
    lagSize,
    sheetDepth,
    totalPerimeter,
    center,
    cameraDistance,
  };
};
