import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Fence3D } from '@calc-fence/fence-3d';
import type { CornersCount, FenceType, FoundationType, SlopeType } from '@calc-fence/fence-3d';
import './styles.css';

const DEFAULT_PROPS = {
  length: 20,
  height: 2,
  fenceType: 'profiled' as FenceType,
  metalThickness: 0.5,
  coating: 'painted' as const,
  postType: '60×60',
  postSpacing: 2.5,
  lagRows: 2,
  lagSection: '40×20',
  foundationType: 'concrete' as FoundationType,
  hasGates: true,
  hasWicket: true,
  corners: 4 as CornersCount,
  slope: 'none' as SlopeType,
  color: '#2c6fbb',
};

/**
 * Корневой компонент демо-приложения с панелью управления параметрами.
 * @returns {JSX.Element} Интерфейс демо 3D-модели.
 */
const DemoApp = () => {
  const [params, setParams] = useState(DEFAULT_PROPS);

  const handleNumberChange = (key: keyof typeof DEFAULT_PROPS) => (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setParams((prev) => ({ ...prev, [key]: Number(event.target.value) }));
  };

  const handleSelectChange = (key: keyof typeof DEFAULT_PROPS) => (
    event: React.ChangeEvent<HTMLSelectElement>,
  ) => {
    const { value } = event.target;
    const numericKeys = ['metalThickness', 'postSpacing', 'lagRows', 'corners'] as const;

    if ((numericKeys as readonly string[]).includes(key)) {
      setParams((prev) => ({ ...prev, [key]: Number(value) }));
      return;
    }

    setParams((prev) => ({ ...prev, [key]: value }));
  };

  const handleCheckboxChange = (key: 'hasGates' | 'hasWicket') => (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    setParams((prev) => ({ ...prev, [key]: event.target.checked }));
  };

  return (
    <main className="demo">
      <header className="demo__header">
        <h1 className="demo__title">3D-модель забора</h1>
        <p className="demo__text">Интерактивный предпросмотр, синхронизированный с параметрами калькулятора.</p>
      </header>

      <div className="demo__layout">
        <aside className="demo__controls">
          <label className="demo__field">
            <span>Длина, м</span>
            <input type="range" min={0.5} max={50} step={0.5} value={params.length} onChange={handleNumberChange('length')} />
            <strong>{params.length}</strong>
          </label>

          <label className="demo__field">
            <span>Высота, м</span>
            <input type="range" min={0.5} max={5} step={0.1} value={params.height} onChange={handleNumberChange('height')} />
            <strong>{params.height}</strong>
          </label>

          <label className="demo__field">
            <span>Тип забора</span>
            <select value={params.fenceType} onChange={handleSelectChange('fenceType')}>
              <option value="profiled">Профнастил</option>
              <option value="rabitsa">Рабица</option>
              <option value="3d">3D-сетка</option>
              <option value="picket">Штакетник</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Толщина металла, мм</span>
            <select value={params.metalThickness} onChange={handleSelectChange('metalThickness')}>
              <option value={0.3}>0.3</option>
              <option value={0.4}>0.4</option>
              <option value={0.5}>0.5</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Покрытие</span>
            <select value={params.coating} onChange={handleSelectChange('coating')}>
              <option value="galvanized">Оцинковка</option>
              <option value="painted">Окрашенный</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Столбы</span>
            <select value={params.postType} onChange={handleSelectChange('postType')}>
              <option value="60×60">60×60</option>
              <option value="80×80">80×80</option>
              <option value="100×100">100×100</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Шаг столбов, м</span>
            <select value={params.postSpacing} onChange={handleSelectChange('postSpacing')}>
              <option value={1.5}>1.5</option>
              <option value={2}>2.0</option>
              <option value={2.5}>2.5</option>
              <option value={3}>3.0</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Ряды лаг</span>
            <select value={params.lagRows} onChange={handleSelectChange('lagRows')}>
              <option value={1}>1</option>
              <option value={2}>2</option>
              <option value={3}>3</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Сечение лаг</span>
            <select value={params.lagSection} onChange={handleSelectChange('lagSection')}>
              <option value="40×20">40×20</option>
              <option value="40×40">40×40</option>
              <option value="60×40">60×40</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Фундамент</span>
            <select value={params.foundationType} onChange={handleSelectChange('foundationType')}>
              <option value="concrete">Бетон</option>
              <option value="screw">Сваи</option>
              <option value="none">Без фундамента</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Углы</span>
            <select value={params.corners} onChange={handleSelectChange('corners')}>
              <option value={0}>0 — прямая</option>
              <option value={2}>2 — П-образный</option>
              <option value={4}>4 — замкнутый</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Уклон</span>
            <select value={params.slope} onChange={handleSelectChange('slope')}>
              <option value="none">Нет</option>
              <option value="small">Небольшой</option>
              <option value="medium">Средний</option>
              <option value="large">Большой</option>
            </select>
          </label>

          <label className="demo__field">
            <span>Цвет</span>
            <input
              type="color"
              value={params.color}
              onChange={(event) => setParams((prev) => ({ ...prev, color: event.target.value }))}
            />
          </label>

          <label className="demo__checkbox">
            <input type="checkbox" checked={params.hasGates} onChange={handleCheckboxChange('hasGates')} />
            <span>Ворота</span>
          </label>

          <label className="demo__checkbox">
            <input type="checkbox" checked={params.hasWicket} onChange={handleCheckboxChange('hasWicket')} />
            <span>Калитка</span>
          </label>
        </aside>

        <section className="demo__viewer">
          <Fence3D {...params} canvasHeight={560} />
        </section>
      </div>
    </main>
  );
};

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <DemoApp />
  </StrictMode>,
);
