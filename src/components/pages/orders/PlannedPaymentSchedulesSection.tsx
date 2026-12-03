import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { DollarSign, Plus, Trash2, CheckCircle2, AlertTriangle, Calendar, Sparkles } from 'lucide-react';
import { OrderPaymentSchedule } from '@/hooks/useOrders';
import { getLocalDateISO } from '@/lib/utils';

type PaymentPlanMode = 'avista' | '2x' | '3x' | 'entrada_30' | 'personalizado';

interface PlannedPaymentSchedulesSectionProps {
  totalValue: number;
  serviceName?: string;
  defaultDueDate?: string;
  paymentSchedules: OrderPaymentSchedule[];
  onPaymentSchedulesChange: (schedules: OrderPaymentSchedule[]) => void;
  disabled?: boolean;
}

const addDaysISO = (baseIso: string, days: number): string => {
  const d = new Date(`${baseIso}T12:00:00`);
  if (isNaN(d.getTime())) return getLocalDateISO();
  d.setDate(d.getDate() + days);
  return d.toISOString().split('T')[0];
};

const formatBRL = (val: number) =>
  new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(val || 0);

const formatCurrencyInput = (val: number) =>
  (Number(val) || 0).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const parseCurrencyMask = (raw: string): number => {
  const digits = raw.replace(/\D/g, '');
  if (!digits) return 0;
  return parseInt(digits, 10) / 100;
};

const generateInstallments = (
  mode: PaymentPlanMode,
  total: number,
  firstDate: string
): OrderPaymentSchedule[] => {
  const safeTotal = Math.max(0, Math.round((Number(total) || 0) * 100) / 100);
  const count = mode === 'avista' ? 1 : mode === '3x' ? 3 : 2;
  const baseAmt = Math.floor((safeTotal / count) * 100) / 100;
  const remainder = Math.round((safeTotal - baseAmt * count) * 100) / 100;

  const list: OrderPaymentSchedule[] = [];
  for (let i = 0; i < count; i++) {
    const dueDate =
      mode === 'entrada_30'
        ? i === 0
          ? firstDate
          : addDaysISO(firstDate, 30)
        : addDaysISO(firstDate, i * 30);

    const amount = i === 0 ? Math.round((baseAmt + remainder) * 100) / 100 : baseAmt;
    const description =
      mode === 'avista'
        ? 'Pagamento À Vista'
        : mode === 'entrada_30'
        ? i === 0
          ? 'Entrada (1ª Parcela)'
          : 'Saldo 30 dias (2ª Parcela)'
        : `${i + 1}ª Parcela (${i + 1}/${count})`;

    list.push({
      id: `pay-planned-${Date.now()}-${i + 1}`,
      installmentNumber: i + 1,
      totalInstallments: count,
      cycleYear: 1,
      description,
      dueDate,
      amount,
      status: 'Pendente',
    });
  }
  return list;
};

