import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  getPointOnSide,
  getSchemeTransform,
  getSideLengths,
  insertVertexOnSide,
  removeVertex,
  setSideLength,
  svgToWorld,
  worldToSvg,
} from '../lib/polygon-utils';
import { getOpeningWidth } from '../lib/calculator-engine';
import type { CalculatorFenceType, OpeningType, SchemeOpening, SchemeVertex } from '../types/calculator';

interface SchemeEditorProps {
  vertices: SchemeVertex[];
  closed: boolean;
  fenceType: CalculatorFenceType;
  color: string;
  openings: SchemeOpening[];
  highlightedSegmentIndex: number;
  onVerticesChange: (vertices: SchemeVertex[]) => void;
  onOpeningsChange: (openings: SchemeOpening[]) => void;
  onSegmentHover: (segmentIndex: number) => void;
}

interface ContextMenuState {
  x: number;
  y: number;
  segmentIndex: number;
}

interface LengthEditorState {
  segmentIndex: number;
  value: string;
  x: number;
  y: number;
}

const OPENING_LABELS: Record<OpeningType, string> = {
  wicket: 'Калитка',
  'swing-gate': 'Распашные ворота',
  'sliding-gate': 'Откатные ворота',
};

const FENCE_PATTERNS: Record<CalculatorFenceType, string> = {
  profiled: '#94a3b8',
  chainlink: '#cbd5e1',
  mesh3d: '#64748b',
  picket: '#475569',
};

/**
 * Генерирует уникальный идентификатор проёма.
 * @returns {string} Уникальный id.
 */
