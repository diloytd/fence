import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Fence3D, mapCalculatorToFence3D } from '@calc-fence/fence-3d';
import type { CalculatorFormValues, Fence3DProps } from '@calc-fence/fence-3d';

declare global {
  interface Window {
    readFormData?: () => CalculatorFormValues;
  }
}

const DEFAULT_PROPS: Fence3DProps = {
  length: 40,
  height: 2,
  fenceType: 'profiled',
  metalThickness: 0.5,
  coating: 'painted',
  postType: '60×60',
  postSpacing: 2.5,
  lagRows: 2,
  lagSection: '40×20',
  foundationType: 'concrete',
  hasGates: false,
  hasWicket: false,
  corners: 4,
  slope: 'none',
  color: '#2c6fbb',
};

/**
 * Читает параметры формы калькулятора для 3D-превью.
 * @returns {Fence3DProps} Props для Fence3D.
 */
const readPreviewProps = (): Fence3DProps => {
  if (typeof window.readFormData !== 'function') {
    return DEFAULT_PROPS;
  }

  return mapCalculatorToFence3D(window.readFormData());
};

/**
 * React-обёртка 3D-превью, синхронизированная с формой калькулятора.
 * @returns {JSX.Element} Компонент превью.
 */
const FencePreviewApp = () => {
  const [props, setProps] = useState<Fence3DProps>(DEFAULT_PROPS);

  useEffect(() => {
    const handleUpdate = () => {
      setProps(readPreviewProps());
    };

    handleUpdate();

    const form = document.querySelector('#calculatorForm');

    if (!form) {
      return undefined;
    }

    form.addEventListener('input', handleUpdate);
    form.addEventListener('change', handleUpdate);
    window.addEventListener('fence-params-change', handleUpdate);

    return () => {
      form.removeEventListener('input', handleUpdate);
      form.removeEventListener('change', handleUpdate);
      window.removeEventListener('fence-params-change', handleUpdate);
    };
  }, []);

  return <Fence3D {...props} canvasHeight={360} />;
};

const mountNode = document.querySelector('#fence3d-root');

if (mountNode) {
  createRoot(mountNode).render(
    <StrictMode>
      <FencePreviewApp />
    </StrictMode>,
  );
}
