import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Pagination, PaginationContent, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Edit, Search, Plus, Trash2, Layers, CheckCircle2, Download, Tag, X, RefreshCw, FlaskConical, Hash, Calendar, Filter } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { api } from "@/services/api";
import { getLocalDateISO, formatDateBR, DEFAULT_LABORATORIES, getLaboratoriesFromCollaborators } from "@/lib/utils";
import { ImportOrderAnalysesDialog } from "./analyses/ImportOrderAnalysesDialog";
import { SampleLabelsDialog } from "./analyses/SampleLabelsDialog";
import { DeleteConfirmDialog } from "./settings/DeleteConfirmDialog";
import { MultiStatusFilter } from "@/components/ui/multi-status-filter";

interface AnalysisExecution {
  id: string;
  orderId?: string;
  executionId?: string;
  isPartialImport?: boolean;
  analysisName: string;
  material: string;
  labOsNumber?: string;
  collaborator: string;
  clientId: string;
  clientName: string;
  farmId: string;
  farmName: string;
  plotId: string;
  plotName: string;
  quantity: number;
  status: "Pendente" | "Enviado" | "Recebido" | "Executando" | "Finalizado";
  sendDate: string;
  receiptDate: string;
  completionDate: string;
  rawResults?: Record<string, any>;
}

const STANDARD_ANALYSIS_TYPES = [
  { code: "MACRO+S+P_REM", label: "MACRO+S+P_REM (Completa)", defaultQty: 0 },
  { code: "MACRO+S", label: "MACRO+S (Profundidade 20-40 cm)", defaultQty: 0 },
  { code: "MACRO", label: "MACRO (Análise Simples)", defaultQty: 0 },
  { code: "ANÁLISE BIOAS", label: "ANÁLISE BIOAS (Biológica do Solo)", defaultQty: 0 },
  { code: "ANALISE DE FOLIAR", label: "ANALISE DE FOLIAR (Nutrição Foliar)", defaultQty: 0 },
  { code: "ANÁLISE FÍSICA", label: "ANÁLISE FÍSICA (Granulometria / Textura)", defaultQty: 0 },
  { code: "ANÁLISE 20-40 CM", label: "ANÁLISE 20-40 CM (Subsuperficial)", defaultQty: 0 },
];

