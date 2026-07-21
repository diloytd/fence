import type { SchemeVertex } from '../types/calculator';

/**
 * Вычисляет длину стороны между двумя вершинами.
 * @param {SchemeVertex} start - Начальная вершина.
 * @param {SchemeVertex} end - Конечная вершина.
 * @returns {number} Длина стороны в метрах.
 */
export const getSideLength = (start: SchemeVertex, end: SchemeVertex): number => {
  const dx = end.x - start.x;
  const dz = end.z - start.z;

  return Math.sqrt(dx * dx + dz * dz);
};

/**
 * Возвращает длины всех сторон контура.
 * @param {SchemeVertex[]} vertices - Вершины контура.
 * @param {boolean} closed - Замкнут ли контур.
 * @returns {number[]} Длины сторон в метрах.
 */
export const getSideLengths = (vertices: SchemeVertex[], closed: boolean): number[] => {
  if (vertices.length < 2) {
    return [];
  }

  const count = closed ? vertices.length : vertices.length - 1;

  return Array.from({ length: count }, (_, index) => (
    getSideLength(vertices[index], vertices[(index + 1) % vertices.length])
  ));
};

/**
 * Суммирует периметр контура.
 * @param {SchemeVertex[]} vertices - Вершины контура.
 * @param {boolean} closed - Замкнут ли контур.
 * @returns {number} Общая длина в метрах.
 */
export const getTotalLength = (vertices: SchemeVertex[], closed: boolean): number => (
  getSideLengths(vertices, closed).reduce((sum, length) => sum + length, 0)
);

/**
 * Возвращает центр и масштаб для отображения схемы в SVG.
 * @param {SchemeVertex[]} vertices - Вершины контура.
 * @param {number} width - Ширина SVG.
 * @param {number} height - Высота SVG.
 * @param {number} [padding=40] - Отступ от краёв.
 * @returns {{ scale: number; offsetX: number; offsetY: number }} Параметры преобразования.
 */
export const getSchemeTransform = (
  vertices: SchemeVertex[],
  width: number,
  height: number,
  padding = 40,
): { scale: number; offsetX: number; offsetY: number } => {
  if (vertices.length === 0) {
    return { scale: 1, offsetX: width / 2, offsetY: height / 2 };
  }

  const xs = vertices.map((vertex) => vertex.x);
  const zs = vertices.map((vertex) => vertex.z);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minZ = Math.min(...zs);
  const maxZ = Math.max(...zs);
  const spanX = Math.max(maxX - minX, 1);
  const spanZ = Math.max(maxZ - minZ, 1);
  const scale = Math.min((width - padding * 2) / spanX, (height - padding * 2) / spanZ);
  const centerX = (minX + maxX) / 2;
  const centerZ = (minZ + maxZ) / 2;

  return {
    scale,
    offsetX: width / 2 - centerX * scale,
    offsetY: height / 2 + centerZ * scale,
  };
};

/**
 * Преобразует мировые координаты в SVG.
 * @param {SchemeVertex} vertex - Вершина в метрах.
 * @param {{ scale: number; offsetX: number; offsetY: number }} transform - Параметры преобразования.
 * @returns {{ x: number; y: number }} Координаты в SVG.
 */
export const worldToSvg = (
  vertex: SchemeVertex,
  transform: { scale: number; offsetX: number; offsetY: number },
): { x: number; y: number } => ({
  x: vertex.x * transform.scale + transform.offsetX,
  y: -vertex.z * transform.scale + transform.offsetY,
});

/**
 * Преобразует координаты SVG в мировые.
 * @param {number} x - Координата X в SVG.
 * @param {number} y - Координата Y в SVG.
 * @param {{ scale: number; offsetX: number; offsetY: number }} transform - Параметры преобразования.
 * @returns {SchemeVertex} Вершина в метрах.
 */
export const svgToWorld = (
  x: number,
  y: number,
  transform: { scale: number; offsetX: number; offsetY: number },
): SchemeVertex => ({
  x: (x - transform.offsetX) / transform.scale,
  z: -(y - transform.offsetY) / transform.scale,
});

/**
 * Масштабирует сторону, изменяя положение следующей вершины.
 * @param {SchemeVertex[]} vertices - Вершины контура.
 * @param {number} sideIndex - Индекс стороны.
 * @param {number} newLength - Новая длина стороны.
 * @param {boolean} closed - Замкнут ли контур.
 * @returns {SchemeVertex[]} Обновлённые вершины.
 */
export const setSideLength = (
  vertices: SchemeVertex[],
  sideIndex: number,
  newLength: number,
  closed: boolean,
): SchemeVertex[] => {
  const next = vertices.map((vertex) => ({ ...vertex }));
  const endIndex = (sideIndex + 1) % next.length;

  if (!closed && endIndex >= next.length) {
    return next;
  }

  const start = next[sideIndex];
  const end = next[endIndex];
  const currentLength = getSideLength(start, end);

  if (currentLength < 0.01) {
    return next;
  }

  const ratio = newLength / currentLength;
  next[endIndex] = {
    x: start.x + (end.x - start.x) * ratio,
    z: start.z + (end.z - start.z) * ratio,
  };

  return next;
};

/**
 * Вставляет новую вершину в середину стороны.
 * @param {SchemeVertex[]} vertices - Вершины контура.
 * @param {number} sideIndex - Индекс стороны.
 * @param {boolean} closed - Замкнут ли контур.
 * @returns {SchemeVertex[]} Вершины с новой точкой.
 */
export const insertVertexOnSide = (
  vertices: SchemeVertex[],
  sideIndex: number,
  closed: boolean,
): SchemeVertex[] => {
  const endIndex = (sideIndex + 1) % vertices.length;

  if (!closed && endIndex >= vertices.length) {
    return vertices;
  }

  const start = vertices[sideIndex];
  const end = vertices[endIndex];
  const midpoint: SchemeVertex = {
    x: (start.x + end.x) / 2,
    z: (start.z + end.z) / 2,
  };

  const next = [...vertices];
  next.splice(endIndex, 0, midpoint);

  return next;
};

/**
 * Удаляет вершину, если контур остаётся валидным.
 * @param {SchemeVertex[]} vertices - Вершины контура.
 * @param {number} vertexIndex - Индекс удаляемой вершины.
 * @param {boolean} closed - Замкнут ли контур.
 * @returns {SchemeVertex[]} Вершины без удалённой точки.
 */
export const removeVertex = (
  vertices: SchemeVertex[],
  vertexIndex: number,
  closed: boolean,
): SchemeVertex[] => {
  const minVertices = closed ? 3 : 2;

  if (vertices.length <= minVertices) {
    return vertices;
  }

  return vertices.filter((_, index) => index !== vertexIndex);
};

/**
 * Возвращает точку на стороне по параметру 0–1.
 * @param {SchemeVertex} start - Начало стороны.
 * @param {SchemeVertex} end - Конец стороны.
 * @param {number} t - Позиция вдоль стороны.
 * @returns {SchemeVertex} Точка на стороне.
 */
export const getPointOnSide = (start: SchemeVertex, end: SchemeVertex, t: number): SchemeVertex => ({
  x: start.x + (end.x - start.x) * t,
  z: start.z + (end.z - start.z) * t,
});
