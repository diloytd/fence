import { useMemo } from 'react';
import * as THREE from 'three';
import type { CoatingType, FencePalette } from '../types';

/** Базовые цвета материалов сцены. */
export const DEFAULT_PALETTE: FencePalette = {
  post: '#4a4a4a',
  lag: '#6b6b6b',
  fill: '#2c6fbb',
  mesh: '#b0b0b0',
  concrete: '#9e9e9e',
  ground: '#e8ecef',
};

/**
 * Создаёт металлический MeshStandardMaterial.
 * @param {string} color - Hex-цвет.
 * @param {number} metalness - Металличность 0–1.
 * @param {number} roughness - Шероховатость 0–1.
 * @returns {THREE.MeshStandardMaterial} Материал Three.js.
 */
const createMetalMaterial = (
  color: string,
  metalness: number,
  roughness: number,
): THREE.MeshStandardMaterial => new THREE.MeshStandardMaterial({
  color,
  metalness,
  roughness,
});

/**
 * Хук материалов забора с учётом покрытия и цвета.
 * @param {CoatingType} coating - Тип покрытия.
 * @param {string} color - Цвет окраски.
 * @param {FencePalette} palette - Палитра базовых цветов.
 * @returns {object} Набор материалов для элементов забора.
 */
export const useFenceMaterials = (
  coating: CoatingType,
  color: string,
  palette: FencePalette = DEFAULT_PALETTE,
) => useMemo(() => {
  const isGalvanized = coating === 'galvanized';
  const fillColor = isGalvanized ? '#a8adb5' : color || palette.fill;

  return {
    post: createMetalMaterial(palette.post, 0.85, 0.35),
    postReinforced: createMetalMaterial('#3a3a3a', 0.9, 0.3),
    lag: createMetalMaterial(palette.lag, 0.8, 0.4),
    fill: createMetalMaterial(fillColor, isGalvanized ? 0.75 : 0.65, isGalvanized ? 0.45 : 0.22),
    fillPicket: createMetalMaterial(
      isGalvanized ? '#8a96a3' : color || '#5a7a9a',
      isGalvanized ? 0.7 : 0.6,
      isGalvanized ? 0.4 : 0.25,
    ),
    mesh: new THREE.MeshStandardMaterial({
      color: palette.mesh,
      metalness: 0.5,
      roughness: 0.5,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
    }),
    mesh3d: createMetalMaterial(
      isGalvanized ? '#9aa3ad' : color || palette.fill,
      0.7,
      isGalvanized ? 0.4 : 0.28,
    ),
    concrete: new THREE.MeshStandardMaterial({
      color: palette.concrete,
      metalness: 0.05,
      roughness: 0.92,
    }),
    screw: createMetalMaterial('#5c5c5c', 0.9, 0.25),
    gate: createMetalMaterial(isGalvanized ? '#909090' : color || palette.fill, 0.7, 0.3),
  };
}, [coating, color, palette]);

/**
 * Создаёт волнистую геометрию профнастила.
 * @param {number} width - Ширина листа, м.
 * @param {number} height - Высота листа, м.
 * @param {number} depth - Толщина листа, м.
 * @param {number} waveCount - Количество волн.
 * @returns {THREE.BufferGeometry} Геометрия профлиста.
 */
export const createCorrugatedGeometry = (
  width: number,
  height: number,
  depth: number,
  waveCount: number,
): THREE.BufferGeometry => {
  const segmentsX = Math.max(Math.round(waveCount * 8), 16);
  const segmentsY = Math.max(Math.round(height * 12), 4);
  const geometry = new THREE.PlaneGeometry(width, height, segmentsX, segmentsY);
  const positions = geometry.attributes.position;

  for (let i = 0; i < positions.count; i += 1) {
    const x = positions.getX(i);
    const wave = Math.sin((x / width + 0.5) * Math.PI * 2 * waveCount) * depth * 4;
    positions.setZ(i, wave);
  }

  positions.needsUpdate = true;
  geometry.computeVertexNormals();

  return geometry;
};
