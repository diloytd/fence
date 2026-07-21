import type { CalculatorFenceType } from '../types/calculator';

interface FenceTypeCardsProps {
  value: CalculatorFenceType;
  onChange: (value: CalculatorFenceType) => void;
}

const FENCE_TYPES: Array<{
  id: CalculatorFenceType;
  label: string;
  hint: string;
  pattern: string;
}> = [
  {
    id: 'profiled',
    label: 'Профнастил',
    hint: 'Надёжный приватный забор',
    pattern: 'repeating-linear-gradient(90deg, #64748b 0 6px, #94a3b8 6px 12px)',
  },
  {
    id: 'picket',
    label: 'Металлический штакетник',
    hint: 'Аккуратный декоративный вид',
    pattern: 'repeating-linear-gradient(90deg, #475569 0 4px, transparent 4px 10px)',
  },
  {
    id: 'chainlink',
    label: 'Сетка-рабица',
    hint: 'Лёгкое и доступное ограждение',
    pattern: 'linear-gradient(45deg, #cbd5e1 25%, transparent 25%), linear-gradient(-45deg, #cbd5e1 25%, transparent 25%)',
  },
  {
    id: 'mesh3d',
    label: '3D-сетка',
    hint: 'Современные жёсткие секции',
    pattern: 'repeating-linear-gradient(0deg, #64748b 0 2px, transparent 2px 14px), repeating-linear-gradient(90deg, #64748b 0 2px, transparent 2px 14px)',
  },
];

/**
 * Карточки выбора типа забора с визуальным превью материала.
 * @param {FenceTypeCardsProps} props - Свойства компонента.
 * @returns {JSX.Element} Сетка карточек типа забора.
 */
export const FenceTypeCards = ({ value, onChange }: FenceTypeCardsProps) => (
  <div className="type-cards" role="radiogroup" aria-label="Тип забора">
    {FENCE_TYPES.map((type) => (
      <button
        key={type.id}
        type="button"
        className={`type-cards__card${value === type.id ? ' type-cards__card--active' : ''}`}
        role="radio"
        aria-checked={value === type.id}
        onClick={() => onChange(type.id)}
      >
        <span
          className="type-cards__preview"
          style={{ background: type.pattern, backgroundSize: '12px 12px' }}
          aria-hidden="true"
        />
        <span className="type-cards__label">{type.label}</span>
        <span className="type-cards__hint">{type.hint}</span>
      </button>
    ))}
  </div>
);
