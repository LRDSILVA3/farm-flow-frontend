import { useState, useEffect, useCallback } from 'react';

export type AreaUnit = 'ha' | 'alq';

export const HA_PER_ALQUEIRE = 2.42; // Alqueire Paulista padrão

export function useAreaUnit(screenKey: string, defaultUnit: AreaUnit = 'ha') {
  const fullKey = `farmflow_area_unit_${screenKey}`;

  const [unit, setUnitState] = useState<AreaUnit>(() => {
    try {
      const saved = localStorage.getItem(fullKey);
      if (saved === 'ha' || saved === 'alq') return saved;
    } catch {}
    return defaultUnit;
  });

  useEffect(() => {
    const handleSync = (e: Event) => {
      const custom = e as CustomEvent<{ key: string; unit: AreaUnit }>;
      if (custom.detail?.key === fullKey && (custom.detail.unit === 'ha' || custom.detail.unit === 'alq')) {
        setUnitState(custom.detail.unit);
      }
    };
    window.addEventListener('farmflow-area-unit-changed', handleSync);
    return () => window.removeEventListener('farmflow-area-unit-changed', handleSync);
  }, [fullKey]);

  const setUnit = useCallback(
    (newUnit: AreaUnit) => {
      setUnitState(newUnit);
      try {
        localStorage.setItem(fullKey, newUnit);
      } catch {}
      window.dispatchEvent(
        new CustomEvent('farmflow-area-unit-changed', {
          detail: { key: fullKey, unit: newUnit },
        })
      );
    },
    [fullKey]
  );

  const convertArea = useCallback(
    (areaHa: number | string | null | undefined): number => {
      const num = typeof areaHa === 'number' ? areaHa : parseFloat(String(areaHa || 0));
      if (isNaN(num) || num <= 0) return 0;
      if (unit === 'alq') {
        return num / HA_PER_ALQUEIRE;
      }
      return num;
    },
    [unit]
  );

  const formatArea = useCallback(
    (
      areaHa: number | string | null | undefined,
      decimals: number = 2
    ): string => {
      const num = typeof areaHa === 'number' ? areaHa : parseFloat(String(areaHa || 0));
      if (isNaN(num) || num <= 0) return `0,00 ${unit}`;
      const converted = convertArea(num);
      return `${converted.toLocaleString('pt-BR', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })} ${unit}`;
    },
    [convertArea, unit]
  );

  return {
    unit,
    setUnit,
    convertArea,
    formatArea,
    unitLabel: unit === 'alq' ? 'alqueires' : 'hectares',
  };
}