const AnalisesPrincipalPage = () => {
  const { toast } = useToast();
  const [analyses, setAnalyses] = useState<AnalysisExecution[]>([]);
  const [loading, setLoading] = useState(true);
  const [clients, setClients] = useState<{id: string; name: string}[]>([]);
  const [farms, setFarms] = useState<{id: string; name: string; client_id?: string}[]>([]);

  const [collaboratorsConfig, setCollaboratorsConfig] = useState<Array<{ id: string; name: string }>>(DEFAULT_LABORATORIES);

  const [searchTerm, setSearchTerm] = useState("");
  const [collaboratorFilter, setCollaboratorFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [materialFilter, setMaterialFilter] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [dateFieldType, setDateFieldType] = useState<"sendDate" | "receiptDate" | "completionDate">("sendDate");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<AnalysisExecution["status"]>("Recebido");
  const [bulkDate, setBulkDate] = useState<string>(getLocalDateISO());
  const [bulkLabOs, setBulkLabOs] = useState("");
  const [isBulkUpdating, setIsBulkUpdating] = useState(false);
  const [isBulkUpdatingOs, setIsBulkUpdatingOs] = useState(false);
  const [analysesPage, setAnalysesPage] = useState(1);
  const [analysesPerPage, setAnalysesPerPage] = useState(10);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showLabelsModal, setShowLabelsModal] = useState(false);
  const [editingAnalysis, setEditingAnalysis] = useState<AnalysisExecution | null>(null);
  const [analysisToDelete, setAnalysisToDelete] = useState<AnalysisExecution | null>(null);

  // Estado para lote de análises
  const [batchClientId, setBatchClientId] = useState("");
  const [batchFarmId, setBatchFarmId] = useState("");
  const [batchCollaborator, setBatchCollaborator] = useState("Laboratório Solo Forte");
  const [batchSendDate, setBatchSendDate] = useState(getLocalDateISO());
  const [batchStatus, setBatchStatus] = useState<any>("Enviado");
  const [batchQuantities, setBatchQuantities] = useState<Record<string, number>>({
    "MACRO": 0,
    "MACRO+S": 0,
    "MACRO+S+P_REM": 0,
    "ANÁLISE BIOAS": 0,
    "ANALISE DE FOLIAR": 0,
    "ANÁLISE FÍSICA": 0,
    "ANÁLISE 20-40 CM": 0,
  });
  const [customType, setCustomType] = useState("");
  const [customTypeQty, setCustomTypeQty] = useState(0);

  // Estado para edição individual
  const [editFormData, setEditFormData] = useState<AnalysisExecution>({
    id: "",
    analysisName: "",
    material: "Solo",
    labOsNumber: "",
    collaborator: "",
    clientId: "",
    clientName: "",
    farmId: "",
    farmName: "",
    plotId: "",
    plotName: "",
    quantity: 1,
    status: "Pendente",
    sendDate: "",
    receiptDate: "",
    completionDate: ""
  });

  useEffect(() => {
    fetchData();

    const handleAnalysesUpdate = () => {
      fetchData();
    };
    window.addEventListener("farmflow-analyses-updated", handleAnalysesUpdate);
    return () => {
      window.removeEventListener("farmflow-analyses-updated", handleAnalysesUpdate);
    };
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [analysesRes, clientsRes, farmsRes, collaboratorsRes] = await Promise.all([
        api.get<any[]>('/analyses').catch(() => []),
        api.get<any[]>('/clients').catch(() => []),
        api.get<any[]>('/farms').catch(() => []),
        api.get<any[]>('/collaborators').catch(() => [])
      ]);

      const dbLabs = getLaboratoriesFromCollaborators(collaboratorsRes);
      setCollaboratorsConfig(dbLabs);
      if (dbLabs.length > 0 && !dbLabs.some((l) => l.name === batchCollaborator)) {
        setBatchCollaborator(dbLabs[0].name);
      }

      const mapped: AnalysisExecution[] = (Array.isArray(analysesRes) ? analysesRes : []).map(a => ({
        id: a.id,
        orderId: a.order_id || undefined,
        executionId: (a.results && a.results.executionId) || undefined,
        isPartialImport: Boolean(a.results && a.results.isPartialImport),
        analysisName: a.type || a.analysis_name || "MACRO+S",
        material: a.material || (a.results && a.results.material) || (/foliar/i.test(a.type || '') ? 'Foliar' : (/bioas|biol/i.test(a.type || '') ? 'Biológico' : (/f[ií]sic|textur|granulo/i.test(a.type || '') ? 'Físico' : 'Solo'))),
        labOsNumber: a.lab_os_number || (a.results && a.results.labOsNumber) || (a.results && a.results.lab_os_number) || "",
        collaborator: (a.results && a.results.collaborator) || a.collaborator || "Laboratório Solo Forte",
        clientId: a.client_id || "",
        clientName: (a.results && a.results.clientName) || a.client_name || "Cliente Padrão",
        farmId: a.farm_id || "",
        farmName: (a.results && a.results.farmName) || a.farm_name || "Fazenda",
        plotId: a.plot_id || "",
        plotName: (a.results && a.results.plotName) || a.plot_name || "Geral",
        quantity: (a.results && a.results.quantity) || a.quantity || 1,
        status: a.status || "Pendente",
        sendDate: a.date || a.send_date || "",
        receiptDate: a.receipt_date || (a.results && a.results.receiptDate) || "",
        completionDate: a.completion_date || (a.results && a.results.completionDate) || "",
        rawResults: a.results && typeof a.results === "object" ? a.results : {},
      }));

      setAnalyses(mapped);
      setClients(Array.isArray(clientsRes) ? clientsRes : []);
      setFarms(Array.isArray(farmsRes) ? farmsRes : []);
    } catch (error: any) {
      toast({
        title: "Erro ao carregar análises",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const availableAnalysisTypes = Array.from(
    new Set([
      ...STANDARD_ANALYSIS_TYPES.map((t) => t.code),
      ...analyses.map((a) => a.analysisName).filter(Boolean),
    ])
  );

  const getMaterialBadge = (material?: string) => {
    switch ((material || "Solo").toLowerCase()) {
      case "foliar":
        return <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-300 text-[11px] font-medium">🌿 Foliar</Badge>;
      case "biológico":
      case "biologico":
        return <Badge variant="outline" className="bg-teal-50 text-teal-800 border-teal-300 text-[11px] font-medium">🦠 Biológico</Badge>;
      case "físico":
      case "fisico":
        return <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300 text-[11px] font-medium">🪨 Físico</Badge>;
      case "outro":
        return <Badge variant="outline" className="bg-slate-100 text-slate-700 border-slate-300 text-[11px] font-medium">📦 Outro</Badge>;
      default:
        return <Badge variant="outline" className="bg-amber-100/70 text-amber-900 border-amber-300 text-[11px] font-medium">🌱 Solo</Badge>;
    }
  };

  const filteredAnalyses = analyses.filter(analysis => {
    const matchesSearch = 
      (analysis.collaborator || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (analysis.clientName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (analysis.farmName || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (analysis.labOsNumber || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
      (analysis.analysisName || "").toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesCollab = !collaboratorFilter || analysis.collaborator === collaboratorFilter;
    const matchesStatus = statusFilter.length === 0 || statusFilter.includes(analysis.status);
    const matchesMaterial = !materialFilter || analysis.material === materialFilter;
    const matchesType = !typeFilter || analysis.analysisName === typeFilter;

    let matchesDate = true;
    if (dateFrom || dateTo) {
      const targetDate = analysis[dateFieldType];
      if (!targetDate) {
        matchesDate = false;
      } else {
        const dStr = targetDate.split('T')[0];
        if (dateFrom && dStr < dateFrom) matchesDate = false;
        if (dateTo && dStr > dateTo) matchesDate = false;
      }
    }

    return matchesSearch && matchesCollab && matchesStatus && matchesMaterial && matchesType && matchesDate;
  });

  const totalPages = Math.max(1, Math.ceil(filteredAnalyses.length / analysesPerPage));
  const currentAnalyses = filteredAnalyses.slice(
    (analysesPage - 1) * analysesPerPage,
    analysesPage * analysesPerPage
  );

  const farmsForSelectedClient = batchClientId
    ? farms.filter(f => !f.client_id || f.client_id === batchClientId)
    : farms;

  const handleOpenBatchModal = () => {
    if (clients.length > 0 && !batchClientId) {
      setBatchClientId(clients[0].id);
      const clientFarms = farms.filter(f => !f.client_id || f.client_id === clients[0].id);
      if (clientFarms.length > 0) {
        setBatchFarmId(clientFarms[0].id);
      }
    }
    setBatchQuantities({
      "MACRO": 0,
      "MACRO+S": 0,
      "MACRO+S+P_REM": 0,
      "ANALISE DE FOLIAR": 0,
      "ANÁLISE FÍSICA": 0,
      "ANÁLISE 20-40 CM": 0,
    });
    setCustomType("");
    setCustomTypeQty(0);
    setShowCreateModal(true);
  };

  const handleBatchCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    const itemsToCreate: { type: string; quantity: number }[] = [];

    Object.entries(batchQuantities).forEach(([type, qty]) => {
      if (qty > 0) {
        itemsToCreate.push({ type, quantity: qty });
      }
    });

    if (customType.trim() && customTypeQty > 0) {
      itemsToCreate.push({ type: customType.trim(), quantity: customTypeQty });
    }

    if (itemsToCreate.length === 0) {
      toast({
        title: "Nenhuma quantidade informada",
        description: "Preencha a quantidade em pelo menos um tipo de análise para salvar.",
        variant: "destructive"
      });
      return;
    }

    const selectedClient = clients.find(c => c.id === batchClientId);
    const selectedFarm = farms.find(f => f.id === batchFarmId);

    try {
      setLoading(true);
      await Promise.all(
        itemsToCreate.map(item => {
          const inferredMaterial = /foliar/i.test(item.type)
            ? 'Foliar'
            : /bioas|biol/i.test(item.type)
            ? 'Biológico'
            : /f[ií]sic|textur|granulo/i.test(item.type)
            ? 'Físico'
            : 'Solo';
          return api.post('/analyses', {
            type: item.type,
            material: inferredMaterial,
            farm_id: batchFarmId || null,
            status: batchStatus,
            date: batchSendDate,
            results: {
              collaborator: batchCollaborator,
              quantity: item.quantity,
              material: inferredMaterial,
              clientName: selectedClient?.name || "Produtor Rural",
              farmName: selectedFarm?.name || "Fazenda",
            }
          });
        })
      );

      toast({
        title: "Análises criadas com sucesso!",
        description: `Foram registradas ${itemsToCreate.length} tipos de análises para a fazenda.`
      });

      setShowCreateModal(false);
      fetchData();
    } catch (error: any) {
      toast({
        title: "Erro ao criar análises em lote",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingAnalysis) return;

    try {
      await api.put(`/analyses/${editingAnalysis.id}`, {
        type: editFormData.analysisName,
        farm_id: editFormData.farmId || null,
        plot_id: editFormData.plotId || null,
        status: editFormData.status,
        date: editFormData.sendDate,
        lab_os_number: editFormData.labOsNumber || null,
        material: editFormData.material || "Solo",
        receipt_date: editFormData.receiptDate || null,
        completion_date: editFormData.completionDate || null,
        results: {
          ...(editingAnalysis.rawResults || {}),
          collaborator: editFormData.collaborator,
          quantity: editFormData.quantity,
          clientName: editFormData.clientName,
          farmName: editFormData.farmName,
          plotName: editFormData.plotName,
          material: editFormData.material || "Solo",
          labOsNumber: editFormData.labOsNumber || "",
          receiptDate: editFormData.receiptDate,
          completionDate: editFormData.completionDate
        }
      });

      toast({ title: "Análise atualizada", description: "Análise atualizada com sucesso." });
      setShowEditModal(false);
      fetchData();
    } catch (error: any) {
      toast({ title: "Erro ao atualizar análise", description: error.message, variant: "destructive" });
    }
  };

  const toggleSelectId = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allCurrentSelected =
    currentAnalyses.length > 0 && currentAnalyses.every((a) => selectedIds.includes(a.id));

  const toggleSelectAllCurrent = () => {
    if (allCurrentSelected) {
      const currentSet = new Set(currentAnalyses.map((a) => a.id));
      setSelectedIds((prev) => prev.filter((id) => !currentSet.has(id)));
    } else {
      setSelectedIds((prev) => Array.from(new Set([...prev, ...currentAnalyses.map((a) => a.id)])));
    }
  };

  const handleBulkStatusUpdate = async () => {
    if (selectedIds.length === 0) return;
    try {
      setIsBulkUpdating(true);
      const payload: any = {
        ids: selectedIds,
        status: bulkStatus,
      };
      if (bulkStatus === "Enviado" && bulkDate) {
        payload.date = bulkDate;
      } else if (bulkStatus === "Recebido" && bulkDate) {
        payload.receipt_date = bulkDate;
      } else if (bulkStatus === "Finalizado" && bulkDate) {
        payload.completion_date = bulkDate;
      }

      await api.put('/analyses/bulk/batch-update', payload);

      toast({
        title: "Status atualizado em lote!",
        description: `${selectedIds.length} análise(s) atualizada(s) para "${bulkStatus}".`,
      });
      setSelectedIds([]);
      await fetchData();
      window.dispatchEvent(new CustomEvent("farmflow-analyses-updated"));
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar status em lote",
        description: error.message || "Falha ao salvar alterações.",
        variant: "destructive",
      });
    } finally {
      setIsBulkUpdating(false);
    }
  };

  const handleBulkLabOsUpdate = async () => {
    if (selectedIds.length === 0 || !bulkLabOs.trim()) {
      toast({ title: "Informe o Nº da OS do laboratório", variant: "destructive" });
      return;
    }
    try {
      setIsBulkUpdatingOs(true);
      await api.put('/analyses/bulk/batch-update', {
        ids: selectedIds,
        lab_os_number: bulkLabOs.trim()
      });
      toast({
        title: "Nº OS do laboratório atualizado!",
        description: `OS "${bulkLabOs.trim()}" vinculada com sucesso a ${selectedIds.length} análise(s).`
      });
      setBulkLabOs("");
      setSelectedIds([]);
      await fetchData();
      window.dispatchEvent(new CustomEvent("farmflow-analyses-updated"));
    } catch (error: any) {
      toast({
        title: "Erro ao atualizar OS em lote",
        description: error.message || "Falha ao atribuir OS.",
        variant: "destructive"
      });
    } finally {
      setIsBulkUpdatingOs(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.delete(`/analyses/${id}`);
      toast({ title: "Análise excluída", description: "Análise removida com sucesso." });
      fetchData();
    } catch (error: any) {
      toast({ title: "Erro ao excluir análise", description: error.message, variant: "destructive" });
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Finalizado":
        return <Badge className="bg-green-100 text-green-800 border-none">Finalizado</Badge>;
      case "Executando":
        return <Badge className="bg-blue-100 text-blue-800 border-none">Executando</Badge>;
      case "Recebido":
        return <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-300">Recebido</Badge>;
      case "Enviado":
        return <Badge variant="outline" className="bg-amber-50 text-amber-800 border-amber-300">Enviado</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Gestão de Análises de Solo & Foliar</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Lançamento em lote por fazenda, controle de remessas e laudos laboratoriais.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            className="border-slate-300 text-slate-700 hover:bg-slate-50 shadow-sm gap-2"
            onClick={() => setShowLabelsModal(true)}
          >
            <Tag className="h-4 w-4 text-emerald-600" />
            Emitir Etiquetas (TrackMaker CSV)
          </Button>
          <Button
            variant="outline"
            className="border-emerald-600 text-emerald-700 hover:bg-emerald-50 shadow-sm gap-2"
            onClick={() => setShowImportModal(true)}
          >
            <Download className="h-4 w-4" />
            Importar de Pedido (Parcial / Total)
          </Button>
          <Button 
            className="bg-green-600 hover:bg-green-700 text-white shadow-sm gap-2"
            onClick={handleOpenBatchModal}
          >
            <Layers className="h-4 w-4" />
            Lançar Análises por Fazenda
          </Button>
        </div>
      </div>

      <Card className="shadow-sm border-slate-200/80 bg-white">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg flex items-center gap-2 text-slate-900">
              <Filter className="h-5 w-5 text-emerald-600" />
              Filtros e Busca
            </CardTitle>
            {(searchTerm || collaboratorFilter || statusFilter.length > 0 || materialFilter || typeFilter || dateFrom || dateTo) && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => {
                  setSearchTerm("");
                  setCollaboratorFilter("");
                  setStatusFilter([]);
                  setMaterialFilter("");
                  setTypeFilter("");
                  setDateFrom("");
                  setDateTo("");
                  setAnalysesPage(1);
                }}
                className="text-xs text-rose-600 hover:text-rose-800 hover:bg-rose-50 h-8 gap-1"
              >
                <X className="h-3.5 w-3.5" />
                Limpar Filtros
              </Button>
            )}
          </div>

          <div className="space-y-3 pt-2">
            {/* Linha 1: Busca Geral, Laboratório e Status */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por cliente, fazenda, análise, OS..."
                  value={searchTerm}
                  onChange={(e) => { setSearchTerm(e.target.value); setAnalysesPage(1); }}
                  className="pl-9 h-9 text-xs"
                />
              </div>

              <div>
                <Select value={collaboratorFilter || "all"} onValueChange={(val) => { setCollaboratorFilter(val === "all" ? "" : val); setAnalysesPage(1); }}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue placeholder="Filtrar por Laboratório" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Laboratórios</SelectItem>
                    {collaboratorsConfig.map(c => (
                      <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <MultiStatusFilter
                  placeholder="Filtrar por Status"
                  options={[
                    { value: "Pendente", label: "Pendente" },
                    { value: "Enviado", label: "Enviado" },
                    { value: "Recebido", label: "Recebido" },
                    { value: "Executando", label: "Executando" },
                    { value: "Finalizado", label: "Finalizado" },
                  ]}
                  selected={statusFilter}
                  onChange={(val) => {
                    setStatusFilter(val);
                    setAnalysesPage(1);
                  }}
                  triggerClassName="h-9 text-xs"
                />
              </div>
            </div>

            {/* Linha 2: Material, Tipo de Análise e Intervalo de Datas */}
            <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-3 pt-1 border-t border-slate-100">
              {/* Filtro por Material (Ponto 1 & 13) */}
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block font-semibold">Material:</Label>
                <Select value={materialFilter || "all"} onValueChange={(val) => { setMaterialFilter(val === "all" ? "" : val); setAnalysesPage(1); }}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="Todos os Materiais" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Materiais</SelectItem>
                    <SelectItem value="Solo">🌱 Solo</SelectItem>
                    <SelectItem value="Foliar">🌿 Foliar</SelectItem>
                    <SelectItem value="Biológico">🦠 Biológico</SelectItem>
                    <SelectItem value="Físico">🪨 Físico / Textura</SelectItem>
                    <SelectItem value="Outro">Outro Material</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Filtro por Tipo de Análise (Ponto 13) */}
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block font-semibold">Tipo de Análise:</Label>
                <Select value={typeFilter || "all"} onValueChange={(val) => { setTypeFilter(val === "all" ? "" : val); setAnalysesPage(1); }}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue placeholder="Todos os Tipos" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos os Tipos</SelectItem>
                    {availableAnalysisTypes.map(t => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {/* Filtro por Tipo de Data (Ponto 12) */}
              <div>
                <Label className="text-[11px] text-muted-foreground mb-1 block font-semibold">Referência de Data:</Label>
                <Select value={dateFieldType} onValueChange={(val: any) => setDateFieldType(val)}>
                  <SelectTrigger className="h-9 text-xs bg-background">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="sendDate">Data de Envio</SelectItem>
                    <SelectItem value="receiptDate">Data de Recebimento</SelectItem>
                    <SelectItem value="completionDate">Data de Conclusão / Laudo</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Período De / Até (Ponto 12) */}
              <div className="md:col-span-3 lg:col-span-2">
                <Label className="text-[11px] text-muted-foreground mb-1 block font-semibold">Período (De / Até):</Label>
                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                  <Input
                    type="date"
                    value={dateFrom}
                    onChange={(e) => { setDateFrom(e.target.value); setAnalysesPage(1); }}
                    className="h-9 text-xs w-[155px] min-w-[155px] px-2.5 pr-1.5 bg-background"
                    title="Data Inicial"
                  />
                  <span className="text-muted-foreground text-xs shrink-0">até</span>
                  <Input
                    type="date"
                    value={dateTo}
                    onChange={(e) => { setDateTo(e.target.value); setAnalysesPage(1); }}
                    className="h-9 text-xs w-[155px] min-w-[155px] px-2.5 pr-1.5 bg-background"
                    title="Data Final"
                  />
                </div>
              </div>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Barra de Edição em Lote (Status e Número de OS) */}
          {selectedIds.length > 0 && (
            <div className="mb-4 p-3 rounded-lg border border-emerald-200 bg-emerald-50/70 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <Badge className="bg-emerald-600 text-white text-xs font-semibold">
                  {selectedIds.length} {selectedIds.length === 1 ? "análise selecionada" : "análises selecionadas"}
                </Badge>
                <span className="text-xs text-emerald-900 font-medium">
                  ({analyses.filter((a) => selectedIds.includes(a.id)).reduce((acc, a) => acc + (Number(a.quantity) || 0), 0)} pts no total)
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-3 w-full xl:w-auto">
                {/* Lote 1: Avanço de Status */}
                <div className="flex items-center gap-1.5 flex-wrap">
                  <Select
                    value={bulkStatus}
                    onValueChange={(val) => setBulkStatus(val as AnalysisExecution["status"])}
                  >
                    <SelectTrigger className="h-8 w-32 text-xs bg-white">
                      <SelectValue placeholder="Novo Status" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="Pendente">Pendente</SelectItem>
                      <SelectItem value="Enviado">Enviado</SelectItem>
                      <SelectItem value="Recebido">Recebido</SelectItem>
                      <SelectItem value="Executando">Executando</SelectItem>
                      <SelectItem value="Finalizado">Finalizado</SelectItem>
                    </SelectContent>
                  </Select>

                  {(bulkStatus === "Enviado" || bulkStatus === "Recebido" || bulkStatus === "Finalizado") && (
                    <Input
                      type="date"
                      value={bulkDate}
                      onChange={(e) => setBulkDate(e.target.value)}
                      className="h-8 w-[155px] min-w-[155px] px-2.5 pr-1.5 text-xs bg-background"
                      title={
                        bulkStatus === "Enviado"
                          ? "Data de Envio"
                          : bulkStatus === "Recebido"
                          ? "Data de Recebimento"
                          : "Data de Conclusão"
                      }
                    />
                  )}

                  <Button
                    type="button"
                    size="sm"
                    onClick={handleBulkStatusUpdate}
                    disabled={isBulkUpdating}
                    className="h-8 bg-emerald-600 hover:bg-emerald-700 text-white text-xs gap-1.5"
                  >
                    {isBulkUpdating ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    )}
                    <span>Aplicar Status</span>
                  </Button>
                </div>

                {/* Lote 2: Atribuição de OS do Laboratório (Ponto 10) */}
                <div className="flex items-center gap-1.5 border-t sm:border-t-0 sm:border-l sm:pl-3 border-indigo-200 pt-2 sm:pt-0">
                  <Input
                    placeholder="Nº da OS Lab..."
                    value={bulkLabOs}
                    onChange={(e) => setBulkLabOs(e.target.value)}
                    className="h-8 w-32 text-xs bg-white"
                    title="Definir Número da OS do laboratório para as análises selecionadas"
                  />
                  <Button
                    type="button"
                    size="sm"
                    onClick={handleBulkLabOsUpdate}
                    disabled={isBulkUpdatingOs || !bulkLabOs.trim()}
                    className="h-8 bg-blue-600 hover:bg-blue-700 text-white text-xs gap-1"
                  >
                    {isBulkUpdatingOs ? (
                      <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <Hash className="h-3.5 w-3.5" />
                    )}
                    <span>Atribuir OS</span>
                  </Button>

                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setSelectedIds([])}
                    className="h-8 px-2 text-xs text-slate-600 hover:text-slate-900 ml-1"
                    title="Limpar seleção"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-center py-12 text-muted-foreground">Carregando análises...</div>
          ) : filteredAnalyses.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <div className="flex flex-col items-center justify-center space-y-2">
                <FlaskConical className="h-10 w-10 text-muted-foreground/40" />
                <p className="text-sm font-medium text-slate-700">Nenhuma análise encontrada</p>
                <p className="text-xs text-muted-foreground">Tente ajustar os filtros por laboratório/busca ou importe do pedido.</p>
              </div>
            </div>
          ) : (
            <div className="rounded-md border overflow-x-auto">
              <Table className="w-full text-xs">
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-9 px-2 text-center">
                      <input
                        type="checkbox"
                        checked={allCurrentSelected}
                        onChange={toggleSelectAllCurrent}
                        aria-label="Selecionar todas as análises da página"
                        className="h-4 w-4 rounded border-gray-300 cursor-pointer accent-emerald-600"
                      />
                    </TableHead>
                    <TableHead className="px-2">Tipo / Material</TableHead>
                    <TableHead className="px-2">Nº OS Lab</TableHead>
                    <TableHead className="px-2">Cliente / Fazenda</TableHead>
                    <TableHead className="px-2">Laboratório</TableHead>
                    <TableHead className="px-2">Amostras</TableHead>
                    <TableHead className="px-2">Status</TableHead>
                    <TableHead className="px-2">Datas</TableHead>
                    <TableHead className="px-2 text-right">Ações</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentAnalyses.map((a) => {
                    const isSelected = selectedIds.includes(a.id);
                    return (
                    <TableRow key={a.id} className={isSelected ? "bg-primary/5" : undefined}>
                      <TableCell className="px-2 text-center">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectId(a.id)}
                          aria-label={`Selecionar análise ${a.analysisName}`}
                          className="h-4 w-4 rounded border-gray-300 cursor-pointer accent-emerald-600"
                        />
                      </TableCell>
                      <TableCell className="px-2 py-2.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Badge variant="outline" className="bg-emerald-50 text-emerald-800 border-emerald-300 font-medium text-[11px]">
                            {a.analysisName}
                          </Badge>
                          {getMaterialBadge(a.material)}
                        </div>
                      </TableCell>
                      <TableCell className="px-2 py-2.5">
                        {a.labOsNumber ? (
                          <span className="font-mono text-xs font-semibold px-1.5 py-0.5 rounded bg-slate-100 border border-slate-300 text-slate-800 inline-flex items-center gap-0.5">
                            <Hash className="w-2.5 h-2.5 text-slate-500" />
                            {a.labOsNumber}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">-</span>
                        )}
                      </TableCell>
                      <TableCell className="px-2 py-2.5">
                        <div className="font-medium flex items-center gap-1.5">
                          <span>{a.clientName}</span>
                          {a.isPartialImport && (
                            <Badge variant="outline" className="text-[10px] py-0 px-1.5 bg-amber-50 text-amber-800 border-amber-300">
                              Parcial
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {a.farmName}
                          {a.plotName && a.plotName !== "Geral" ? ` • ${a.plotName}` : ""}
                        </div>
                      </TableCell>
                      <TableCell className="px-2 py-2.5">{a.collaborator}</TableCell>
                      <TableCell className="px-2 py-2.5">
                        <span className="font-bold text-xs bg-muted/60 px-1.5 py-0.5 rounded whitespace-nowrap">
                          {a.quantity} pts
                        </span>
                      </TableCell>
                      <TableCell className="px-2 py-2.5">{getStatusBadge(a.status)}</TableCell>
                      <TableCell className="px-2 py-2.5 whitespace-nowrap">
                        <div className="text-xs space-y-0.5">
                          <div>
                            <span className="text-muted-foreground text-[10px]">Envio: </span>
                            <span className="font-medium text-slate-700">{formatDateBR(a.sendDate)}</span>
                          </div>
                          {a.receiptDate && (
                            <div>
                              <span className="text-muted-foreground text-[10px]">Rec: </span>
                              <span className="font-medium text-blue-700">{formatDateBR(a.receiptDate)}</span>
                            </div>
                          )}
                          {a.completionDate && (
                            <div>
                              <span className="text-muted-foreground text-[10px]">Laudo: </span>
                              <span className="font-medium text-emerald-700">{formatDateBR(a.completionDate)}</span>
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="px-2 py-2.5 text-right">
                        <div className="flex justify-end gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              setEditingAnalysis(a);
                              setEditFormData(a);
                              setShowEditModal(true);
                            }}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            aria-label="Excluir análise"
                            title="Excluir análise"
                            onClick={() => setAnalysisToDelete(a)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <span className="text-xs text-muted-foreground">
                Página {analysesPage} de {totalPages} ({filteredAnalyses.length} registros)
              </span>
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious 
                      onClick={() => setAnalysesPage(p => Math.max(1, p - 1))}
                      className={analysesPage === 1 ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                  <PaginationItem>
                    <PaginationNext 
                      onClick={() => setAnalysesPage(p => Math.min(totalPages, p + 1))}
                      className={analysesPage === totalPages ? "pointer-events-none opacity-50" : "cursor-pointer"}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* MODAL 1: LANÇAMENTO EM LOTE POR FAZENDA COM TODOS OS TIPOS PADRÃO */}
      <Dialog open={showCreateModal} onOpenChange={setShowCreateModal}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-xl font-bold text-emerald-950">
              <Layers className="h-5 w-5 text-emerald-600" />
              Lançamento em Lote de Análises por Fazenda
            </DialogTitle>
            <DialogDescription className="sr-only">
              Formulário para envio em lote de amostras para análise laboratorial
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleBatchCreate} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-3 bg-muted/20 border rounded-lg">
              <div>
                <Label className="text-xs font-semibold">Cliente / Produtor</Label>
                <Select 
                  value={batchClientId} 
                  onValueChange={(val) => {
                    setBatchClientId(val);
                    const clientFarms = farms.filter(f => !f.client_id || f.client_id === val);
                    if (clientFarms.length > 0) {
                      setBatchFarmId(clientFarms[0].id);
                    } else {
                      setBatchFarmId("");
                    }
                  }}
                >
                  <SelectTrigger><SelectValue placeholder="Selecione o cliente" /></SelectTrigger>
                  <SelectContent>
                    {clients.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Fazenda</Label>
                <Select 
                  value={batchFarmId} 
                  onValueChange={setBatchFarmId}
                >
                  <SelectTrigger><SelectValue placeholder="Selecione a fazenda" /></SelectTrigger>
                  <SelectContent>
                    {farmsForSelectedClient.map(f => (
                      <SelectItem key={f.id} value={f.id}>{f.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Laboratório Destino</Label>
                <Select 
                  value={batchCollaborator} 
                  onValueChange={setBatchCollaborator}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {collaboratorsConfig.map(c => (
                      <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="text-xs font-semibold">Data de Envio</Label>
                <Input
                  type="date"
                  value={batchSendDate}
                  onChange={(e) => setBatchSendDate(e.target.value)}
                />
              </div>
            </div>

            {/* TABELA DE QUANTIDADES DIRETAS POR TIPO PADRÃO */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label className="font-bold text-sm text-foreground">
                  Quantidades de Amostras por Tipo Oficial:
                </Label>
                <span className="text-xs text-muted-foreground">
                  (Preencha a quantidade desejada em cada tipo)
                </span>
              </div>

              <div className="border rounded-md divide-y max-h-64 overflow-y-auto">
                {STANDARD_ANALYSIS_TYPES.map((typeObj) => (
                  <div key={typeObj.code} className="flex items-center justify-between p-2.5 hover:bg-muted/30 transition-colors">
                    <div className="pr-2">
                      <span className="font-semibold text-xs block text-emerald-900">{typeObj.code}</span>
                      <span className="text-[11px] text-muted-foreground">{typeObj.label}</span>
                    </div>
                    <div className="w-28 shrink-0">
                      <Input
                        type="number"
                        min="0"
                        placeholder="0"
                        value={batchQuantities[typeObj.code] === 0 ? "" : batchQuantities[typeObj.code]}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          setBatchQuantities(prev => ({ ...prev, [typeObj.code]: Math.max(0, val) }));
                        }}
                        className="text-right font-bold h-8"
                      />
                    </div>
                  </div>
                ))}

                {/* TIPO ADICIONAL / CUSTOMIZADO */}
                <div className="p-2.5 bg-muted/10 space-y-1">
                  <span className="text-xs font-medium text-muted-foreground">Outro Tipo Personalizado:</span>
                  <div className="flex gap-2">
                    <Input
                      placeholder="Nome do Tipo de Análise (Ex: Nematóide, Textura de Solo...)"
                      value={customType}
                      onChange={(e) => setCustomType(e.target.value)}
                      className="h-8 text-xs flex-1"
                    />
                    <Input
                      type="number"
                      min="0"
                      placeholder="Qtd"
                      value={customTypeQty === 0 ? "" : customTypeQty}
                      onChange={(e) => setCustomTypeQty(Math.max(0, parseInt(e.target.value) || 0))}
                      className="h-8 w-24 text-right font-bold"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-between items-center pt-2 border-t">
              <div className="text-xs text-muted-foreground">
                Total de amostras: <strong>
                  {Object.values(batchQuantities).reduce((acc, q) => acc + q, 0) + (customTypeQty || 0)}
                </strong>
              </div>
              <div className="flex gap-2">
                <Button type="button" variant="outline" onClick={() => setShowCreateModal(false)}>
                  Cancelar
                </Button>
                <Button type="submit" className="bg-green-600 hover:bg-green-700 gap-1.5 shadow-sm">
                  <CheckCircle2 className="h-4 w-4" />
                  Salvar Todas as Análises
                </Button>
              </div>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* MODAL 2: EDIÇÃO INDIVIDUAL COM SELECT DOS TIPOS OFICIAIS */}
      <Dialog open={showEditModal} onOpenChange={setShowEditModal}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Análise</DialogTitle>
            <DialogDescription className="sr-only">
              Editar detalhes da remessa ou resultado da análise laboratorial
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4">
            <div>
              <Label>Tipo de Análise</Label>
              <Select 
                value={editFormData.analysisName} 
                onValueChange={(val) => setEditFormData(prev => ({ ...prev, analysisName: val }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STANDARD_ANALYSIS_TYPES.map(t => (
                    <SelectItem key={t.code} value={t.code}>{t.label}</SelectItem>
                  ))}
                  <SelectItem value="Outro">Outro Tipo Personalizado</SelectItem>
                </SelectContent>
              </Select>
              {editFormData.analysisName === "Outro" && (
                <Input
                  className="mt-2"
                  placeholder="Especifique o tipo de análise"
                  onChange={(e) => setEditFormData(prev => ({ ...prev, analysisName: e.target.value }))}
                />
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Material</Label>
                <Select
                  value={editFormData.material || "Solo"}
                  onValueChange={(val) => setEditFormData(prev => ({ ...prev, material: val }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Solo">🌱 Solo</SelectItem>
                    <SelectItem value="Foliar">🌿 Foliar</SelectItem>
                    <SelectItem value="Biológico">🦠 Biológico</SelectItem>
                    <SelectItem value="Físico">🪨 Físico / Textura</SelectItem>
                    <SelectItem value="Outro">Outro Material</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Nº OS Laboratório</Label>
                <Input
                  placeholder="Ex: OS-2026-8942"
                  value={editFormData.labOsNumber || ""}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, labOsNumber: e.target.value }))}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Laboratório</Label>
                <Select 
                  value={editFormData.collaborator} 
                  onValueChange={(val) => setEditFormData(prev => ({ ...prev, collaborator: val }))}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {collaboratorsConfig.map(c => (
                      <SelectItem key={c.id} value={c.name}>{c.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label>Quantidade Amostras</Label>
                <Input
                  type="number"
                  min="1"
                  value={editFormData.quantity}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2">
              <div>
                <Label className="text-[11px]">Data de Envio</Label>
                <Input
                  type="date"
                  value={editFormData.sendDate}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, sendDate: e.target.value }))}
                  className="text-xs"
                />
              </div>

              <div>
                <Label className="text-[11px]">Data Recebimento</Label>
                <Input
                  type="date"
                  value={editFormData.receiptDate}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, receiptDate: e.target.value }))}
                  className="text-xs"
                />
              </div>

              <div>
                <Label className="text-[11px]">Data Conclusão</Label>
                <Input
                  type="date"
                  value={editFormData.completionDate}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, completionDate: e.target.value }))}
                  className="text-xs"
                />
              </div>
            </div>

            <div>
              <Label>Status</Label>
              <Select 
                value={editFormData.status} 
                onValueChange={(val: any) => setEditFormData(prev => ({ ...prev, status: val }))}
              >
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="Pendente">Pendente</SelectItem>
                  <SelectItem value="Enviado">Enviado</SelectItem>
                  <SelectItem value="Recebido">Recebido</SelectItem>
                  <SelectItem value="Executando">Executando</SelectItem>
                  <SelectItem value="Finalizado">Finalizado</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-end space-x-2 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setShowEditModal(false)}>
                Cancelar
              </Button>
              <Button type="submit" className="bg-green-600 hover:bg-green-700">
                Salvar Alterações
              </Button>
            </div>
          </form>
        </DialogContent>
      </Dialog>
      <ImportOrderAnalysesDialog
        open={showImportModal}
        onOpenChange={setShowImportModal}
        existingAnalyses={analyses}
        laboratories={collaboratorsConfig}
        onImported={fetchData}
      />
      <SampleLabelsDialog
        open={showLabelsModal}
        onOpenChange={setShowLabelsModal}
      />
      <DeleteConfirmDialog
        open={!!analysisToDelete}
        onOpenChange={(op) => !op && setAnalysisToDelete(null)}
        onConfirm={() => {
          if (analysisToDelete) {
            handleDelete(analysisToDelete.id);
            setAnalysisToDelete(null);
          }
        }}
        title="Excluir Lançamento de Análise"
        description={`Tem certeza que deseja excluir o lançamento de "${analysisToDelete?.analysisName}" do cliente ${analysisToDelete?.clientName || 'selecionado'}? Esta ação removerá o registro do sistema.`}
      />
    </div>
  );
};

export default AnalisesPrincipalPage;