const createOpeningId = (): string => `opening-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

/**
 * Интерактивная 2D-схема участка для ввода формы забора.
 * @param {SchemeEditorProps} props - Свойства редактора схемы.
 * @returns {JSX.Element} SVG-схема участка.
 */
export const SchemeEditor = ({
  vertices,
  closed,
  fenceType,
  color,
  openings,
  highlightedSegmentIndex,
  onVerticesChange,
  onOpeningsChange,
  onSegmentHover,
}: SchemeEditorProps) => {
  const svgRef = useRef<SVGSVGElement>(null);
  const [dragVertexIndex, setDragVertexIndex] = useState<number | null>(null);
  const [dragOpeningId, setDragOpeningId] = useState<string | null>(null);
  const [lockedTransform, setLockedTransform] = useState<ReturnType<typeof getSchemeTransform> | null>(null);
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [lengthEditor, setLengthEditor] = useState<LengthEditorState | null>(null);

  const svgWidth = 560;
  const svgHeight = 460;
  const computedTransform = useMemo(
    () => getSchemeTransform(vertices, svgWidth, svgHeight),
    [vertices],
  );
  const transform = lockedTransform ?? computedTransform;
  const sideLengths = useMemo(() => getSideLengths(vertices, closed), [vertices, closed]);

  const handlePointerMove = useCallback((event: PointerEvent | React.PointerEvent<SVGSVGElement>) => {
    if (!svgRef.current) {
      return;
    }

    const rect = svgRef.current.getBoundingClientRect();
    const svgX = event.clientX - rect.left;
    const svgY = event.clientY - rect.top;
    const world = svgToWorld(svgX, svgY, transform);

    if (dragVertexIndex !== null) {
      const next = vertices.map((vertex, index) => (
        index === dragVertexIndex ? world : vertex
      ));
      onVerticesChange(next);
      return;
    }

    if (dragOpeningId) {
      const opening = openings.find((item) => item.id === dragOpeningId);

      if (!opening) {
        return;
      }

      const start = vertices[opening.segmentIndex];
      const end = vertices[(opening.segmentIndex + 1) % vertices.length];
      const dx = end.x - start.x;
      const dz = end.z - start.z;
      const lengthSq = dx * dx + dz * dz;

      if (lengthSq < 0.0001) {
        return;
      }

      const t = Math.max(
        opening.width / (2 * Math.sqrt(lengthSq)),
        Math.min(
          1 - opening.width / (2 * Math.sqrt(lengthSq)),
          ((world.x - start.x) * dx + (world.z - start.z) * dz) / lengthSq,
        ),
      );

      onOpeningsChange(openings.map((item) => (
        item.id === dragOpeningId ? { ...item, position: t } : item
      )));
    }
  }, [dragVertexIndex, dragOpeningId, onOpeningsChange, onVerticesChange, openings, transform, vertices]);

  /**
   * Захватывает указатель на SVG, чтобы перетаскивание не прерывалось при выходе курсора за canvas.
   * @param {React.PointerEvent} event - Событие нажатия указателя.
   * @returns {void}
   */
  const handlePointerCapture = useCallback((event: React.PointerEvent) => {
    event.preventDefault();
    svgRef.current?.setPointerCapture(event.pointerId);
  }, []);

  const handlePointerUp = useCallback((event: PointerEvent) => {
    if (svgRef.current?.hasPointerCapture(event.pointerId)) {
      svgRef.current.releasePointerCapture(event.pointerId);
    }

    setDragVertexIndex(null);
    setDragOpeningId(null);
    setLockedTransform(null);
  }, []);

  useEffect(() => {
    if (dragVertexIndex === null && dragOpeningId === null) {
      return undefined;
    }

    window.addEventListener('pointermove', handlePointerMove);

    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
    };
  }, [dragVertexIndex, dragOpeningId, handlePointerMove]);

  useEffect(() => {
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);

    return () => {
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [handlePointerUp]);

  const handleAddOpening = (segmentIndex: number, type: OpeningType) => {
    const width = getOpeningWidth(type);
    const nextOpening: SchemeOpening = {
      id: createOpeningId(),
      segmentIndex,
      type,
      position: 0.5,
      width,
    };

    onOpeningsChange([...openings, nextOpening]);
    setContextMenu(null);
  };

  const handleLengthSubmit = () => {
    if (!lengthEditor) {
      return;
    }

    const nextLength = Number(lengthEditor.value);

    if (!Number.isFinite(nextLength) || nextLength <= 0.5) {
      return;
    }

    onVerticesChange(setSideLength(vertices, lengthEditor.segmentIndex, nextLength, closed));
    setLengthEditor(null);
  };

  const segmentCount = closed ? vertices.length : Math.max(vertices.length - 1, 0);

  /**
   * Прокручивает родительский контейнер параметров при скролле над SVG-схемой.
   * @param {React.WheelEvent<HTMLDivElement>} event - Событие колеса мыши.
   * @returns {void}
   */
  const handleWheel = (event: React.WheelEvent<HTMLDivElement>) => {
    const scrollParent = event.currentTarget.closest('.configurator__scheme-scroll');

    if (!(scrollParent instanceof HTMLElement)) {
      return;
    }

    scrollParent.scrollTop += event.deltaY;
    event.preventDefault();
  };

  return (
    <div className="scheme-editor" onWheel={handleWheel}>
      <svg
        ref={svgRef}
        className="scheme-editor__canvas"
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role="img"
        aria-label="Схема участка"
        onClick={() => setContextMenu(null)}
      >
        <rect width={svgWidth} height={svgHeight} className="scheme-editor__bg" />

        {closed && vertices.length >= 3 && (
          <polygon
            className="scheme-editor__fill"
            points={vertices.map((vertex) => {
              const point = worldToSvg(vertex, transform);
              return `${point.x},${point.y}`;
            }).join(' ')}
            style={{ fill: `${color}22` }}
          />
        )}

        {Array.from({ length: segmentCount }).map((_, segmentIndex) => {
          const start = vertices[segmentIndex];
          const end = vertices[(segmentIndex + 1) % vertices.length];
          const startPoint = worldToSvg(start, transform);
          const endPoint = worldToSvg(end, transform);
          const isHighlighted = segmentIndex === highlightedSegmentIndex;
          const mid = getPointOnSide(start, end, 0.5);
          const midPoint = worldToSvg(mid, transform);

          return (
            <g key={`segment-${segmentIndex}`}>
              <line
                x1={startPoint.x}
                y1={startPoint.y}
                x2={endPoint.x}
                y2={endPoint.y}
                className={`scheme-editor__edge${isHighlighted ? ' scheme-editor__edge--active' : ''}`}
                style={{ stroke: isHighlighted ? '#2563eb' : FENCE_PATTERNS[fenceType] }}
                onMouseEnter={() => onSegmentHover(segmentIndex)}
                onMouseLeave={() => onSegmentHover(-1)}
                onClick={(event) => {
                  event.stopPropagation();
                  setContextMenu({
                    x: event.clientX,
                    y: event.clientY,
                    segmentIndex,
                  });
                }}
              />

              <text
                x={midPoint.x}
                y={midPoint.y - 8}
                className="scheme-editor__length"
                onClick={(event) => {
                  event.stopPropagation();
                  setLengthEditor({
                    segmentIndex,
                    value: String(sideLengths[segmentIndex]?.toFixed(1) ?? '0'),
                    x: event.clientX,
                    y: event.clientY,
                  });
                }}
              >
                {sideLengths[segmentIndex]?.toFixed(1)} м
              </text>

              <g
                className="scheme-editor__add-vertex"
                transform={`translate(${midPoint.x}, ${midPoint.y + 12})`}
                onClick={(event) => {
                  event.stopPropagation();
                  onVerticesChange(insertVertexOnSide(vertices, segmentIndex, closed));
                }}
              >
                <circle r="8" />
                <text y="4" textAnchor="middle">+</text>
              </g>
            </g>
          );
        })}

        {openings.map((opening) => {
          const start = vertices[opening.segmentIndex];
          const end = vertices[(opening.segmentIndex + 1) % vertices.length];
          const point = worldToSvg(getPointOnSide(start, end, opening.position), transform);

          return (
            <g
              key={opening.id}
              className="scheme-editor__opening"
              transform={`translate(${point.x}, ${point.y})`}
              onPointerDown={(event) => {
                event.stopPropagation();
                handlePointerCapture(event);
                setLockedTransform(transform);
                setDragOpeningId(opening.id);
              }}
              onDoubleClick={(event) => {
                event.stopPropagation();
                onOpeningsChange(openings.filter((item) => item.id !== opening.id));
              }}
            >
              <rect
                x={-18}
                y={-10}
                width={36}
                height={20}
                rx={6}
                className="scheme-editor__opening-box"
              />
              <text y="4" textAnchor="middle" className="scheme-editor__opening-label">
                {opening.type === 'wicket' ? 'К' : opening.type === 'sliding-gate' ? 'О' : 'В'}
              </text>
            </g>
          );
        })}

        {vertices.map((vertex, index) => {
          const point = worldToSvg(vertex, transform);

          return (
            <g
              key={`vertex-${index}`}
              className="scheme-editor__vertex"
              transform={`translate(${point.x}, ${point.y})`}
              onPointerDown={(event) => {
                event.stopPropagation();
                handlePointerCapture(event);
                setLockedTransform(transform);
                setDragVertexIndex(index);
              }}
              onContextMenu={(event) => {
                event.preventDefault();
                onVerticesChange(removeVertex(vertices, index, closed));
              }}
            >
              <circle r="9" />
            </g>
          );
        })}
      </svg>

      <p className="scheme-editor__hint">
        Тяните углы, чтобы изменить форму. Нажмите на сторону — добавить ворота или калитку.
        Нажмите на длину в метрах — задать точный размер стороны. Правой кнопкой мыши по углу — удалить точку.
      </p>

      {contextMenu && (
        <div
          className="scheme-editor__menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          role="menu"
        >
          {(Object.keys(OPENING_LABELS) as OpeningType[]).map((type) => (
            <button
              key={type}
              type="button"
              className="scheme-editor__menu-item"
              onClick={() => handleAddOpening(contextMenu.segmentIndex, type)}
            >
              {OPENING_LABELS[type]}
            </button>
          ))}
        </div>
      )}

      {lengthEditor && (
        <div
          className="scheme-editor__length-editor"
          style={{ left: lengthEditor.x, top: lengthEditor.y }}
        >
          <label>
            Длина, м
            <input
              type="number"
              min={0.5}
              step={0.1}
              value={lengthEditor.value}
              onChange={(event) => setLengthEditor({ ...lengthEditor, value: event.target.value })}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  handleLengthSubmit();
                }
              }}
              autoFocus
            />
          </label>
          <button type="button" onClick={handleLengthSubmit}>OK</button>
        </div>
      )}
    </div>
  );
};