export const PlannedPaymentSchedulesSection: React.FC<PlannedPaymentSchedulesSectionProps> = ({
  totalValue,
  defaultDueDate,
  paymentSchedules = [],
  onPaymentSchedulesChange,
  disabled = false,
}) => {
  const [planMode, setPlanMode] = useState<PaymentPlanMode>(() => {
    if (Array.isArray(paymentSchedules) && paymentSchedules.length > 0) {
      if (paymentSchedules.length === 1) return 'avista';
      if (paymentSchedules.length === 2) return '2x';
      if (paymentSchedules.length === 3) return '3x';
      return 'personalizado';
    }
    return 'avista';
  });

  const [firstDueDate, setFirstDueDate] = useState<string>(() => {
    if (Array.isArray(paymentSchedules) && paymentSchedules.length > 0 && paymentSchedules[0]?.dueDate) {
      const raw = String(paymentSchedules[0].dueDate);
      return raw.includes('T') ? raw.split('T')[0] : raw;
    }
    return defaultDueDate || addDaysISO(getLocalDateISO(), 30);
  });

  // Sincroniza automaticamente o 1º vencimento quando o usuário altera "Vencimento do serviço" no cálculo
  const lastDefaultDueDateRef = useRef<string | undefined>(defaultDueDate);
  useEffect(() => {
    if (defaultDueDate && defaultDueDate !== lastDefaultDueDateRef.current) {
      lastDefaultDueDateRef.current = defaultDueDate;
      setFirstDueDate(defaultDueDate);
      // Ao alterar o vencimento do serviço (que recalcula os juros do pedido), resincroniza o cronograma se não estiver travado em modo personalizado
      if (planMode !== 'personalizado') {
        setIsCustomized(false);
      }
    }
  }, [defaultDueDate, planMode]);

  const [isCustomized, setIsCustomized] = useState<boolean>(
    Boolean(Array.isArray(paymentSchedules) && paymentSchedules.length > 0)
  );

  const [items, setItems] = useState<OrderPaymentSchedule[]>(() =>
    Array.isArray(paymentSchedules) && paymentSchedules.length > 0
      ? paymentSchedules.map((p, idx, arr) => ({
          ...p,
          id: p.id || `pay-init-${idx + 1}`,
          dueDate: typeof p.dueDate === 'string' && p.dueDate.includes('T') ? p.dueDate.split('T')[0] : p.dueDate || addDaysISO(getLocalDateISO(), 30),
          amount: Number(p.amount) || 0,
          installmentNumber: p.installmentNumber || idx + 1,
          totalInstallments: p.totalInstallments || arr.length,
          description: p.description || `${idx + 1}ª Parcela`,
          status: p.status || 'Pendente',
        }))
      : []
  );

  const onChangeRef = useRef(onPaymentSchedulesChange);
  useEffect(() => {
    onChangeRef.current = onPaymentSchedulesChange;
  }, [onPaymentSchedulesChange]);

  const lastEmittedJsonRef = useRef<string>('');

  const emit = (nextItems: OrderPaymentSchedule[]) => {
    const normalized = nextItems.map((item, idx, arr) => ({
      ...item,
      installmentNumber: idx + 1,
      totalInstallments: arr.length,
    }));
    setItems(normalized);
    const json = JSON.stringify(normalized);
    if (lastEmittedJsonRef.current !== json) {
      lastEmittedJsonRef.current = json;
      onChangeRef.current(normalized);
    }
  };

  // Sincroniza quando paymentSchedules é limpo externamente (ex.: troca de tipo do pedido)
  useEffect(() => {
    if (Array.isArray(paymentSchedules) && paymentSchedules.length === 0 && items.length > 0 && totalValue <= 0) {
      setIsCustomized(false);
      setItems([]);
      lastEmittedJsonRef.current = '';
    }
  }, [paymentSchedules, items.length, totalValue]);

  // Auto-gera ou atualiza valores das parcelas quando o totalValue, modo ou 1º vencimento muda (se não customizado manualmente)
  useEffect(() => {
    if (totalValue <= 0) {
      if (!isCustomized && items.length > 0) {
        emit([]);
      }
      return;
    }
    if (isCustomized && items.length > 0) return;

    const modeToUse: PaymentPlanMode = planMode === 'personalizado' ? 'avista' : planMode;
    const generated = generateInstallments(modeToUse, totalValue, firstDueDate);
    emit(generated);
  }, [totalValue, planMode, firstDueDate, isCustomized]);

  const handleModeChange = (mode: PaymentPlanMode) => {
    setPlanMode(mode);
    if (mode === 'personalizado') {
      setIsCustomized(true);
      if (items.length === 0 && totalValue > 0) {
        emit(generateInstallments('avista', totalValue, firstDueDate));
      }
      return;
    }
    setIsCustomized(false);
    if (totalValue > 0) {
      emit(generateInstallments(mode, totalValue, firstDueDate));
    }
  };

  const handleFirstDateChange = (newDate: string) => {
    setFirstDueDate(newDate);
    if (!isCustomized && totalValue > 0 && newDate) {
      const modeToUse: PaymentPlanMode = planMode === 'personalizado' ? 'avista' : planMode;
      emit(generateInstallments(modeToUse, totalValue, newDate));
    }
  };

  const handleUpdateField = (
    idx: number,
    field: 'dueDate' | 'amount' | 'description',
    value: string | number
  ) => {
    setIsCustomized(true);
    setPlanMode('personalizado');
    const next = items.map((item, i) =>
      i === idx ? { ...item, [field]: field === 'amount' ? Number(value) || 0 : value } : item
    );
    emit(next);
  };

  const handleAddInstallment = () => {
    setIsCustomized(true);
    setPlanMode('personalizado');
    const lastDate = items.length > 0 ? items[items.length - 1].dueDate : firstDueDate;
    const nextDue = addDaysISO(lastDate || getLocalDateISO(), 30);
    const currentSum = items.reduce((s, i) => s + (Number(i.amount) || 0), 0);
    const diff = Math.max(0, Math.round((totalValue - currentSum) * 100) / 100);
    const nextItem: OrderPaymentSchedule = {
      id: `pay-planned-${Date.now()}-${items.length + 1}`,
      installmentNumber: items.length + 1,
      totalInstallments: items.length + 1,
      cycleYear: 1,
      description: `${items.length + 1}ª Parcela`,
      dueDate: nextDue,
      amount: diff,
      status: 'Pendente',
    };
    emit([...items, nextItem]);
  };

  const handleRemoveInstallment = (idx: number) => {
    if (items.length <= 1) return;
    setIsCustomized(true);
    setPlanMode('personalizado');
    emit(items.filter((_, i) => i !== idx));
  };

  const handleDistributeEqually = () => {
    if (items.length === 0 || totalValue <= 0) return;
    const count = items.length;
    const safeTotal = Math.round(totalValue * 100) / 100;
    const baseAmt = Math.floor((safeTotal / count) * 100) / 100;
    const remainder = Math.round((safeTotal - baseAmt * count) * 100) / 100;
    const next = items.map((item, idx) => ({
      ...item,
      amount: idx === 0 ? Math.round((baseAmt + remainder) * 100) / 100 : baseAmt,
    }));
    emit(next);
  };

  const sumScheduled = useMemo(
    () => Math.round(items.reduce((acc, p) => acc + (Number(p.amount) || 0), 0) * 100) / 100,
    [items]
  );

  const diffTotal = Math.round((sumScheduled - totalValue) * 100) / 100;
  const isBalanced = Math.abs(diffTotal) < 0.05;

  if (totalValue <= 0 && items.length === 0) {
    return null;
  }

  return (
    <Card className="border border-blue-200 bg-blue-50/30 p-3.5 space-y-3 rounded-xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-blue-200/70 pb-2">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded bg-blue-100 text-blue-700">
            <DollarSign className="h-4 w-4" />
          </div>
          <div>
            <h4 className="font-bold text-xs sm:text-sm text-foreground flex items-center gap-1.5 flex-wrap">
              <span>Agenda de Pagamento Prevista</span>
              <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] py-0">
                {items.length} {items.length === 1 ? 'parcela' : 'parcelas'}
              </Badge>
              {defaultDueDate && firstDueDate === defaultDueDate && (
                <Badge variant="outline" className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px] py-0">
                  Sincronizado c/ Vencimento do Serviço
                </Badge>
              )}
            </h4>
            <p className="text-[11px] text-muted-foreground">
              Defina as datas prévias de vencimento e parcelas. O pedido já nasce integrado ao Financeiro.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <Select
            value={planMode}
            onValueChange={(v) => handleModeChange(v as PaymentPlanMode)}
            disabled={disabled}
          >
            <SelectTrigger className="h-7 w-[170px] text-xs bg-white border-blue-200">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="avista">À Vista (1x)</SelectItem>
              <SelectItem value="2x">Parcelado 2x (30/60d)</SelectItem>
              <SelectItem value="3x">Parcelado 3x (30/60/90d)</SelectItem>
              <SelectItem value="entrada_30">Entrada + 30 dias</SelectItem>
              <SelectItem value="personalizado">Personalizado</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Controles rápidos */}
      <div className="flex items-center justify-between flex-wrap gap-2 p-2 bg-white rounded-lg border border-blue-100 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Calendar className="h-3.5 w-3.5 text-blue-600" />
          <Label className="text-[11px] font-semibold text-slate-700">1º Vencimento:</Label>
          <Input
            type="date"
            value={firstDueDate}
            onChange={(e) => handleFirstDateChange(e.target.value)}
            disabled={disabled}
            className="h-8 text-xs w-[148px] min-w-[148px] bg-background px-2.5"
          />
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          {items.length > 1 && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={disabled || totalValue <= 0}
              onClick={handleDistributeEqually}
              className="h-7 text-xs text-blue-700 border-blue-200 hover:bg-blue-50 gap-1"
            >
              <Sparkles className="h-3 w-3" />
              Distribuir Igualmente
            </Button>
          )}
          <Button
            type="button"
            variant="outline"
            size="sm"
            disabled={disabled}
            onClick={handleAddInstallment}
            className="h-7 text-xs border-dashed gap-1"
          >
            <Plus className="h-3 w-3" />
            Parcela
          </Button>
        </div>
      </div>

      {/* Lista de parcelas */}
      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
        {items.map((item, idx) => (
          <div
            key={item.id || idx}
            className="p-2 bg-white rounded-lg border border-slate-200/80 grid grid-cols-1 sm:grid-cols-12 gap-2 items-center text-xs"
          >
            <div className="sm:col-span-4">
              <Input
                value={item.description}
                onChange={(e) => handleUpdateField(idx, 'description', e.target.value)}
                disabled={disabled}
                placeholder={`${idx + 1}ª Parcela`}
                className="h-7 text-xs bg-background px-2 font-medium"
              />
            </div>

            <div className="sm:col-span-4 flex items-center gap-1">
              <span className="text-[11px] text-muted-foreground shrink-0">Venc.:</span>
              <Input
                type="date"
                value={item.dueDate}
                onChange={(e) => handleUpdateField(idx, 'dueDate', e.target.value)}
                disabled={disabled}
                className="h-8 text-xs bg-background px-2.5 min-w-[145px] font-medium"
              />
            </div>

            <div className="sm:col-span-3">
              <div className="flex items-center rounded-md border border-input bg-white overflow-hidden focus-within:ring-1 focus-within:ring-blue-500 h-7">
                <span className="px-1.5 text-[11px] font-semibold text-muted-foreground bg-muted/30 border-r border-input select-none">
                  R$
                </span>
                <Input
                  type="text"
                  inputMode="numeric"
                  value={formatCurrencyInput(item.amount)}
                  onFocus={(e) => e.target.select()}
                  onChange={(e) => handleUpdateField(idx, 'amount', parseCurrencyMask(e.target.value))}
                  disabled={disabled}
                  className="h-7 border-0 bg-transparent px-1.5 text-xs font-semibold text-right tabular-nums focus-visible:ring-0 shadow-none w-full"
                />
              </div>
            </div>

            <div className="sm:col-span-1 flex justify-end">
              {items.length > 1 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={disabled}
                  onClick={() => handleRemoveInstallment(idx)}
                  className="h-7 w-7 p-0 text-muted-foreground hover:text-destructive"
                  title="Remover parcela"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Rodapé de conferência */}
      <div className="flex items-center justify-between flex-wrap gap-2 pt-2 border-t border-blue-200/70 text-xs">
        <div className="flex items-center gap-1.5">
          {isBalanced ? (
            <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
              <CheckCircle2 className="h-3.5 w-3.5" />
              Soma das parcelas fecha 100% ({formatBRL(sumScheduled)})
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-amber-700 font-semibold">
              <AlertTriangle className="h-3.5 w-3.5" />
              Soma: {formatBRL(sumScheduled)} (Diferença: {diffTotal > 0 ? '+' : ''}
              {formatBRL(diffTotal)})
            </span>
          )}
        </div>
        {!isBalanced && totalValue > 0 && (
          <Button
            type="button"
            variant="link"
            size="sm"
            disabled={disabled}
            onClick={handleDistributeEqually}
            className="h-auto p-0 text-xs text-blue-700 font-semibold"
          >
            Ajustar parcelas ao total ({formatBRL(totalValue)})
          </Button>
        )}
      </div>
    </Card>
  );
};
