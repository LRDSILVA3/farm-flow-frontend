import React, { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DecimalInput } from '@/components/ui/decimal-input';
import { resolveOrderServiceKind, SAMPLING_SERVICE_KINDS } from '@/constants/orderServiceTypes';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Order, OrderExecutionSplit, OrderPlotExecution } from '@/hooks/useOrders';
import { Play, CheckCircle2, History, Users, Wrench, X, FlaskConical, Tractor, Plus, Trash2, MapPin, AlertCircle } from 'lucide-react';
import { api } from '@/services/api';

interface OrderExecutionDialogProps {
  order: Order | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRecordExecution: (orderId: string, execution: {
    areaExecuted: number;
    samplesExecuted?: number;
    samplesTotal?: number;
    splits?: OrderExecutionSplit[];
    plotExecutions?: OrderPlotExecution[];
    appliedProducts?: Array<{ id?: string; name: string; quantity?: number; unit?: string }>;
    notes?: string;
    collaboratorName?: string;
    collaborators?: string[];
    equipmentNames?: string[];
  }) => Promise<void>;
}

const DEFAULT_ATV_PRODUCTS = [
  'Calcário Dolomítico',
  'Calcário Calcítico',
  'Gesso Agrícola',
  'Cama de Frango',
  'Pó de Rocha',
  'KCl (Cloreto de Potássio)',
  'Superfosfato Simples (SSP)',
  'Ureia Agrícola 46% N',
  'Adjuvante Espalhante Adesivo',
  'Biológico Trichoderma Harzianum',
  'Outro',
];

