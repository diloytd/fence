import { useEffect, useMemo, useRef, useState } from 'react';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { Fence3D } from '@calc-fence/fence-3d';
import { SchemeEditor } from './components/scheme-editor';
import { FenceTypeCards } from './components/fence-type-cards';
import { CostPanel } from './components/cost-panel';
import { AdvancedSettings } from './components/advanced-settings';
import { deriveAdvancedParams } from './lib/auto-params';
import {
  buildCostSummary,
  calculateFromState,
  createDefaultState,
  formatNumber,
} from './lib/calculator-engine';
import { mapStateToFence3D } from './lib/fence-3d-mapper';
import type { CalculatorState } from './types/calculator';
import './calculator.css';

/**
 * Главный визуальный конфигуратор забора.
 * @returns {JSX.Element} Интерфейс калькулятора.
 */
const CalculatorApp = () => {
  const [state, setState] = useState<CalculatorState>(createDefaultState);
  const [highlightedSegmentIndex, setHighlightedSegmentIndex] = useState(-1);
  const [canvasHeight, setCanvasHeight] = useState(320);
  const viewerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const viewerNode = viewerRef.current;

    if (!viewerNode) {
      return undefined;
    }

    const handleResize = () => {
      setCanvasHeight(Math.max(Math.floor(viewerNode.clientHeight), 180));
    };

    handleResize();

    const observer = new ResizeObserver(handleResize);
    observer.observe(viewerNode);

    return () => {
      observer.disconnect();
    };
  }, []);

  const calculation = useMemo(() => calculateFromState(state), [state]);
  const summary = useMemo(
    () => buildCostSummary(state, calculation.estimate),
    [state, calculation.estimate],
  );
  const fence3dProps = useMemo(
    () => mapStateToFence3D(state, highlightedSegmentIndex),
    [state, highlightedSegmentIndex],
  );

  const handleFenceTypeChange = (fenceType: CalculatorState['fenceType']) => {
    setState((prev) => ({
      ...prev,
      fenceType,
      advanced: deriveAdvancedParams(fenceType, prev.height),
    }));
  };

  const handleHeightChange = (height: number) => {
    setState((prev) => ({
      ...prev,
      height,
      advanced: deriveAdvancedParams(prev.fenceType, height),
    }));
  };

  return (
    <div className="configurator">
      <div className="configurator__price-bar">
        <CostPanel
          summary={summary}
          estimate={calculation.estimate}
          errors={calculation.errors}
        />
      </div>

      <main className="configurator__workspace">
        <section className="configurator__scheme-panel" aria-label="Схема участка">
          <div className="configurator__panel-head">
            <h2>Схема участка</h2>
            <span>Рисуйте форму мышью</span>
          </div>

          <div className="configurator__scheme-scroll">
            <SchemeEditor
              vertices={state.vertices}
              closed={state.closed}
              fenceType={state.fenceType}
              color={state.color}
              openings={state.openings}
              highlightedSegmentIndex={highlightedSegmentIndex}
              onVerticesChange={(vertices) => setState((prev) => ({ ...prev, vertices }))}
              onOpeningsChange={(openings) => setState((prev) => ({ ...prev, openings }))}
              onSegmentHover={setHighlightedSegmentIndex}
            />

            <div className="configurator__toolbar">
              <label className="configurator__tool">
                <span>Высота</span>
                <input
                  type="range"
                  min={0.5}
                  max={5}
                  step={0.1}
                  value={state.height}
                  onChange={(event) => handleHeightChange(Number(event.target.value))}
                />
                <strong>{formatNumber(state.height)} м</strong>
              </label>

              <label className="configurator__tool configurator__tool--color">
                <span>Цвет</span>
                <input
                  type="color"
                  value={state.color}
                  onChange={(event) => setState((prev) => ({ ...prev, color: event.target.value }))}
                />
              </label>

              <div className="configurator__tool configurator__tool--stats">
                <span>Ворота</span>
                <strong>{summary.gateCount}</strong>
              </div>

              <div className="configurator__tool configurator__tool--stats">
                <span>Калитка</span>
                <strong>{summary.wicketCount}</strong>
              </div>
            </div>

            <fieldset className="configurator__site">
              <legend>Особенности участка</legend>
              <div className="configurator__site-chips">
                {([
                  ['flat', 'Ровный участок'],
                  ['sloped', 'Есть заметный уклон'],
                  ['unknown', 'Не знаю'],
                ] as const).map(([value, label]) => (
                  <button
                    key={value}
                    type="button"
                    className={`configurator__site-chip${state.siteCondition === value ? ' configurator__site-chip--active' : ''}`}
                    onClick={() => setState((prev) => ({ ...prev, siteCondition: value }))}
                  >
                    {label}
                  </button>
                ))}
              </div>
            </fieldset>

            <FenceTypeCards value={state.fenceType} onChange={handleFenceTypeChange} />

            <AdvancedSettings
              advanced={state.advanced}
              onAdvancedChange={(advanced) => setState((prev) => ({ ...prev, advanced }))}
            />
          </div>
        </section>

        <div className="configurator__viewer-column">
          <section className="configurator__viewer-panel" aria-label="3D-модель забора">
          <div className="configurator__panel-head">
            <h2>3D-модель</h2>
            <span>Вращайте мышью</span>
          </div>
          <div ref={viewerRef} className="configurator__viewer-canvas">
            <Fence3D
              {...fence3dProps}
              canvasHeight={canvasHeight}
              onSegmentHover={setHighlightedSegmentIndex}
            />
          </div>
        </section>
        </div>
      </main>
    </div>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <CalculatorApp />
  </StrictMode>,
);
