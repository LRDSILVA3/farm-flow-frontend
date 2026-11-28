import React from 'react';
import { Button } from '@/components/ui/button';
import { AreaUnit } from '@/hooks/useAreaUnit';
import { cn } from '@/lib/utils';

interface AreaUnitToggleProps {
  unit: AreaUnit;
  onChange: (unit: AreaUnit) => void;
  className?: string;
  size?: 'sm' | 'default';
}

export const AreaUnitToggle: React.FC<AreaUnitToggleProps> = ({
  unit,
  onChange,
  className,
  size = 'sm',
}) => {
  return (
    <div
      className={cn(
        'inline-flex items-center rounded-md border border-input bg-muted/40 p-0.5 text-xs',
        className
      )}
      title="Alternar exibição de área entre Hectares (ha) e Alqueires (alq - 2,42 ha)"
    >
      <button
        type="button"
        onClick={() => onChange('ha')}
        className={cn(
          'px-2 py-0.5 font-medium rounded transition-all',
          size === 'sm' ? 'text-[11px]' : 'text-xs',
          unit === 'ha'
            ? 'bg-white text-emerald-800 shadow-sm font-bold border border-emerald-200'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        ha
      </button>
      <button
        type="button"
        onClick={() => onChange('alq')}
        className={cn(
          'px-2 py-0.5 font-medium rounded transition-all',
          size === 'sm' ? 'text-[11px]' : 'text-xs',
          unit === 'alq'
            ? 'bg-white text-emerald-800 shadow-sm font-bold border border-emerald-200'
            : 'text-muted-foreground hover:text-foreground'
        )}
      >
        alq
      </button>
    </div>
  );
};