export const OrderExecutionDialog: React.FC<OrderExecutionDialogProps> = ({
  order,
  open,
  onOpenChange,
  onRecordExecution,
}) => {
  const [executionType, setExecutionType] = useState<'total' | 'partial'>('total');
  const [partialArea, setPartialArea] = useState<string>('');
  const [stepSamples, setStepSamples] = useState<string>('');
  const [selectedCollaborators, setSelectedCollaborators] = useState<string[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<string[]>([]);
  const [notes, setNotes] = useState<string>('');
  const [submitting, setSubmitting] = useState(false);

  // Rateios específicos de operador, máquina e produto (Pilar 3: ATV e Aplicações)
  const [splits, setSplits] = useState<OrderExecutionSplit[]>([]);
  const [splitOperator, setSplitOperator] = useState<string>('');
  const [splitEquipment, setSplitEquipment] = useState<string>('');
  const [splitProduct, setSplitProduct] = useState<string>('');
  const [splitPlot, setSplitPlot] = useState<string>('');
  const [splitQuantity, setSplitQuantity] = useState<string>('');
  const [splitUnit, setSplitUnit] = useState<string>('Ton');
  const [splitArea, setSplitArea] = useState<string>('');

  // Controle de execução individual por talhão (para pedidos com múltiplos talhões)
  const [plotEntries, setPlotEntries] = useState<
    Record<string, { selected: boolean; areaExecuted: string; samplesExecuted: string }>
  >({});

  const [collaboratorsList, setCollaboratorsList] = useState<{ id: string; name: string; role?: string }[]>([]);
  const [equipmentList, setEquipmentList] = useState<{ id: string; name: string; type?: string }[]>([]);
  const [farmsList, setFarmsList] = useState<any[]>([]);

  useEffect(() => {
    if (open) {
      fetchOptions();
      // Reseta formulário ao abrir
      setSplits([]);
      setPlotEntries({});
      setSplitQuantity('');
      setSplitArea('');
      setNotes('');
      setStepSamples('');
      setPartialArea('');
      setSelectedCollaborators([]);
      setSelectedEquipment([]);
      setExecutionType('total');
    }
  }, [open, order]);

  const fetchOptions = async () => {
    try {
      const [collabs, equips, farms] = await Promise.all([
        api.get<any[]>('/collaborators').catch(() => []),
        api.get<any[]>('/equipment').catch(() => []),
        api.get<any[]>('/farms').catch(() => [])
      ]);
      if (Array.isArray(collabs)) setCollaboratorsList(collabs);
      if (Array.isArray(equips)) setEquipmentList(equips);
      if (Array.isArray(farms)) setFarmsList(farms);
    } catch {}
  };

  // Identificação do Tipo de Serviço
  const serviceCombined = useMemo(() => {
    if (!order) return '';
    return `${order.serviceName || ''} ${order.type || ''} ${order.serviceGroup || ''}`.toLowerCase();
  }, [order]);

  const isSamplingService = useMemo(() => {
    return SAMPLING_SERVICE_KINDS.has(
      resolveOrderServiceKind(order?.type, order?.serviceName)
    );
  }, [order?.type, order?.serviceName]);

  const isApplicationService = useMemo(() => {
    if (!order) return false;
    const name = (order.serviceName || order.type || '').toLowerCase();
    const group = (order.serviceGroup || '').toLowerCase();
    const combined = `${name} ${group}`;

    // Serviços que NÃO possuem aplicação de insumos/produtos:
    if (
      combined.includes('amostragem') ||
      combined.includes('amostr') ||
      combined.includes('conferência') ||
      combined.includes('conferencia') ||
      combined.includes('compactação') ||
      combined.includes('compactacao') ||
      combined.includes('mapeamento') ||
      combined.includes('foliar') ||
      combined.includes('equaliza')
    ) {
      return false;
    }

    // Serviços de aplicação de produtos (ATV, Pulverização, Insumos):
    return (
      combined.includes('atv') ||
      combined.includes('pulveriz') ||
      combined.includes('biol') ||
      combined.includes('aplicação atv') ||
      combined.includes('aplicacao atv') ||
      order?.type === 'Produto' ||
      (Array.isArray(order?.productsData) &&
        order.productsData.some(
          (p: any) => p.produto || (p.unit && ['Ton', 'Kg', 'L', 'L/ha', 'Kg/ha', 'sc'].includes(p.unit))
        ))
    );
  }, [order]);

  // Total e Saldo de Análises Contratadas (Pilar 2)
  const totalSamples = useMemo(() => {
    if (!order) return 0;
    if (typeof order.totalSamples === 'number' && order.totalSamples > 0) {
      return order.totalSamples;
    }
    if (!Array.isArray(order.productsData) || order.productsData.length === 0) {
      return 0;
    }
    const analysisKeys = [
      'analises_completa',
      'analises_macro',
      'analises_macro_prem',
      'analises_20_40',
      'analise_fisica',
      'analise_foliar',
      'pontos',
      'analises_inclusas'
    ];
    const match = order.productsData.filter(
      (p: any) =>
        analysisKeys.includes(p.id) ||
        p.unit === 'PTOS' ||
        (p.name && /análise|analise|ponto/i.test(p.name))
    );
    if (match.length === 0) return 0;
    return match.reduce((sum: number, p: any) => sum + (Number(p.quantity) || 0), 0);
  }, [order]);

  const executedSamples = useMemo(() => {
    if (!order) return 0;
    if (typeof order.executedSamples === 'number' && order.executedSamples > 0) {
      return order.executedSamples;
    }
    return (order.executions || []).reduce(
      (sum, e) => sum + (Number(e.samplesExecuted) || 0),
      0
    );
  }, [order]);

  const remainingSamples = Math.max(0, totalSamples - executedSamples);
  const percentSamples = totalSamples > 0 ? (executedSamples / totalSamples) * 100 : 0;

  // Produtos disponíveis no pedido para rateio de ATV/Aplicação
  const availableOrderProducts = useMemo(() => {
    if (!order) return [];
    const found: string[] = [];
    if (Array.isArray(order.productsData)) {
      order.productsData.forEach((p: any) => {
        if (p.produto && typeof p.produto === 'string') {
          found.push(p.produto);
        } else if (
          p.name &&
          !p.name.toLowerCase().includes('serviço') &&
          !p.name.toLowerCase().includes('análise') &&
          !p.name.toLowerCase().includes('analise') &&
          !p.name.toLowerCase().includes('coleta') &&
          !p.id?.startsWith('servico_') &&
          p.unit !== 'ALQ' &&
          p.unit !== 'PTOS'
        ) {
          found.push(p.name);
        }
      });
    }

    if (found.length === 0) {
      // Se for serviço de ATV e nenhum produto foi cadastrado explicitamente, oferece a lista padrão
      const sName = (order.serviceName || order.type || '').toLowerCase();
      if (sName.includes('atv')) {
        return DEFAULT_ATV_PRODUCTS;
      }
      return [];
    }

    return Array.from(new Set(found));
  }, [order]);

  // Talhões disponíveis no pedido ou na fazenda
  const availablePlots = useMemo(() => {
    if (!order) return [];
    const list: Array<{ id: string; name: string; area?: number }> = [];

    // 1. Plots cadastrados diretamente na ordem
    if (Array.isArray(order.plots) && order.plots.length > 0) {
      order.plots.forEach((p: any, idx: number) => {
        const pName = typeof p === 'string' ? p.trim() : (p?.name ? String(p.name).trim() : '');
        if (pName && !list.some(existing => existing.name.toLowerCase() === pName.toLowerCase())) {
          list.push({
            id: typeof p === 'string' ? `order-plot-${idx}` : (p.id || `order-plot-${idx}`),
            name: pName,
            area: typeof p === 'object' && p.area ? Number(p.area) : undefined,
          });
        }
      });
    }

    // 2. Plots da fazenda vinculada ao pedido
    const farmId = order.farmId || order.farm_id || (order.farm as any)?.id;
    const farmName = (order.farm as any)?.name || (order as any).farm_name;
    const farm = farmsList.find(
      (f: any) => (farmId && f.id === farmId) || (farmName && f.name?.toLowerCase() === farmName?.toLowerCase())
    );

    if (farm && Array.isArray(farm.plots)) {
      farm.plots.forEach((p: any) => {
        if (p && p.name && !list.some((existing) => existing.name.toLowerCase() === p.name.toLowerCase())) {
          list.push({ id: p.id, name: p.name, area: p.area ? Number(p.area) : undefined });
        }
      });
    }

    if (list.length === 0) {
      list.push({ id: 'area-geral', name: 'Área Geral da Fazenda' });
    }

    return list;
  }, [order, farmsList]);

  // Inicializa selects de rateio
  useEffect(() => {
    if (collaboratorsList.length > 0 && !splitOperator) {
      setSplitOperator(collaboratorsList[0].name);
    }
    if (equipmentList.length > 0 && !splitEquipment) {
      setSplitEquipment(equipmentList[0].name);
    }
    if (availableOrderProducts.length > 0 && !splitProduct) {
      setSplitProduct(availableOrderProducts[0]);
    }
    if (availablePlots.length > 0 && !splitPlot) {
      setSplitPlot(availablePlots[0].name);
    }
  }, [collaboratorsList, equipmentList, availableOrderProducts, availablePlots, splitOperator, splitEquipment, splitProduct, splitPlot]);

  // Progresso acumulado por talhão (calculado a partir das execuções anteriores)
  const plotProgressMap = useMemo(() => {
    const map: Record<string, { executedHa: number; executedSamples: number }> = {};
    if (!order || !Array.isArray(order.executions)) return map;

    order.executions.forEach((ex: any) => {
      if (Array.isArray(ex.plotExecutions) && ex.plotExecutions.length > 0) {
        ex.plotExecutions.forEach((pe: any) => {
          const key = (pe.plotName || '').toLowerCase();
          if (!key) return;
          if (!map[key]) map[key] = { executedHa: 0, executedSamples: 0 };
          map[key].executedHa += Number(pe.areaExecuted) || 0;
          map[key].executedSamples += Number(pe.samplesExecuted) || 0;
        });
      } else if (Array.isArray(ex.splits) && ex.splits.length > 0) {
        ex.splits.forEach((s: any) => {
          const key = (s.plotName || '').toLowerCase();
          if (!key) return;
          if (!map[key]) map[key] = { executedHa: 0, executedSamples: 0 };
          map[key].executedHa += Number(s.areaHa) || 0;
        });
      }
    });

    return map;
  }, [order]);

  // Subtotais de rateio por produto (Hook declarado no topo para respeitar as regras do React)
  const splitProductTotals = useMemo(() => {
    const map = new Map<string, { totalQty: number; unit: string; totalArea: number }>();
    splits.forEach(s => {
      const prod = s.productName || 'Produto';
      const cur = map.get(prod) || { totalQty: 0, unit: s.unit || 'Ton', totalArea: 0 };
      cur.totalQty += s.quantity || 0;
      cur.totalArea += s.areaHa || 0;
      map.set(prod, cur);
    });
    return Array.from(map.entries());
  }, [splits]);

  if (!order) return null;

  const totalArea = parseFloat(order.area) || 0;
  const executedArea = order.executedArea || 0;
  const remainingArea = Math.max(0, totalArea - executedArea);
  const percentExecuted = totalArea > 0 ? (executedArea / totalArea) * 100 : 0;

  const syncTotalsFromPlots = (
    nextEntries: Record<string, { selected: boolean; areaExecuted: string; samplesExecuted: string }>
  ) => {
    let sumArea = 0;
    let sumSamples = 0;
    let anySelected = false;

    Object.values(nextEntries).forEach((entry) => {
      if (entry.selected) {
        anySelected = true;
        sumArea += parseFloat(entry.areaExecuted) || 0;
        sumSamples += parseInt(entry.samplesExecuted, 10) || 0;
      }
    });

    if (anySelected) {
      setExecutionType('partial');
      setPartialArea(sumArea > 0 ? sumArea.toFixed(2) : '');
      if (totalSamples > 0) {
        setStepSamples(sumSamples > 0 ? String(sumSamples) : '');
      }
    } else {
      setPartialArea('');
      setStepSamples('');
    }
  };

  const handleTogglePlot = (plot: { id: string; name: string; area?: number }, checked: boolean) => {
    const progress = plotProgressMap[plot.name.toLowerCase()] || { executedHa: 0, executedSamples: 0 };
    const plotTotal = plot.area || 0;
    const plotRem = plotTotal > 0 ? Math.max(0, plotTotal - progress.executedHa) : 0;

    setPlotEntries((prev) => {
      const next = {
        ...prev,
        [plot.id]: checked
          ? {
              selected: true,
              areaExecuted: plotRem > 0 ? plotRem.toFixed(2) : '',
              samplesExecuted: prev[plot.id]?.samplesExecuted || '',
            }
          : { selected: false, areaExecuted: '', samplesExecuted: '' },
      };
      syncTotalsFromPlots(next);
      return next;
    });
  };

  const handlePlotFieldChange = (
    plotId: string,
    field: 'areaExecuted' | 'samplesExecuted',
    value: string
  ) => {
    setPlotEntries((prev) => {
      const current = prev[plotId] || { selected: true, areaExecuted: '', samplesExecuted: '' };
      const next = {
        ...prev,
        [plotId]: {
          ...current,
          selected: true,
          [field]: value,
        },
      };
      syncTotalsFromPlots(next);
      return next;
    });
  };

  const handleSelectAllPendingPlots = () => {
    const next: Record<string, { selected: boolean; areaExecuted: string; samplesExecuted: string }> = {};
    availablePlots.forEach((plot) => {
      const progress = plotProgressMap[plot.name.toLowerCase()] || { executedHa: 0, executedSamples: 0 };
      const plotTotal = plot.area || 0;
      const plotRem = plotTotal > 0 ? Math.max(0, plotTotal - progress.executedHa) : 0;
      if (plotTotal === 0 || plotRem > 0.01) {
        next[plot.id] = {
          selected: true,
          areaExecuted: plotRem > 0 ? plotRem.toFixed(2) : '',
          samplesExecuted: plotEntries[plot.id]?.samplesExecuted || '',
        };
      }
    });
    setPlotEntries(next);
    syncTotalsFromPlots(next);
  };

  const toggleCollaborator = (name: string) => {
    setSelectedCollaborators(prev =>
      prev.includes(name) ? prev.filter(c => c !== name) : [...prev, name]
    );
  };

  const toggleEquipment = (name: string) => {
    setSelectedEquipment(prev =>
      prev.includes(name) ? prev.filter(e => e !== name) : [...prev, name]
    );
  };

  // Adiciona linha de rateio do ATV (Operador + Máquina + Produto + Talhão + Qtd + Área)
  const handleAddSplit = () => {
    const areaNum = parseFloat(splitArea) || 0;
    const qtdNum = parseFloat(splitQuantity) || 0;

    if (!splitOperator || !splitProduct || (areaNum <= 0 && qtdNum <= 0)) {
      return;
    }

    const newSplit: OrderExecutionSplit = {
      id: String(Date.now()),
      collaboratorName: splitOperator,
      equipmentName: splitEquipment || 'Quadriciclo ATV',
      productName: splitProduct,
      plotName: splitPlot || undefined,
      quantity: qtdNum > 0 ? qtdNum : undefined,
      unit: splitUnit,
      areaHa: areaNum,
    };

    const nextSplits = [...splits, newSplit];
    setSplits(nextSplits);

    // Soma as áreas dos splits para preencher a área parcial automaticamente
    const totalSplitsArea = nextSplits.reduce((acc, s) => acc + (s.areaHa || 0), 0);
    if (totalSplitsArea > 0) {
      setPartialArea(totalSplitsArea.toFixed(2));
      setExecutionType('partial');
    }

    // Mantém colaboradores e equipamentos da equipe marcados
    if (!selectedCollaborators.includes(splitOperator)) {
      setSelectedCollaborators(prev => [...prev, splitOperator]);
    }
    if (splitEquipment && !selectedEquipment.includes(splitEquipment)) {
      setSelectedEquipment(prev => [...prev, splitEquipment]);
    }

    // Limpa campos para a próxima linha
    setSplitQuantity('');
    setSplitArea('');
  };

  const handleRemoveSplit = (splitId: string) => {
    const nextSplits = splits.filter(s => s.id !== splitId);
    setSplits(nextSplits);
    const totalSplitsArea = nextSplits.reduce((acc, s) => acc + (s.areaHa || 0), 0);
    if (totalSplitsArea > 0) {
      setPartialArea(totalSplitsArea.toFixed(2));
    }
  };

  const handleConfirm = async () => {
    if (order.status === 'Pendente') return;
    let areaToExecute = 0;
    if (executionType === 'total') {
      areaToExecute = remainingArea;
    } else {
      areaToExecute = parseFloat(partialArea) || 0;
    }

    if (areaToExecute <= 0) return;

    // Análises realizadas nesta etapa
    let samplesToExecute: number | undefined = undefined;
    if (totalSamples > 0) {
      if (executionType === 'total') {
        samplesToExecute = remainingSamples;
      } else {
        const val = parseInt(stepSamples, 10);
        samplesToExecute = !isNaN(val) && val > 0 ? val : undefined;
      }
    }

    // Monta o detalhamento de execução por talhão
    let plotExecutions: OrderPlotExecution[] = [];
    if (executionType === 'total') {
      plotExecutions = availablePlots
        .map((plot) => {
          const progress = plotProgressMap[plot.name.toLowerCase()] || { executedHa: 0, executedSamples: 0 };
          const plotTotal = plot.area || 0;
          const plotRem = plotTotal > 0 ? Math.max(0, plotTotal - progress.executedHa) : 0;
          return {
            plotId: plot.id,
            plotName: plot.name,
            areaExecuted: Number(plotRem.toFixed(2)),
          };
        })
        .filter((pe) => pe.areaExecuted > 0);
    } else {
      plotExecutions = availablePlots
        .map((plot) => {
          const entry = plotEntries[plot.id];
          if (!entry || !entry.selected) return null;
          const areaVal = parseFloat(entry.areaExecuted) || 0;
          const sampleVal = parseInt(entry.samplesExecuted, 10) || 0;
          if (areaVal <= 0 && sampleVal <= 0) return null;
          return {
            plotId: plot.id,
            plotName: plot.name,
            areaExecuted: Number(areaVal.toFixed(2)),
            samplesExecuted: sampleVal > 0 ? sampleVal : undefined,
          };
        })
        .filter((pe): pe is OrderPlotExecution => pe !== null);
    }

    setSubmitting(true);
    try {
      await onRecordExecution(order.id, {
        areaExecuted: areaToExecute,
        samplesExecuted: samplesToExecute,
        samplesTotal: totalSamples > 0 ? totalSamples : undefined,
        splits: splits.length > 0 ? splits : undefined,
        plotExecutions: plotExecutions.length > 0 ? plotExecutions : undefined,
        collaborators: selectedCollaborators,
        collaboratorName: selectedCollaborators.join(', ') || undefined,
        equipmentNames: selectedEquipment,
        notes: notes.trim() || undefined,
      });
      onOpenChange(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[92vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-lg font-bold">
            <Play className="h-5 w-5 text-primary" />
            Registrar Execução de Serviço
          </DialogTitle>
          <DialogDescription className="sr-only">
            Registrar apontamento de execução por operador, talhão, análises e produtos
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4 py-2">
          {order.status === 'Pendente' && (
            <div className="p-3 bg-amber-50 border border-amber-200 rounded-md text-amber-900 text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
              <span>
                <strong>Aprovação Pendente:</strong> Este pedido ainda não foi aprovado. Não é permitido registrar execuções em campo enquanto o pedido estiver aguardando aprovação.
              </span>
            </div>
          )}

          {/* Summary Box */}
          <div className="p-3 border rounded-md bg-muted/30 space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Cliente / Fazenda:</span>
              <span className="font-semibold">{order.client?.name || order.clientId} • {order.farm?.name || order.farmId}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Serviço:</span>
              <span className="font-semibold">{order.serviceName || order.type}</span>
            </div>

            {/* Talhões do Pedido (Pilar 1) */}
            {availablePlots.length > 0 && (
              <div className="flex justify-between items-start border-t pt-1.5">
                <span className="text-muted-foreground flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-primary" />
                  Talhões do Pedido:
                </span>
                <div className="flex flex-wrap gap-1 justify-end max-w-[280px]">
                  {availablePlots.map((p: any) => (
                    <Badge key={p.id} variant="secondary" className="text-[10px] py-0 px-1.5 font-normal">
                      {p.name} ({parseFloat(p.area || "0").toFixed(1)} ha)
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {/* Progresso de Área */}
            <div className="border-t pt-1.5 space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Área Contratada:</span>
                <strong>{totalArea.toFixed(1)} ha</strong>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Área Já Executada:</span>
                <strong className="text-primary">{executedArea.toFixed(1)} ha ({percentExecuted.toFixed(1)}%)</strong>
              </div>
              <div className="flex justify-between text-xs">
                <span className="text-muted-foreground">Saldo a Executar:</span>
                <strong className="text-amber-600">{remainingArea.toFixed(1)} ha</strong>
              </div>
              <div className="w-full bg-muted rounded-full h-1.5 mt-1">
                <div
                  className="bg-primary h-1.5 rounded-full transition-all"
                  style={{ width: Math.min(100, percentExecuted) + '%' }}
                />
              </div>
            </div>

            {/* Progresso de Análises / Pontos (Pilar 2) */}
            {totalSamples > 0 && (
              <div className="border-t pt-1.5 space-y-1 bg-emerald-50/50 p-2 rounded border border-emerald-100">
                <div className="flex justify-between items-center text-xs text-emerald-950">
                  <span className="font-semibold flex items-center gap-1">
                    <FlaskConical className="h-3.5 w-3.5 text-emerald-600" />
                    Controle de Análises / Amostras de Solo:
                  </span>
                  <Badge variant="outline" className="bg-emerald-100 text-emerald-800 border-emerald-300 font-bold">
                    {executedSamples} / {totalSamples} Realizadas ({percentSamples.toFixed(0)}%)
                  </Badge>
                </div>
                <div className="flex justify-between text-[11px] text-emerald-800">
                  <span>Saldo Restante a Coletar:</span>
                  <strong>{remainingSamples} análises / pontos</strong>
                </div>
                <div className="w-full bg-emerald-200/50 rounded-full h-1.5 mt-0.5">
                  <div
                    className="bg-emerald-600 h-1.5 rounded-full transition-all"
                    style={{ width: Math.min(100, percentSamples) + '%' }}
                  />
                </div>
              </div>
            )}
          </div>

          {remainingArea <= 0 && (!totalSamples || remainingSamples <= 0) && (
            <div className="p-2.5 bg-purple-50 text-purple-900 border border-purple-200 rounded-md text-xs flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-purple-600 shrink-0" />
              <span>100% da área/amostras contratadas já foram atingidas. Novos registros abaixo serão contabilizados como excedente no fechamento.</span>
            </div>
          )}
          <div className="space-y-4">
              {/* Tipo de Execução */}
              <div className="space-y-2">
                <Label className="font-semibold text-xs">Tipo de Execução nesta Etapa:</Label>
                <RadioGroup
                  value={remainingArea <= 0 && (!totalSamples || remainingSamples <= 0) ? 'partial' : executionType}
                  onValueChange={(v) => setExecutionType(v as 'total' | 'partial')}
                  className="grid grid-cols-2 gap-2"
                >
                  <div className="flex items-center space-x-2 border rounded p-2.5 cursor-pointer hover:bg-muted/20">
                    <RadioGroupItem value="total" id="exec-total" disabled={remainingArea <= 0 && (!totalSamples || remainingSamples <= 0)} />
                    <Label htmlFor="exec-total" className="text-xs cursor-pointer">
                      Executar 100% ({remainingArea.toFixed(1)} ha restantes{totalSamples > 0 ? ` • ${remainingSamples} análises` : ''})
                    </Label>
                  </div>

                  <div className="flex items-center space-x-2 border rounded p-2.5 cursor-pointer hover:bg-muted/20">
                    <RadioGroupItem value="partial" id="exec-partial" />
                    <Label htmlFor="exec-partial" className="text-xs cursor-pointer font-semibold">
                      Execução Parcial / Excedente / Por Talhão
                    </Label>
                  </div>
                </RadioGroup>
              </div>

              {/* Campos de Execução Parcial: Por Talhão + Totais Consolidados */}
              {(executionType === 'partial' || (remainingArea <= 0 && (!totalSamples || remainingSamples <= 0))) && (
                <div className="space-y-3">
                  {/* Apontamento Individual por Talhão */}
                  {availablePlots.length > 0 && (
                    <div className="p-3 border rounded-md bg-blue-50/30 border-blue-200/80 space-y-2.5">
                      <div className="flex items-center justify-between flex-wrap gap-2">
                        <Label className="text-xs font-bold text-blue-950 flex items-center gap-1.5">
                          <MapPin className="h-3.5 w-3.5 text-blue-600" />
                          Informar Execução por Talhão ({availablePlots.length} {availablePlots.length === 1 ? 'talhão' : 'talhões'}):
                        </Label>
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={handleSelectAllPendingPlots}
                          className="h-6 text-[11px] px-2 text-blue-700 hover:bg-blue-100"
                        >
                          Selecionar pendentes
                        </Button>
                      </div>

                      <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                        {availablePlots.map((plot) => {
                          const progress = plotProgressMap[plot.name.toLowerCase()] || {
                            executedHa: 0,
                            executedSamples: 0,
                          };
                          const plotTotal = plot.area || 0;
                          const plotRem = plotTotal > 0 ? Math.max(0, plotTotal - progress.executedHa) : 0;
                          const isPlotDone = plotTotal > 0 && plotRem <= 0.01;
                          const entry = plotEntries[plot.id] || {
                            selected: false,
                            areaExecuted: '',
                            samplesExecuted: '',
                          };

                          return (
                            <div
                              key={plot.id}
                              className={`p-2 rounded border text-xs transition-colors ${
                                entry.selected
                                  ? 'bg-background border-blue-400 shadow-xs'
                                  : isPlotDone
                                  ? 'bg-emerald-50/40 border-emerald-200 opacity-75'
                                  : 'bg-background/70 border-border'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2 min-w-0">
                                  <Checkbox
                                    id={`plot-exec-${plot.id}`}
                                    checked={entry.selected}
                                    onCheckedChange={(checked) => handleTogglePlot(plot, !!checked)}
                                  />
                                  <div className="min-w-0">
                                    <label
                                      htmlFor={`plot-exec-${plot.id}`}
                                      className="font-semibold cursor-pointer block truncate"
                                    >
                                      {plot.name}
                                    </label>
                                    <span className="text-[11px] text-muted-foreground">
                                      {plotTotal > 0 ? (
                                        <>
                                          Total: <strong>{plotTotal.toFixed(1)} ha</strong> • Exec:{' '}
                                          <strong>{progress.executedHa.toFixed(1)} ha</strong> • Restam:{' '}
                                          <strong className={isPlotDone ? 'text-emerald-700' : 'text-amber-700'}>
                                            {plotRem.toFixed(1)} ha
                                          </strong>
                                        </>
                                      ) : (
                                        <>Já executado: {progress.executedHa.toFixed(1)} ha</>
                                      )}
                                    </span>
                                  </div>
                                </div>

                                {isPlotDone && !entry.selected ? (
                                  <Badge variant="outline" className="bg-emerald-100 text-emerald-800 border-emerald-300 text-[10px] self-start sm:self-center">
                                    Concluído
                                  </Badge>
                                ) : (
                                  <div className="flex items-center gap-2 shrink-0">
                                    <div className="w-28">
                                      <DecimalInput
                                        value={entry.areaExecuted}
                                        onValueChange={(_, normalized) =>
                                          handlePlotFieldChange(plot.id, 'areaExecuted', normalized)
                                        }
                                        placeholder={plotRem > 0 ? `${plotRem.toFixed(1)} ha` : 'Área (ha)'}
                                        className="h-8 text-xs"
                                      />
                                    </div>
                                    {totalSamples > 0 && (
                                      <div className="w-20">
                                        <Input
                                          type="number"
                                          min="0"
                                          value={entry.samplesExecuted}
                                          onChange={(e) =>
                                            handlePlotFieldChange(plot.id, 'samplesExecuted', e.target.value)
                                          }
                                          placeholder="Pts"
                                          title="Pontos / Análises neste talhão"
                                          className="h-8 text-xs bg-background"
                                        />
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Totais Consolidados da Etapa (preenchidos automaticamente pelos talhões ou editáveis) */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3 border rounded-md bg-muted/20">
                    <div>
                      <Label htmlFor="partial-area" className="text-xs font-semibold">
                        Área Total Executada nesta Etapa (ha):
                      </Label>
                      <DecimalInput
                        id="partial-area"
                        value={partialArea}
                        onValueChange={(_, normalized) => setPartialArea(normalized)}
                        placeholder={remainingArea > 0 ? `Saldo: ${remainingArea.toFixed(1).replace('.', ',')} ha` : 'Ex: 10,0 ha'}
                      />
                      {parseFloat(partialArea || '0') > remainingArea + 0.001 && (
                        <p className="text-[11px] text-purple-700 font-medium mt-1">
                          ⚠️ Excedente: +{(parseFloat(partialArea) - remainingArea).toFixed(2)} ha além do contratado (calculado no fechamento).
                        </p>
                      )}
                    </div>

                    {totalSamples > 0 && (
                      <div>
                        <Label htmlFor="step-samples" className="text-xs font-semibold text-emerald-800 flex items-center gap-1">
                          <FlaskConical className="h-3 w-3" />
                          Análises / Pontos Realizados (nesta Etapa):
                        </Label>
                        <Input
                          id="step-samples"
                          type="number"
                          min="0"
                          value={stepSamples}
                          onChange={(e) => setStepSamples(e.target.value)}
                          placeholder={`Ex: 3 (Restam ${remainingSamples} de ${totalSamples})`}
                          className="text-xs h-9 bg-background"
                        />
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* PILAR 3: RATEIO ATV & APLICAÇÕES POR OPERADOR, PRODUTO E QUANTIDADE */}
              {isApplicationService && (
                <div className="p-3 border rounded-md bg-amber-50/40 border-amber-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <Label className="text-xs font-bold text-amber-950 uppercase tracking-wide flex items-center gap-1.5">
                      <Tractor className="h-4 w-4 text-amber-600" />
                      Rateio de Aplicação: Operador, Produto e Quantidade
                    </Label>
                    <Badge variant="outline" className="text-[10px] bg-amber-100 text-amber-800 border-amber-300">
                      {splits.length} {splits.length === 1 ? 'linha adicionada' : 'linhas adicionadas'}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    <div>
                      <Label className="text-[11px]">Operador</Label>
                      <Select value={splitOperator} onValueChange={setSplitOperator}>
                        <SelectTrigger className="h-8 text-xs bg-card">
                          <SelectValue placeholder="Operador..." />
                        </SelectTrigger>
                        <SelectContent>
                          {collaboratorsList.map(c => (
                            <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-[11px]">Equipamento</Label>
                      <Select value={splitEquipment} onValueChange={setSplitEquipment}>
                        <SelectTrigger className="h-8 text-xs bg-card">
                          <SelectValue placeholder="Máquina..." />
                        </SelectTrigger>
                        <SelectContent>
                          {equipmentList.map(eq => (
                            <SelectItem key={eq.id} value={eq.name}>{eq.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-[11px]">Produto Aplicado</Label>
                      <Select value={splitProduct} onValueChange={setSplitProduct}>
                        <SelectTrigger className="h-8 text-xs bg-card">
                          <SelectValue placeholder="Produto..." />
                        </SelectTrigger>
                        <SelectContent>
                          {availableOrderProducts.map((p, i) => (
                            <SelectItem key={i} value={p}>{p}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-[11px]">Talhão</Label>
                      <Select value={splitPlot} onValueChange={setSplitPlot}>
                        <SelectTrigger className="h-8 text-xs bg-card">
                          <SelectValue placeholder="Selecione o talhão..." />
                        </SelectTrigger>
                        <SelectContent>
                          {availablePlots.map((p: any) => (
                            <SelectItem key={p.id} value={p.name}>
                              {p.name}{p.area ? ` (${p.area} ha)` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <Label className="text-[11px]">Qtd Aplicada</Label>
                      <div className="flex gap-1">
                        <Input
                          type="number"
                          step="any"
                          placeholder="Ex: 18"
                          value={splitQuantity}
                          onChange={(e) => setSplitQuantity(e.target.value)}
                          className="h-8 text-xs bg-card"
                        />
                        <Select value={splitUnit} onValueChange={setSplitUnit}>
                          <SelectTrigger className="h-8 text-xs w-16 bg-card shrink-0">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="Ton">Ton</SelectItem>
                            <SelectItem value="Kg">Kg</SelectItem>
                            <SelectItem value="L">L</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label className="text-[11px]">Área (ha)</Label>
                      <Input
                        type="number"
                        step="any"
                        placeholder="Ex: 45"
                        value={splitArea}
                        onChange={(e) => setSplitArea(e.target.value)}
                        className="h-8 text-xs bg-card"
                      />
                    </div>
                  </div>

                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddSplit}
                    className="w-full h-8 text-xs bg-amber-100/60 hover:bg-amber-200/80 text-amber-900 border-amber-300 font-medium"
                  >
                    <Plus className="h-3.5 w-3.5 mr-1 text-amber-700" />
                    Adicionar Apontamento deste Operador
                  </Button>

                  {/* Tabela dos Splits Adicionados */}
                  {splits.length > 0 && (
                    <div className="space-y-1.5 pt-1">
                      <div className="border rounded bg-card overflow-hidden">
                        <Table className="text-xs">
                          <TableHeader className="bg-muted/40">
                            <TableRow className="h-7">
                              <TableHead className="py-1 px-2">Operador</TableHead>
                              <TableHead className="py-1 px-2">Máquina</TableHead>
                              <TableHead className="py-1 px-2">Produto</TableHead>
                              <TableHead className="py-1 px-2">Talhão</TableHead>
                              <TableHead className="py-1 px-2">Qtd</TableHead>
                              <TableHead className="py-1 px-2">Área</TableHead>
                              <TableHead className="py-1 px-1 text-right"></TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {splits.map((s) => (
                              <TableRow key={s.id} className="h-8">
                                <TableCell className="py-1 px-2 font-medium">{s.collaboratorName}</TableCell>
                                <TableCell className="py-1 px-2 text-muted-foreground">{s.equipmentName}</TableCell>
                                <TableCell className="py-1 px-2 font-semibold text-amber-900">{s.productName}</TableCell>
                                <TableCell className="py-1 px-2 text-muted-foreground">{s.plotName || '-'}</TableCell>
                                <TableCell className="py-1 px-2 font-semibold">{s.quantity ? `${s.quantity} ${s.unit}` : '-'}</TableCell>
                                <TableCell className="py-1 px-2 font-medium">{s.areaHa} ha</TableCell>
                                <TableCell className="py-1 px-1 text-right">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="ghost"
                                    className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                                    onClick={() => handleRemoveSplit(s.id)}
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </Button>
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>

                      {/* Subtotais Consolidados por Produto */}
                      <div className="p-2 bg-amber-100/40 rounded border border-amber-200 text-[11px] text-amber-950 flex flex-wrap gap-x-4 gap-y-1 justify-between">
                        <span className="font-semibold">Subtotal Aplicado nesta Etapa:</span>
                        <div className="flex flex-wrap gap-2">
                          {splitProductTotals.map(([prod, data]) => (
                            <span key={prod} className="font-medium bg-card px-1.5 py-0.5 rounded border border-amber-200">
                              {prod}: <strong>{data.totalQty.toFixed(1)} {data.unit}</strong> ({data.totalArea.toFixed(1)} ha)
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Equipe / Colaboradores Globais */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1">
                  <Users className="h-3.5 w-3.5 text-blue-600" />
                  Equipe / Operadores no Campo ({selectedCollaborators.length}):
                </Label>
                <div className="flex flex-wrap gap-1 p-1.5 border rounded-md bg-muted/20 min-h-[32px]">
                  {selectedCollaborators.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground italic">Nenhum operador selecionado</span>
                  ) : (
                    selectedCollaborators.map(c => (
                      <Badge key={c} variant="secondary" className="text-[11px] py-0 px-1.5 flex items-center gap-1 bg-blue-50 text-blue-800">
                        {c}
                        <button type="button" onClick={() => toggleCollaborator(c)} className="hover:text-destructive">
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))
                  )}
                </div>
                {collaboratorsList.length > 0 && (
                  <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto p-1 border rounded bg-card">
                    {collaboratorsList.map(c => (
                      <button
                        type="button"
                        key={c.id}
                        onClick={() => toggleCollaborator(c.name)}
                        className={`text-[11px] px-1.5 py-0.5 rounded border transition-colors ${
                          selectedCollaborators.includes(c.name)
                            ? 'bg-blue-100 border-blue-400 text-blue-800 font-medium'
                            : 'bg-muted/40 hover:bg-muted text-muted-foreground border-transparent'
                        }`}
                      >
                        {c.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Equipamentos Utilizados */}
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold flex items-center gap-1">
                  <Wrench className="h-3.5 w-3.5 text-amber-600" />
                  Equipamentos Utilizados ({selectedEquipment.length}):
                </Label>
                <div className="flex flex-wrap gap-1 p-1.5 border rounded-md bg-muted/20 min-h-[32px]">
                  {selectedEquipment.length === 0 ? (
                    <span className="text-[11px] text-muted-foreground italic">Nenhum equipamento selecionado</span>
                  ) : (
                    selectedEquipment.map(eq => (
                      <Badge key={eq} variant="outline" className="text-[11px] py-0 px-1.5 flex items-center gap-1 bg-card">
                        {eq}
                        <button type="button" onClick={() => toggleEquipment(eq)} className="hover:text-destructive">
                          <X className="h-3 w-3" />
                        </button>
                      </Badge>
                    ))
                  )}
                </div>
                {equipmentList.length > 0 && (
                  <div className="flex flex-wrap gap-1 max-h-20 overflow-y-auto p-1 border rounded bg-card">
                    {equipmentList.map(eq => (
                      <button
                        type="button"
                        key={eq.id}
                        onClick={() => toggleEquipment(eq.name)}
                        className={`text-[11px] px-1.5 py-0.5 rounded border transition-colors ${
                          selectedEquipment.includes(eq.name)
                            ? 'bg-amber-100 border-amber-400 text-amber-800 font-medium'
                            : 'bg-muted/40 hover:bg-muted text-muted-foreground border-transparent'
                        }`}
                      >
                        {eq.name}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Observações */}
              <div>
                <Label htmlFor="exec-notes" className="text-xs">
                  Observações da Execução (opcional):
                </Label>
                <Textarea
                  id="exec-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Ex: Condições climáticas boas, umidade ideal do solo, talhões 1 e 2 finalizados"
                  rows={2}
                />
              </div>
            </div>

          {/* Histórico de Execuções Anteriores */}
          {order.executions && order.executions.length > 0 && (
            <div className="space-y-1.5 pt-2 border-t text-xs">
              <Label className="font-semibold flex items-center gap-1 text-muted-foreground">
                <History className="h-3.5 w-3.5" />
                Histórico de Execuções Anteriores ({order.executions.length}):
              </Label>
              <div className="max-h-44 overflow-y-auto space-y-1.5">
                {order.executions.map((ex: any, idx) => (
                  <div key={ex.id || idx} className="p-2.5 bg-muted/30 border rounded space-y-1 text-[11px]">
                    <div className="flex justify-between items-center font-semibold">
                      <span>{ex.date}: {ex.areaExecuted || ex.hectares} ha ({ex.percentage}%)</span>
                      <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    </div>

                    {/* Exibe análises da etapa se houver */}
                    {ex.samplesExecuted && (
                      <div className="text-emerald-700 font-medium flex items-center gap-1">
                        <FlaskConical className="h-3 w-3" />
                        {ex.samplesExecuted} {ex.samplesTotal ? `de ${ex.samplesTotal}` : ''} análises/amostras realizadas nesta etapa
                      </div>
                    )}

                    {/* Exibe detalhamento por talhão se houver */}
                    {Array.isArray(ex.plotExecutions) && ex.plotExecutions.length > 0 && (
                      <div className="pt-1 border-t space-y-0.5 text-[10px] text-blue-950">
                        <div className="font-semibold text-muted-foreground flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-blue-600" />
                          Talhões Executados:
                        </div>
                        <div className="flex flex-wrap gap-1">
                          {ex.plotExecutions.map((pe: any, pIdx: number) => (
                            <span
                              key={pe.plotId || pIdx}
                              className="bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200 font-medium"
                            >
                              {pe.plotName}: <strong>{Number(pe.areaExecuted).toFixed(1)} ha</strong>
                              {pe.samplesExecuted ? ` (${pe.samplesExecuted} pts)` : ''}
                            </span>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Exibe rateio por operador e produto se houver */}
                    {Array.isArray(ex.splits) && ex.splits.length > 0 && (
                      <div className="pt-1 border-t space-y-0.5 text-[10px] text-amber-950">
                        <div className="font-semibold text-muted-foreground">Apontamento por Operador:</div>
                        {ex.splits.map((s: any, sIdx: number) => (
                          <div key={s.id || sIdx} className="bg-amber-50/60 px-1.5 py-0.5 rounded border border-amber-100 flex justify-between">
                            <span>
                              <strong>{s.collaboratorName}</strong> ({s.equipmentName || 'Máq'}): {s.quantity ? `${s.quantity} ${s.unit} de ` : ''}<strong>{s.productName}</strong>
                              {s.plotName ? ` • ${s.plotName}` : ''}
                            </span>
                            <span className="font-medium">{s.areaHa} ha</span>
                          </div>
                        ))}
                      </div>
                    )}

                    {(ex.collaborators?.length > 0 || ex.collaboratorName) && (
                      <div className="text-muted-foreground text-[10px]">
                        Equipe: {ex.collaborators?.join(', ') || ex.collaboratorName}
                      </div>
                    )}

                    {ex.notes && <div className="text-muted-foreground italic text-[10px]">{ex.notes}</div>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Fechar
          </Button>
          <Button
            type="button"
            className="bg-green-600 hover:bg-green-700 font-semibold"
            onClick={handleConfirm}
            disabled={
              submitting ||
              order.status === 'Pendente' ||
              ((executionType === 'partial' || (remainingArea <= 0 && (!totalSamples || remainingSamples <= 0))) &&
                (!partialArea || parseFloat(partialArea) <= 0) &&
                (!stepSamples || parseInt(stepSamples, 10) <= 0))
            }
          >
            {order.status === 'Pendente' ? 'Bloqueado: Pedido Aguardando Aprovação' : 'Confirmar Execução'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
