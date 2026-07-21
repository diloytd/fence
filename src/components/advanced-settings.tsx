import type { AdvancedParams } from '../types/calculator';

interface AdvancedSettingsProps {
  advanced: AdvancedParams;
  onAdvancedChange: (value: AdvancedParams) => void;
}

/**
 * Свернутый блок инженерных настроек для опытных пользователей.
 * @param {AdvancedSettingsProps} props - Свойства блока.
 * @returns {JSX.Element} Дополнительные параметры.
 */
export const AdvancedSettings = ({
  advanced,
  onAdvancedChange,
}: AdvancedSettingsProps) => {
  const handleAdvancedChange = (key: keyof AdvancedParams, value: string | number) => {
    onAdvancedChange({ ...advanced, [key]: value });
  };

  return (
    <details className="advanced-settings">
      <summary>Дополнительные параметры</summary>

      <div className="advanced-settings__content">
        <fieldset className="advanced-settings__section">
          <legend>Каркас и фундамент</legend>
          <div className="advanced-settings__grid">
            <label>
              Тип столбов
              <select value={advanced.postType} onChange={(event) => handleAdvancedChange('postType', event.target.value)}>
                <option value="metal60">Металл 60×60</option>
                <option value="metal80">Металл 80×80</option>
                <option value="concrete">Бетонные</option>
                <option value="screw">Винтовые сваи</option>
              </select>
            </label>
            <label>
              Шаг столбов, м
              <select value={advanced.postStep} onChange={(event) => handleAdvancedChange('postStep', Number(event.target.value))}>
                <option value={2}>2.0</option>
                <option value={2.5}>2.5</option>
                <option value={3}>3.0</option>
              </select>
            </label>
            <label>
              Ряды лаг
              <select value={advanced.lagRows} onChange={(event) => handleAdvancedChange('lagRows', Number(event.target.value))}>
                <option value={2}>2</option>
                <option value={3}>3</option>
              </select>
            </label>
            <label>
              Сечение лаг
              <select value={advanced.lagType} onChange={(event) => handleAdvancedChange('lagType', event.target.value)}>
                <option value="40x20">40×20</option>
                <option value="60x40">60×40</option>
              </select>
            </label>
            <label>
              Фундамент
              <select value={advanced.foundationType} onChange={(event) => handleAdvancedChange('foundationType', event.target.value)}>
                <option value="concrete">Бетонирование столбов</option>
                <option value="strip">Ленточный</option>
                <option value="pile">Свайный</option>
              </select>
            </label>
            <label>
              Толщина металла
              <select value={advanced.metalThickness} onChange={(event) => handleAdvancedChange('metalThickness', event.target.value)}>
                <option value="0.4">0.4 мм</option>
                <option value="0.5">0.5 мм</option>
              </select>
            </label>
          </div>
        </fieldset>
      </div>
    </details>
  );
};
