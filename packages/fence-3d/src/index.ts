export { Fence3D, default } from './Fence3D';
export type {
  Fence3DProps,
  FenceType,
  CoatingType,
  FoundationType,
  SlopeType,
  CornersCount,
  FenceVertex,
  FenceOpeningPlacement,
} from './types';
export { computeFenceGeometry, buildSegmentsFromVertices } from './utils/geometry';
export { mapCalculatorToFence3D } from './utils/calculator-mapper';
export type { CalculatorFormValues } from './utils/calculator-mapper';
export { useFenceGeometry } from './hooks/useFenceGeometry';
