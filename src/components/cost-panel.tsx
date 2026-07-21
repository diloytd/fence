import { formatMoney, formatNumber } from '../lib/calculator-engine';
import type { CostSummary, EstimateResult } from '../types/calculator';

interface CostPanelProps {
  summary: CostSummary;
  estimate: EstimateResult | null;
  errors: string[];
}

/**
 * Горизонтальная панель стоимости над рабочей областью.
 * @param {CostPanelProps} props - Свойства панели.
 * @returns {JSX.Element} Панель стоимости.
 */
export const CostPanel = ({ summary, estimate, errors }: CostPanelProps) => (
  <aside className="cost-panel" aria-live="polite">
    <div className="cost-panel__bar">
      <div className="cost-panel__stats">
        <div className="cost-panel__stat">
          <span>Длина</span>
          <strong>{formatNumber(summary.totalLength)} м</strong>
        </div>
        <div className="cost-panel__stat">
          <span>Высота</span>
          <strong>{formatNumber(summary.height)} м</strong>
        </div>
        <div className="cost-panel__stat">
          <span>Тип</span>
          <strong>{summary.fenceTypeLabel}</strong>
        </div>
        <div className="cost-panel__stat">
          <span>Ворота</span>
          <strong>{summary.gateCount}</strong>
        </div>
        <div className="cost-panel__stat">
          <span>Калитки</span>
          <strong>{summary.wicketCount}</strong>
        </div>
      </div>

      <div className="cost-panel__actions">
        <div className="cost-panel__total">
          <span className="cost-panel__total-label">Итого</span>
          <strong className="cost-panel__total-value">{formatMoney(summary.total)}</strong>
        </div>

        {estimate && (
          <details className="cost-panel__details">
            <summary>Смета</summary>
            <div className="cost-panel__groups">
              {estimate.groups.map((group) => (
                <section key={group.title} className="cost-panel__group">
                  <h3>{group.title}</h3>
                  {group.rows.map((row) => (
                    <div key={row.name} className="cost-panel__item">
                      <span>{row.name}</span>
                      <strong>{formatMoney(row.cost)}</strong>
                    </div>
                  ))}
                </section>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>

    {errors.length > 0 && (
      <div className="cost-panel__errors">
        {errors.map((error) => (
          <p key={error}>{error}</p>
        ))}
      </div>
    )}
  </aside>
);
