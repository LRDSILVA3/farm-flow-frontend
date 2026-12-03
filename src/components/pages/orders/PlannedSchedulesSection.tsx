import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Calendar, Sparkles, Check, MapPin, Clock } from 'lucide-react';
import { getLocalDateISO } from '@/lib/utils';
import { useAreaUnit } from '@/hooks/useAreaUnit';

interface PlotItem {
  id: string;
  name: string;
  area?: string | number;
}

interface PlannedSchedulesSectionProps {
  plots: PlotItem[];
  totalAreaHa: number;
  serviceName: string;
  schedules: any[];
  onSchedulesChange: (schedules: any[]) => void;
  disabled?: boolean;
}

interface PlotScheduleRow {
  id: string;
  plotId: string;
  plotName: string;
  areaHa: number;
  scheduledDate: string;
  description: string;
}

export const PlannedSchedulesSection: React.FC<PlannedSchedulesSectionProps> = ({
  plots = [],
  totalAreaHa = 0,
  serviceName = '',
  schedules = [],
  onSchedulesChange,
  disabled = false,
}) => {
  const { formatArea } = useAreaUnit('schedule');
  const [batchDate, setBatchDate] = useState<string>(() => getLocalDateISO());

  // Lista normalizada de talhões selecionados ou área consolidada
  const normalizedPlots = useMemo(() => {
    if (Array.isArray(plots) && plots.length > 0) {
      return plots.map((p, idx) => {
        const name = typeof p === 'string' ? p : (p.name || p.id || `Talhão ${idx + 1}`);
        const pArea = typeof p === 'object' && p.area && Number(p.area) > 0
          ? Number(p.area)
          : (totalAreaHa > 0 ? totalAreaHa / plots.length : 0);
        return {
          id: typeof p === 'object' && p.id ? String(p.id) : `plot-${idx}`,
          name: name.trim(),
          areaHa: pArea,
        };
      });
    }

    // Se nenhum talhão específico foi cadastrado, cria uma área geral
    return [{
      id: 'geral',
      name: 'Área Geral Contratada',
      areaHa: totalAreaHa,
    }];
  }, [plots, totalAreaHa]);

  // Estado interno das linhas de agendamento por talhão
  const [scheduleRows, setScheduleRows] = useState<PlotScheduleRow[]>([]);
  const lastSignatureRef = useRef<string>('');
  const prevServiceNameRef = useRef<string>(serviceName);

  const plotsSignature = useMemo(
    () =>
      JSON.stringify({
        serviceName,
        plots: normalizedPlots.map((p) => ({ id: p.id, name: p.name, areaHa: Number(p.areaHa.toFixed(2)) })),
      }),
    [normalizedPlots, serviceName]
  );

  // Sincroniza quando a lista de talhões ou serviço realmente muda (sem causar loop de re-render)
  useEffect(() => {
    if (lastSignatureRef.current === plotsSignature) return;
    lastSignatureRef.current = plotsSignature;

    const prevService = prevServiceNameRef.current;
    const serviceChanged = prevService !== serviceName;
    prevServiceNameRef.current = serviceName;

    const existingMap = new Map<string, any>();
    if (Array.isArray(schedules)) {
      schedules.forEach((s) => {
        const key = (s.plotName || s.plotId || '').toLowerCase().trim();
        if (key) existingMap.set(key, s);
      });
    }

    const today = getLocalDateISO();
    const rows: PlotScheduleRow[] = normalizedPlots.map((p, idx) => {
      const match =
        existingMap.get(p.name.toLowerCase().trim()) ||
        (schedules.length === 1 && normalizedPlots.length === 1 ? schedules[0] : null);
      const rawDate = match?.scheduledDate || match?.date;
      const initialDate = rawDate ? (rawDate.includes('T') ? rawDate.split('T')[0] : rawDate) : today;
      const defaultDesc = `${serviceName || 'Serviço'} - ${p.name}`;
      const prevAutoDesc = `${prevService || 'Serviço'} - ${p.name}`;
      const isStaleAutoDesc =
        serviceChanged &&
        (!match?.description ||
          match.description === prevAutoDesc ||
          match.description.endsWith(` - ${p.name}`));
      const initialDesc = isStaleAutoDesc ? defaultDesc : (match?.description || defaultDesc);

      return {
        id: match?.id || `sched-plot-${idx}-${Date.now()}`,
        plotId: p.id,
        plotName: p.name,
        areaHa: p.areaHa,
        scheduledDate: initialDate,
        description: initialDesc,
      };
    });

    setScheduleRows(rows);

    const generated = rows.map((r, rIdx) => ({
      id: r.id || `sched-auto-${Date.now()}-${rIdx}`,
      scheduledDate: r.scheduledDate,
      date: r.scheduledDate,
      plotId: r.plotId,
      plotName: r.plotName,
      plotNames: [r.plotName],
      description: r.description,
      status: 'Agendado',
      createdAt: today,
    }));
    onSchedulesChange(generated);
  }, [plotsSignature]);

  const emitSchedules = (updatedRows: PlotScheduleRow[]) => {
    setScheduleRows(updatedRows);
    const generated = updatedRows.map((r, rIdx) => ({
      id: r.id || `sched-auto-${Date.now()}-${rIdx}`,
      scheduledDate: r.scheduledDate,
      date: r.scheduledDate,
      plotId: r.plotId,
      plotName: r.plotName,
      plotNames: [r.plotName],
      description: r.description,
      status: 'Agendado',
      createdAt: getLocalDateISO(),
    }));
    onSchedulesChange(generated);
  };

  const handleUpdateRowDate = (idx: number, newDate: string) => {
    const next = [...scheduleRows];
    next[idx] = { ...next[idx], scheduledDate: newDate };
    emitSchedules(next);
  };

  const handleUpdateRowDesc = (idx: number, newDesc: string) => {
    const next = [...scheduleRows];
    next[idx] = { ...next[idx], description: newDesc };
    emitSchedules(next);
  };

  // Aplicar mesma data a todos os talhões
  const handleApplyBatchDate = () => {
    if (!batchDate) return;
    const next = scheduleRows.map((r) => ({
      ...r,
      scheduledDate: batchDate,
    }));
    emitSchedules(next);
  };

  // Distribuir em dias consecutivos (+1 dia por talhão)
  const handleDistributeConsecutiveDays = () => {
    if (!batchDate) return;
    const base = new Date(batchDate + 'T12:00:00');
    const next = scheduleRows.map((r, idx) => {
      const d = new Date(base);
      d.setDate(base.getDate() + idx);
      const isoStr = d.toISOString().split('T')[0];
      return {
        ...r,
        scheduledDate: isoStr,
      };
    });
    emitSchedules(next);
  };

  if (totalAreaHa <= 0 && normalizedPlots.length === 0) {
    return null;
  }

  return (
    <Card className="border border-emerald-200 bg-emerald-50/20 p-3.5 space-y-3 rounded-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded bg-emerald-100 text-emerald-700">
            <Calendar className="h-4 w-4" />
          </div>
          <div>
            <h4 className="font-bold text-xs sm:text-sm text-foreground flex items-center gap-1.5">
              <span>Agenda Prevista por Talhão</span>
              <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] py-0">
                Geração Automática
              </Badge>
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Defina a data prévia de execução para cada talhão. O pedido já sairá agendado automaticamente.
            </p>
          </div>
        </div>

        <Badge variant="secondary" className="text-xs px-2 py-0.5 bg-emerald-100/80 text-emerald-900 border-emerald-200 self-start sm:self-auto font-medium">
          {scheduleRows.length} {scheduleRows.length === 1 ? 'talhão planejado' : 'talhões planejados'}
        </Badge>
      </div>

      {/* Ferramentas de Lote / Agilidade */}
      <div className="flex items-center gap-2 flex-wrap p-2 bg-white rounded-lg border border-emerald-100 text-xs">
        <div className="flex items-center gap-1.5">
          <Clock className="h-3.5 w-3.5 text-emerald-600" />
          <Label className="text-[11px] font-semibold text-slate-700">Data Padrão:</Label>
          <Input
            type="date"
            value={batchDate}
            onChange={(e) => setBatchDate(e.target.value)}
            disabled={disabled}
            className="h-8 text-xs w-[155px] min-w-[155px] bg-background px-2.5 pr-1.5"
          />
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || !batchDate}
          onClick={handleApplyBatchDate}
          className="h-8 text-xs text-emerald-700 border-emerald-300 hover:bg-emerald-50 gap-1 font-medium"
        >
          <Check className="h-3 w-3" />
          Aplicar a Todos
        </Button>

        {scheduleRows.length > 1 && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled || !batchDate}
            onClick={handleDistributeConsecutiveDays}
            className="h-8 text-xs text-slate-700 border-slate-300 hover:bg-slate-50 gap-1 font-medium"
            title="Distribui os talhões em dias consecutivos (+1 dia a cada talhão)"
          >
            <Sparkles className="h-3 w-3 text-emerald-600" />
            Distribuir (+1 dia por talhão)
          </Button>
        )}
      </div>

      {/* Lista das Linhas por Talhão */}
      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
        {scheduleRows.map((row, idx) => (
          <div
            key={row.id || idx}
            className="p-2 bg-white rounded-lg border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs shadow-2xs"
          >
            {/* Nome do Talhão e Área */}
            <div className="sm:col-span-4 min-w-0">
              <div className="flex items-center gap-1.5 font-bold text-slate-900 truncate">
                <MapPin className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                <span className="truncate">{row.plotName}</span>
              </div>
              <div className="text-[10px] text-muted-foreground mt-0.5">
                Área: <strong>{formatArea(row.areaHa)}</strong>
              </div>
            </div>

            {/* Data Prevista de Execução */}
            <div className="sm:col-span-4">
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-muted-foreground shrink-0 font-medium">Data:</span>
                <Input
                  type="date"
                  value={row.scheduledDate}
                  onChange={(e) => handleUpdateRowDate(idx, e.target.value)}
                  disabled={disabled}
                  className="h-8 text-xs bg-background px-2.5 min-w-[145px] font-medium"
                />
              </div>
            </div>

            {/* Descrição / Etapa */}
            <div className="sm:col-span-4">
              <Input
                placeholder="Etapa / Obs..."
                value={row.description}
                onChange={(e) => handleUpdateRowDesc(idx, e.target.value)}
                disabled={disabled}
                className="h-7 text-xs bg-background px-2 text-slate-700"
              />
            </div>
          </div>
        ))}
      </div>
    </Card>
  );
};
