import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { DecimalInput } from "@/components/ui/decimal-input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Order } from "@/hooks/useOrders";
import { CustomerSelect } from "../farms/CustomerSelect";
import { CustomersForm } from "../customers/CustomersForm";
import { FarmForm } from "../farms/FarmForm";
import { PlotForm } from "../farms/PlotForm";
import { Farm, Plot } from "@/types/farm";
import { FarmSelect } from "./FarmSelect";
import { PlotSelect } from "./PlotSelect";
import { ConferenciaServiceForm } from "./ConferenciaServiceForm";
import { FoliarServiceForm } from "./FoliarServiceForm";
import { CompactionServiceForm } from "./CompactionServiceForm";
import { DroneMappingServiceForm } from "./DroneMappingServiceForm";
import { ATVServiceForm } from "./ATVServiceForm";
import { SoilSamplingServiceForm } from "./SoilSamplingServiceForm";
import { DroneSprayingServiceForm } from "./DroneSprayingServiceForm";
import { EqualizaServiceForm } from "./EqualizaServiceForm";
import { ProductOrderForm } from "./ProductOrderForm";
import { PlannedSchedulesSection } from "./PlannedSchedulesSection";
import { PlannedPaymentSchedulesSection } from "./PlannedPaymentSchedulesSection";
import React, { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/services/api";
import { useClients } from "@/hooks/useClients";
import { useFarms } from "@/hooks/useFarms";
import { useServices } from "@/hooks/useServices";
import { useToast } from "@/hooks/use-toast";
import { Plus } from "lucide-react";

interface OrderFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editingOrder: Order | null;
  formData: Order;
  onInputChange: (field: keyof Order, value: any) => void;
  onSubmit: (e: React.FormEvent) => void;
  onCancel: () => void;
}

export const OrderForm = ({
  open,
  onOpenChange,
  editingOrder,
  formData,
  onInputChange,
  onSubmit,
  onCancel,
}: OrderFormProps) => {
  const [selectedPlotIds, setSelectedPlotIds] = React.useState<string[]>(() => {
    if (editingOrder && (editingOrder as any).plots && Array.isArray((editingOrder as any).plots)) {
      return (editingOrder as any).plots.map((p: any) => p.id || p);
    }
    return ["todos"];
  });
  const [isConferenciaAllPlotsSelected, setIsConferenciaAllPlotsSelected] = React.useState<boolean>(false);
  const { clients, addClient } = useClients();
  const { farms, addFarm, addPlot } = useFarms();
  const { services: catalogServices } = useServices();
  const { toast } = useToast();

  // Estados para cadastro rápido sem sair do pedido (reutilizando CustomersForm, FarmForm e PlotForm oficiais)
  const [showQuickClient, setShowQuickClient] = useState(false);

  const [showQuickFarm, setShowQuickFarm] = useState(false);
  const [quickFarmForm, setQuickFarmForm] = useState<Farm>({
    id: "",
    clientId: "",
    clientName: "",
    name: "",
    area: "",
    city: "",
    state: "PR",
    contact: "",
    status: "Ativo",
    plots: [],
    registration: "",
    lot: "",
    responsible_name: "",
    responsible_cpf: "",
  });

  const [showQuickPlot, setShowQuickPlot] = useState(false);
  const [quickPlotForm, setQuickPlotForm] = useState<Plot>({
    id: "",
    name: "",
    area: "",
    status: "Ativo",
    city: "",
    state: "PR",
    registration: "",
    lot: "",
    responsible_name: "",
    responsible_cpf: "",
  });

  const openQuickFarmModal = () => {
    const selectedClientObj = clients.find(c => c.id === formData.clientId);
    setQuickFarmForm({
      id: "",
      clientId: formData.clientId || "",
      clientName: selectedClientObj?.name || "",
      name: "",
      area: "",
      city: selectedClientObj?.city || "",
      state: selectedClientObj?.state || "PR",
      contact: selectedClientObj?.phone || "",
      status: "Ativo",
      plots: [],
      registration: "",
      lot: "",
      responsible_name: "",
      responsible_cpf: "",
    });
    setShowQuickFarm(true);
  };

  const openQuickPlotModal = () => {
    const selectedFarmObj = farms.find(f => f.id === formData.farmId);
    setQuickPlotForm({
      id: "",
      name: "",
      area: "",
      status: "Ativo",
      city: selectedFarmObj?.city || "",
      state: selectedFarmObj?.state || "PR",
      registration: "",
      lot: "",
      responsible_name: "",
      responsible_cpf: "",
    });
    setShowQuickPlot(true);
  };

  const { data: systemUsers = [] } = useQuery<any[]>({
    queryKey: ["system-users"],
    queryFn: async () => {
      try {
        const res = await api.get<any[]>("/users");
        return Array.isArray(res) ? res : [];
      } catch {
        return [];
      }
    },
    staleTime: 1000 * 60 * 5,
  });

  const handleResponsibleChange = (selectedUserId: string) => {
    const selected = systemUsers.find((u) => u.id === selectedUserId);
    onInputChange("responsibleId", selectedUserId);
    if (selected?.name) {
      onInputChange("responsibleName", selected.name);
    }
  };

  React.useEffect(() => {
    if (open && systemUsers.length > 0 && !formData.responsibleId) {
      const defaultUser = systemUsers.find((u) => u.id === formData.creatorId) || systemUsers[0];
      if (defaultUser) {
        onInputChange("responsibleId", defaultUser.id);
        onInputChange("responsibleName", defaultUser.name);
      }
    }
  }, [open, systemUsers, formData.responsibleId, formData.creatorId]);

  const availableFarms = useMemo(() => {
    if (!formData.clientId) return [];
    return farms.filter(farm => farm.clientId === formData.clientId);
  }, [farms, formData.clientId]);

  const availablePlots = useMemo(() => {
    if (!formData.farmId) return [];
    const selectedFarm = farms.find(farm => farm.id === formData.farmId);
    return selectedFarm ? selectedFarm.plots : [];
  }, [farms, formData.farmId]);

  // Sempre arredonda para exatamente 2 casas decimais
  const currentFarmTotalAlqueires = useMemo(() => {
    if (!formData.farmId) return 0;
    const selectedFarm = farms.find(farm => farm.id === formData.farmId);
    if (selectedFarm) {
      const farmArea = parseFloat(selectedFarm.area || "0") || 0;
      const plotsSum = selectedFarm.plots?.reduce((sum, p) => sum + (parseFloat(p.area || "0") || 0), 0) || 0;
      const totalAreaHectares = farmArea > 0 ? farmArea : plotsSum;
      return Number((totalAreaHectares / 2.42).toFixed(2));
    }
    return 0;
  }, [farms, formData.farmId]);

  const calculatedAlqueires = useMemo(() => {
    const ha = parseFloat(formData.area || "0") || 0;
    return Number((ha / 2.42).toFixed(2));
  }, [formData.area]);

  const availableServices = useMemo(() => {
    const active = catalogServices.filter(
      (s) => !s.status || s.status.toLowerCase() === "ativo"
    );
    if (active.length > 0) {
      return active.map((s) => ({
        id: s.id,
        name: s.name,
        valorAlqueire: Number(s.valuePerAlqueire || 0).toFixed(2),
        status: s.status || "Ativo",
      }));
    }
    return [
      { id: "1", name: "Amostragem de Solo (AP)", valorAlqueire: "345.12", status: "Ativo" },
      { id: "2", name: "Conferência", valorAlqueire: "71.67", status: "Ativo" },
      { id: "3", name: "Coleta Foliar", valorAlqueire: "18.00", status: "Ativo" },
      { id: "4", name: "Compactação de Solo", valorAlqueire: "361.11", status: "Ativo" },
      { id: "5", name: "Voo de Drone (Mapeamento)", valorAlqueire: "50.00", status: "Ativo" },
      { id: "6", name: "Pulverização com Drone", valorAlqueire: "240.00", status: "Ativo" },
      { id: "7", name: "Aplicação ATV", valorAlqueire: "315.00", status: "Ativo" },
      { id: "8", name: "Equaliza", valorAlqueire: "671.65", status: "Ativo" },
    ];
  }, [catalogServices]);

  const activeSpecializedService = useMemo(() => {
    const valid = [
      "Conferência",
      "Coleta Foliar",
      "Compactação de Solo",
      "Voo de Drone (Mapeamento)",
      "Aplicação ATV",
      "Amostragem de Solo (AP)",
      "Pulverização",
      "Pulverização com Drone",
      "Sistema Equaliza",
      "Equaliza"
    ];
    if (valid.includes(formData.type)) return formData.type;
    if (formData.type === "Serviço" && valid.includes(formData.serviceName)) return formData.serviceName;
    return null;
  }, [formData.type, formData.serviceName]);

  const [serviceDueDate, setServiceDueDate] = React.useState<string>("");

  React.useEffect(() => {
    if (!open) {
      setSelectedPlotIds(["todos"]);
      setIsConferenciaAllPlotsSelected(false);
      setServiceDueDate("");
    } else if (editingOrder && (editingOrder as any).plots && Array.isArray((editingOrder as any).plots)) {
      setSelectedPlotIds((editingOrder as any).plots.map((p: any) => p.id || p));
    }
  }, [open, editingOrder]);

  const handleValuesChange = React.useCallback((calculatedValue: number) => {
    const formatted = calculatedValue.toFixed(2);
    const currentVal = parseFloat(formData.value || "0") || 0;
    // Previne loops de re-renderização: só atualiza se houver diferença real >= 1 centavo
    if (Math.abs(currentVal - calculatedValue) >= 0.01) {
      onInputChange("value", formatted);
    }
  }, [formData.value, onInputChange]);

  const handleQuickCreateClient = async (clientData: any) => {
    try {
      const created = await addClient(clientData);
      if (created?.id) {
        handleCustomerChange(created.id);
      }
      setShowQuickClient(false);
    } catch {
      // toast handled by hook
    }
  };

  const handleQuickFarmInputChange = (field: keyof Farm, value: string) => {
    if (field === "clientId") {
      const c = clients.find(cl => cl.id === value);
      setQuickFarmForm(prev => ({ ...prev, clientId: value, clientName: c?.name || "" }));
    } else {
      setQuickFarmForm(prev => ({ ...prev, [field]: value }));
    }
  };

  const handleQuickCreateFarm = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const selectedClientObj = clients.find(c => c.id === (quickFarmForm.clientId || formData.clientId));
      const created = await addFarm({
        ...quickFarmForm,
        clientId: quickFarmForm.clientId || formData.clientId,
        clientName: selectedClientObj?.name || quickFarmForm.clientName || "",
        area: quickFarmForm.area || "0",
        status: quickFarmForm.status || "Ativo",
      });
      if (created?.id) {
        if (created.clientId && created.clientId !== formData.clientId) {
          onInputChange("clientId", created.clientId);
        }
        onInputChange("farmId", created.id);
        setSelectedPlotIds(["todos"]);
        const areaNum = parseFloat(created.area || quickFarmForm.area || "0") || 0;
        onInputChange("area", areaNum > 0 ? areaNum.toFixed(2) : "");
        onInputChange("plots", []);
        setIsConferenciaAllPlotsSelected(true);
      }
      setShowQuickFarm(false);
    } catch {
      // toast handled by hook
    }
  };

  const handleQuickCreatePlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.farmId) return;
    try {
      const created = await addPlot(formData.farmId, {
        ...quickPlotForm,
        status: quickPlotForm.status || "Ativo",
      });
      if (created?.id) {
        const nextPlots = [...availablePlots, created];
        const nextIds = selectedPlotIds.includes("todos")
          ? [created.id]
          : [...selectedPlotIds, created.id];
        setSelectedPlotIds(nextIds);
        const selectedObjects = nextPlots.filter(p => nextIds.includes(p.id));
        const totalArea = selectedObjects.reduce((s, p) => s + (parseFloat(p.area || "0") || 0), 0);
        onInputChange("plots", selectedObjects);
        onInputChange("area", totalArea.toFixed(2));
        setIsConferenciaAllPlotsSelected(false);
      }
      setShowQuickPlot(false);
    } catch {
      // toast handled by hook
    }
  };

  const handleCustomerChange = (id: string) => {
    onInputChange("clientId", id);
    onInputChange("farmId", "");
    setSelectedPlotIds(["todos"]);
    onInputChange("area", "");
    onInputChange("plots", []);
    setIsConferenciaAllPlotsSelected(false);
  };

  const handleFarmChange = (id: string) => {
    onInputChange("farmId", id);
    setSelectedPlotIds(["todos"]);
    const selectedFarm = farms.find(farm => farm.id === id);
    if (selectedFarm) {
      const farmArea = parseFloat(selectedFarm.area || "0") || 0;
      const plotsSum = selectedFarm.plots?.reduce((sum, p) => sum + (parseFloat(p.area || "0") || 0), 0) || 0;
      const totalArea = farmArea > 0 ? farmArea : plotsSum;
      onInputChange("area", totalArea.toFixed(2));
      onInputChange("plots", selectedFarm.plots || []);
      setIsConferenciaAllPlotsSelected(true);
    } else {
      onInputChange("area", "");
      onInputChange("plots", []);
      setIsConferenciaAllPlotsSelected(false);
    }
  };

  const handlePlotsChange = (plotIds: string[], selectedPlots: any[]) => {
    setSelectedPlotIds(plotIds);
    const selectedFarm = farms.find(f => f.id === formData.farmId);
    if (!selectedFarm) return;

    if (plotIds.includes("todos") || (selectedFarm.plots.length > 0 && plotIds.length === selectedFarm.plots.length)) {
      const farmArea = parseFloat(selectedFarm.area || "0") || 0;
      const plotsSum = selectedFarm.plots?.reduce((sum, p) => sum + (parseFloat(p.area || "0") || 0), 0) || 0;
      const totalArea = farmArea > 0 ? farmArea : plotsSum;
      onInputChange("area", totalArea.toFixed(2));
      onInputChange("plots", selectedFarm.plots || []);
      setIsConferenciaAllPlotsSelected(true);
    } else {
      const sumArea = selectedPlots.reduce((sum: number, p: any) => sum + (parseFloat(p.area || "0") || 0), 0);
      onInputChange("area", sumArea.toFixed(2));
      onInputChange("plots", selectedPlots);
      setIsConferenciaAllPlotsSelected(false);
    }
  };

  const renderFieldsByType = () => {
    switch (formData.type) {
      case "Produto":
        return (
          <ProductOrderForm
            key={`produto::${editingOrder?.id || "new"}`}
            initialProducts={editingOrder ? formData.productsData : undefined}
            onValuesChange={handleValuesChange}
            onProductsChange={(products) => onInputChange("productsData", products as any)}
          />
        );

      case "Serviço":
        return (
          <div>
            <Label htmlFor="service">Serviço</Label>
            <Select
              value={formData.serviceName}
              onValueChange={(value) => {
                onInputChange("serviceName", value);
                if (!editingOrder && value !== formData.serviceName) {
                  onInputChange("productsData", []);
                  onInputChange("schedules", []);
                  onInputChange("paymentSchedules", []);
                  onInputChange("value", "");
                  onInputChange("numericValue", 0);
                  onInputChange("serviceDetails", undefined);
                  onInputChange("contractYears", undefined);
                  setServiceDueDate("");
                }
              }}
            >
              <SelectTrigger>
                <SelectValue placeholder="Selecione um serviço" />
              </SelectTrigger>
              <SelectContent>
                {availableServices
                  .filter(service => service.status === "Ativo")
                  .map((service) => (
                    <SelectItem key={service.id} value={service.name}>
                      {service.name} - R$ {service.valorAlqueire}/alqueire
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        );

      default:
        return null;
    }
  };

  const isProductOrder = formData.type === "Produto";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {isProductOrder ? (
              <>
                <span className="p-1 rounded bg-primary/10 text-primary text-base">🛒</span>
                {editingOrder ? "Editar Pedido de Venda de Produtos" : "Novo Pedido - Venda de Produtos"}
              </>
            ) : (
              editingOrder ? "Editar Pedido" : "Novo Pedido de Serviço"
            )}
          </DialogTitle>
          <DialogDescription className="sr-only">
            {editingOrder ? "Formulário de edição do pedido" : "Formulário de criação de novo pedido"}
          </DialogDescription>
        </DialogHeader>
        <form key={open ? (editingOrder?.id || 'new-order-clean') : 'closed'} onSubmit={onSubmit} className="space-y-4">
          {/* Seletor de Tipo no Topo para adaptar a UX imediatamente */}
          <div>
            <Label htmlFor="type" className="font-semibold text-xs text-muted-foreground uppercase tracking-wider block mb-1.5">
              Tipo do Pedido
            </Label>
            <Select
              value={formData.type || ""}
              onValueChange={(value) => {
                if (!editingOrder && value !== formData.type) {
                  onInputChange("clientId", "");
                  onInputChange("farmId", "");
                  onInputChange("plots", []);
                  onInputChange("area", value === "Produto" ? "0" : "");
                  onInputChange("productsData", []);
                  onInputChange("schedules", []);
                  onInputChange("paymentSchedules", []);
                  onInputChange("value", "");
                  onInputChange("numericValue", 0);
                  onInputChange("serviceDetails", undefined);
                  onInputChange("contractYears", undefined);
                  onInputChange("notes", "");
                  setSelectedPlotIds(["todos"]);
                  setIsConferenciaAllPlotsSelected(false);
                  setServiceDueDate("");
                }
                onInputChange("type", value);
                if (value === "Produto") {
                  onInputChange("serviceName", "Venda de Produtos");
                  onInputChange("area", "0");
                } else if (value !== "Serviço") {
                  onInputChange("serviceName", value);
                } else {
                  onInputChange("serviceName", "");
                }
              }}
            >
              <SelectTrigger className="font-medium bg-background">
                <SelectValue placeholder="Selecione um tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Produto">🛒 Venda de Produto (Biológicos, Adjuvantes, Insumos)</SelectItem>
                <SelectItem value="Amostragem de Solo (AP)">Amostragem de Solo (AP)</SelectItem>
                <SelectItem value="Conferência">Conferência</SelectItem>
                <SelectItem value="Voo de Drone (Mapeamento)">Voo de Drone (Mapeamento)</SelectItem>
                <SelectItem value="Pulverização com Drone">Pulverização com Drone</SelectItem>
                <SelectItem value="Compactação de Solo">Compactação de Solo</SelectItem>
                <SelectItem value="Coleta Foliar">Coleta Foliar</SelectItem>
                <SelectItem value="Aplicação ATV">Aplicação ATV (Sistematização)</SelectItem>
                <SelectItem value="Equaliza">Equaliza</SelectItem>
                <SelectItem value="Serviço">Outro Serviço Avulso</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Vínculo de Cliente / Fazenda adaptado ao Tipo de Pedido */}
          {isProductOrder ? (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-3 border rounded-xl bg-muted/15">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label htmlFor="customer" className="font-medium text-xs">
                    Cliente Comprador <span className="text-red-500 font-bold">*</span>
                  </Label>
                  <button
                    type="button"
                    onClick={() => setShowQuickClient(true)}
                    className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:underline"
                  >
                    <Plus className="h-3 w-3" /> Novo
                  </button>
                </div>
                <CustomerSelect
                  value={formData.clientId}
                  onValueChange={handleCustomerChange}
                  customers={clients}
                  onCreateNew={() => setShowQuickClient(true)}
                />
              </div>
              <div>
                <div className="flex items-center justify-between mb-1">
                  <Label htmlFor="farm" className="font-medium text-xs">
                    Fazenda de Destino / Entrega <span className="text-xs text-muted-foreground font-normal">(Opcional)</span>
                  </Label>
                  {formData.clientId && (
                    <button
                      type="button"
                      onClick={openQuickFarmModal}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Nova
                    </button>
                  )}
                </div>
                <FarmSelect
                  value={formData.farmId}
                  onValueChange={handleFarmChange}
                  farms={availableFarms}
                  disabled={!formData.clientId}
                  onCreateNew={openQuickFarmModal}
                />
              </div>
              <div>
                <Label htmlFor="responsible" className="font-medium text-xs flex items-center justify-between">
                  <span>Responsável pelo Pedido</span>
                  {editingOrder && (editingOrder.creatorName || (editingOrder as any).userName) && (
                    <span className="text-[10px] text-muted-foreground font-normal">
                      Criador: {editingOrder.creatorName || (editingOrder as any).userName}
                    </span>
                  )}
                </Label>
                <Select
                  value={formData.responsibleId || ""}
                  onValueChange={handleResponsibleChange}
                >
                  <SelectTrigger id="responsible" className="mt-1 bg-background">
                    <SelectValue placeholder="Selecione o responsável" />
                  </SelectTrigger>
                  <SelectContent>
                    {systemUsers.map((u) => (
                      <SelectItem key={u.id} value={u.id}>
                        {u.name} {u.role ? `(${u.role})` : ""}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="customer">
                      Cliente <span className="text-red-500 font-bold">*</span>
                    </Label>
                    <button
                      type="button"
                      onClick={() => setShowQuickClient(true)}
                      className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:underline"
                    >
                      <Plus className="h-3 w-3" /> Novo Cliente
                    </button>
                  </div>
                  <CustomerSelect
                    value={formData.clientId}
                    onValueChange={handleCustomerChange}
                    customers={clients}
                    onCreateNew={() => setShowQuickClient(true)}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="farm">
                      Fazenda <span className="text-red-500 font-bold">*</span>
                    </Label>
                    {formData.clientId && (
                      <button
                        type="button"
                        onClick={openQuickFarmModal}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:underline"
                      >
                        <Plus className="h-3 w-3" /> Nova Fazenda
                      </button>
                    )}
                  </div>
                  <FarmSelect
                    value={formData.farmId}
                    onValueChange={handleFarmChange}
                    farms={availableFarms}
                    disabled={!formData.clientId}
                    onCreateNew={openQuickFarmModal}
                  />
                </div>
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <Label htmlFor="plot">Talhão(ões) do Pedido</Label>
                    {formData.farmId && (
                      <button
                        type="button"
                        onClick={openQuickPlotModal}
                        className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-primary hover:underline"
                      >
                        <Plus className="h-3 w-3" /> Novo Talhão
                      </button>
                    )}
                  </div>
                  <PlotSelect
                    selectedPlotIds={selectedPlotIds}
                    onPlotsChange={handlePlotsChange}
                    plots={availablePlots}
                    disabled={!formData.farmId}
                    onCreateNew={openQuickPlotModal}
                  />
                </div>
              </div>

              {/* Responsável pelo Pedido & Criador */}
              <div className="p-3 border rounded-xl bg-muted/15 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div className="w-full sm:w-1/2">
                  <Label htmlFor="responsible" className="font-medium text-xs flex items-center justify-between mb-1.5">
                    <span className="flex items-center gap-1.5 font-semibold">
                      👤 Responsável Atual pelo Pedido
                    </span>
                  </Label>
                  <Select
                    value={formData.responsibleId || ""}
                    onValueChange={handleResponsibleChange}
                  >
                    <SelectTrigger id="responsible" className="bg-background">
                      <SelectValue placeholder="Selecione o colaborador responsável" />
                    </SelectTrigger>
                    <SelectContent>
                      {systemUsers.map((u) => (
                        <SelectItem key={u.id} value={u.id}>
                          {u.name} {u.role ? `(${u.role})` : ""}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {editingOrder ? (
                  <div className="text-xs text-muted-foreground bg-background/80 px-3 py-2 rounded-lg border flex-1 w-full sm:w-auto">
                    <div>
                      Criado originalmente por:{" "}
                      <strong className="text-foreground">
                        {editingOrder.creatorName || (editingOrder as any).userName || "Administrador FarmFlow"}
                      </strong>
                    </div>
                    {editingOrder.responsibleName && editingOrder.creatorName && editingOrder.responsibleName !== editingOrder.creatorName && (
                      <div className="text-amber-700 mt-0.5">
                        ↳ Transferido para: <strong>{editingOrder.responsibleName}</strong>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-xs text-muted-foreground bg-background/60 px-3 py-2 rounded-lg border flex-1 w-full sm:w-auto">
                    <span>
                      O criador do pedido será registrado automaticamente e permanecerá no histórico mesmo se transferido no futuro.
                    </span>
                  </div>
                )}
              </div>

              {/* Resumo da Área Selecionada */}
              {formData.area && (
                <div className="flex gap-4 p-2.5 bg-muted/40 rounded-md border text-sm">
                  <div>
                    Área em Hectares: <strong>{parseFloat(formData.area).toFixed(2)} ha</strong>
                  </div>
                  <div className="border-l pl-4">
                    Área em Alqueires: <strong>{calculatedAlqueires.toFixed(2)} alq</strong>
                  </div>
                </div>
              )}
            </>
          )}

          {renderFieldsByType()}

          {formData.type === "Serviço" && Boolean(formData.serviceName) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="area">Área (ha)</Label>
                <DecimalInput
                  id="area"
                  value={formData.area}
                  onValueChange={(_, normalized) => onInputChange("area", normalized)}
                  placeholder="0,00"
                  required
                />
              </div>
              <div>
                <Label htmlFor="value">Valor Total (R$)</Label>
                <Input
                  id="value"
                  value={formData.value}
                  onChange={(e) => onInputChange("value", e.target.value)}
                  placeholder="R$ 0,00"
                  required
                />
              </div>
            </div>
          )}

          {/* Subformulários Especializados da Planilha Agronômica com Estabilização */}
          {activeSpecializedService === "Conferência" && (
            <ConferenciaServiceForm
              key={`conf::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
              initialAlqueires={calculatedAlqueires}
              initialNumAnalises={parseInt(formData.productsData?.[0]?.quantity?.toString() || "0")}
              totalFarmAlqueires={currentFarmTotalAlqueires}
              plots={formData.plots || []}
              onPlotsChange={(updatedPlots) => onInputChange("plots", updatedPlots)}
              onAreaChange={(areaHa) => {
                const cur = parseFloat(formData.area || "0") || 0;
                if (Math.abs(cur - areaHa) > 0.05) {
                  onInputChange("area", areaHa.toFixed(2));
                }
              }}
              onValuesChange={handleValuesChange}
              onAllPlotsSelectedChange={setIsConferenciaAllPlotsSelected}
              onProductsChange={(products) => onInputChange("productsData", products)}
              onDueDateChange={setServiceDueDate}
            />
          )}

          {activeSpecializedService === "Coleta Foliar" && (
            <FoliarServiceForm
              key={`foliar::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
              initialAlqueires={calculatedAlqueires}
              initialNumPontos={
                parseInt(
                  (formData.productsData?.find((p: any) => p.id === "analise_foliar")?.quantity ||
                   formData.productsData?.find((p: any) => p.id === "servico_foliar")?.points ||
                   "0").toString()
                )
              }
              totalFarmAlqueires={currentFarmTotalAlqueires}
              plots={formData.plots || []}
              onPlotsChange={(updatedPlots) => onInputChange("plots", updatedPlots)}
              onAreaChange={(areaHa) => {
                const cur = parseFloat(formData.area || "0") || 0;
                if (Math.abs(cur - areaHa) > 0.05) {
                  onInputChange("area", areaHa.toFixed(2));
                }
              }}
              onValuesChange={handleValuesChange}
              onProductsChange={(products) => onInputChange("productsData", products)}
              onDueDateChange={setServiceDueDate}
            />
          )}

          {activeSpecializedService === "Compactação de Solo" && (
            <CompactionServiceForm
              key={`comp::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
              initialNumPontos={parseInt(formData.productsData?.[0]?.quantity?.toString() || "4")}
              onValuesChange={handleValuesChange}
              onProductsChange={(products) => onInputChange("productsData", products)}
              onDueDateChange={setServiceDueDate}
            />
          )}

          {activeSpecializedService === "Voo de Drone (Mapeamento)" && (
            <DroneMappingServiceForm
              key={`dmap::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
              initialAlqueires={calculatedAlqueires}
              onAreaChange={(areaHa) => {
                const cur = parseFloat(formData.area || "0") || 0;
                if (Math.abs(cur - areaHa) > 0.05) {
                  onInputChange("area", areaHa.toFixed(2));
                }
              }}
              onValuesChange={handleValuesChange}
              onProductsChange={(products) => onInputChange("productsData", products)}
              onDueDateChange={setServiceDueDate}
            />
          )}

          {activeSpecializedService === "Aplicação ATV" && (
            <ATVServiceForm
              key={`atv::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
              initialDistanciaKm={40}
              initialAreaHa={parseFloat(formData.area || "0") || 0}
              plots={formData.plots || []}
              availablePlots={availablePlots}
              onAreaChange={(areaHa) => {
                const cur = parseFloat(formData.area || "0") || 0;
                if (Math.abs(cur - areaHa) > 0.05) {
                  onInputChange("area", areaHa.toFixed(2));
                }
              }}
              onPlotsChange={(updatedPlots) => onInputChange("plots", updatedPlots)}
              onValuesChange={handleValuesChange}
              onProductsChange={(products) => onInputChange("productsData", products)}
              onDueDateChange={setServiceDueDate}
            />
          )}

          {activeSpecializedService === "Amostragem de Solo (AP)" && (
            <SoilSamplingServiceForm
              key={`ap::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
              initialAlqueires={
                editingOrder && formData.productsData?.find((p: any) => p.id === 'servico_ap' || p.type === 'SERVICO_AP')?.quantity
                  ? Number(formData.productsData.find((p: any) => p.id === 'servico_ap' || p.type === 'SERVICO_AP').quantity)
                  : calculatedAlqueires
              }
              initialNumPontos={
                editingOrder && formData.productsData && formData.productsData.length > 0
                  ? formData.productsData
                    .filter((p: any) => p.id === 'analises_completa' || p.id === 'analises_macro' || p.type === 'MACRO+S+P_REM' || p.type === 'MACRO')
                    .reduce((sum: number, p: any) => sum + (parseInt(p.quantity?.toString() || "0") || 0), 0)
                  : 0
              }
              initialProducts={editingOrder ? formData.productsData : undefined}
              isEditing={!!editingOrder}
              onValuesChange={handleValuesChange}
              onAreaChange={(areaHa) => {
                const cur = parseFloat(formData.area || "0") || 0;
                if (Math.abs(cur - areaHa) > 0.05) {
                  onInputChange("area", areaHa.toFixed(2));
                }
              }}
              onProductsChange={(products) => onInputChange("productsData", products)}
              onDueDateChange={setServiceDueDate}
            />
          )}

          {(activeSpecializedService === "Pulverização" || activeSpecializedService === "Pulverização com Drone") && (
            <DroneSprayingServiceForm
              key={`dpulv::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
              initialAreaHa={parseFloat(formData.area) || 0}
              onAreaChange={(areaHa) => {
                const cur = parseFloat(formData.area || "0") || 0;
                if (Math.abs(cur - areaHa) > 0.05) {
                  onInputChange("area", areaHa.toFixed(2));
                }
              }}
              onValuesChange={handleValuesChange}
              onProductsChange={(products) => onInputChange("productsData", products)}
              onDueDateChange={setServiceDueDate}
            />
          )}

          {(activeSpecializedService === "Sistema Equaliza" || activeSpecializedService === "Equaliza") && (
            <EqualizaServiceForm
              key={`eq::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
              initialAlqueires={calculatedAlqueires}
              availablePlots={formData.plots || []}
              initialSchedules={editingOrder ? (formData.schedules as any) : undefined}
              initialPaymentSchedules={editingOrder ? (formData.paymentSchedules as any) : undefined}
              initialServiceDetails={
                editingOrder
                  ? formData.serviceDetails ||
                    (Array.isArray(formData.productsData)
                      ? formData.productsData.find((p: any) => p.id === "equaliza_contract")?.serviceDetails
                      : undefined)
                  : undefined
              }
              onValuesChange={handleValuesChange}
              onAreaChange={(areaHa) => {
                if (areaHa > 0) {
                  onInputChange("area", areaHa.toFixed(2));
                }
              }}
              onProductsChange={(products) => onInputChange("productsData", products)}
              onServiceDetailsChange={(details) => {
                onInputChange("serviceDetails", details);
                if (details.contractYears) {
                  onInputChange("contractYears", details.contractYears);
                }
                if (Array.isArray(details.autoPlannedSchedules)) {
                  onInputChange("schedules", details.autoPlannedSchedules);
                }
                if (Array.isArray(details.autoPlannedPayments)) {
                  onInputChange("paymentSchedules", details.autoPlannedPayments);
                }
              }}
            />
          )}

          {/* Agenda Prevista por Talhão para Todos os Serviços (Geração Automática de Agendamento Prévia) */}
          {Boolean(formData.type) && !isProductOrder && activeSpecializedService !== "Sistema Equaliza" && activeSpecializedService !== "Equaliza" && (
            <div className="mt-4">
              <PlannedSchedulesSection
                key={`sched::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
                plots={formData.plots || []}
                totalAreaHa={parseFloat(formData.area || "0") || 0}
                serviceName={formData.serviceName || formData.type || "Serviço"}
                schedules={formData.schedules || []}
                onSchedulesChange={(scheds) => onInputChange("schedules", scheds)}
                disabled={editingOrder ? editingOrder.status !== "Pendente" : false}
              />
            </div>
          )}

          {/* Agenda de Pagamento Prevista para Todos os Serviços e Vendas (exceto Equaliza que já possui cronograma plurianual) */}
          {Boolean(formData.type) && activeSpecializedService !== "Sistema Equaliza" && activeSpecializedService !== "Equaliza" && (
            <div className="mt-4">
              <PlannedPaymentSchedulesSection
                key={`pay::${formData.type}::${formData.serviceName}::${editingOrder?.id || "new"}`}
                totalValue={
                  parseFloat(
                    String(formData.value || "0")
                      .replace(/[R$\s]/g, "")
                      .replace(/\.(?=\d{3})/g, "")
                      .replace(",", ".")
                  ) || 0
                }
                defaultDueDate={serviceDueDate || undefined}
                serviceName={formData.serviceName || formData.type || "Serviço"}
                paymentSchedules={(formData as any).paymentSchedules || []}
                onPaymentSchedulesChange={(payScheds) => onInputChange("paymentSchedules", payScheds)}
                disabled={editingOrder ? editingOrder.status !== "Pendente" : false}
              />
            </div>
          )}

          {/* Exibição Clara do Total Calculado */}
          {activeSpecializedService && (
            <div className="mt-4 p-3 bg-muted/30 border rounded-md">
              <Label htmlFor="final-value" className="text-sm font-semibold">Valor Total Calculado do Pedido</Label>
              <Input
                id="final-value"
                value={`R$ ${parseFloat(formData.value || "0").toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`}
                readOnly
                className="bg-background font-bold text-lg text-primary mt-1"
              />
            </div>
          )}

          {editingOrder && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="status">Status</Label>
                <Select value={formData.status} onValueChange={(value) => onInputChange("status", value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Pendente">Pendente</SelectItem>
                    <SelectItem value="Em Andamento">Em Andamento</SelectItem>
                    <SelectItem value="Concluído">Concluído</SelectItem>
                    <SelectItem value="Cancelado">Cancelado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label htmlFor="payment">Pagamento</Label>
                <Select value={formData.payment} onValueChange={(value) => onInputChange("payment", value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Aguardando">Aguardando</SelectItem>
                    <SelectItem value="Parcial">Parcial</SelectItem>
                    <SelectItem value="Pago">Pago</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          )}

          <div className="sticky bottom-0 z-10 bg-background/95 backdrop-blur-sm flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-3 pb-1 border-t mt-2">
            {/* Resumo Dinâmico Sempre Visível */}
            <div className="flex items-center gap-3 text-xs flex-wrap">
              {!isProductOrder && calculatedAlqueires > 0 && (
                <div className="px-2.5 py-1 rounded-md bg-muted border text-muted-foreground">
                  Área: <strong className="text-foreground">{formData.area} ha</strong> ({calculatedAlqueires.toFixed(2)} alq)
                </div>
              )}
              <div className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-900">
                Total:{" "}
                <strong className="text-sm font-bold">
                  {formData.value
                    ? formData.value.includes("R$")
                      ? formData.value
                      : new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
                          parseFloat(String(formData.value).replace(",", ".")) || 0
                        )
                    : "R$ 0,00"}
                </strong>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2 w-full sm:w-auto">
              <Button type="button" variant="outline" onClick={onCancel} className="w-full sm:w-auto">
                Cancelar
              </Button>
              {(() => {
                const numArea = parseFloat(formData.area || "0");
                const hasValidProduct =
                  !isProductOrder ||
                  (Array.isArray(formData.productsData) &&
                    formData.productsData.some((p: any) => p.id && Number(p.quantity) > 0));

                const isFoliar = activeSpecializedService === "Coleta Foliar";
                const foliarHasPoints = !isFoliar || (
                  Array.isArray(formData.productsData) &&
                  formData.productsData.some((p: any) => p.id === "analise_foliar" && Number(p.quantity) > 0)
                );

                const isCompactacao = activeSpecializedService === "Compactação de Solo";
                const compactacaoHasPoints = !isCompactacao || (
                  Array.isArray(formData.productsData) &&
                  formData.productsData.some((p: any) => p.id === "compactacao_solo" && Number(p.quantity) > 0)
                );

                const numVal = Number(formData.numericValue) || parseFloat(String(formData.value || "0").replace(/[^\d.-]/g, "")) || 0;
                const hasValidServiceValue = numVal > 0;

                const isInvalid =
                  !formData.type ||
                  !formData.clientId ||
                  (!isProductOrder && (!formData.farmId || !formData.area || isNaN(numArea) || numArea <= 0)) ||
                  !hasValidProduct ||
                  !foliarHasPoints ||
                  !compactacaoHasPoints ||
                  !hasValidServiceValue;

                const getDisabledReason = () => {
                  if (!formData.type) return "Selecione o tipo do pedido para prosseguir";
                  if (isProductOrder && !formData.clientId) return "Selecione o cliente comprador para prosseguir";
                  if (!isProductOrder && !formData.clientId) return "Selecione o cliente para prosseguir";
                  if (!isProductOrder && !formData.farmId) return "Selecione a fazenda para prosseguir";
                  if (!isProductOrder && (!formData.area || isNaN(numArea) || numArea <= 0)) return "Informe uma área válida maior que zero";
                  if (!hasValidProduct) return "Adicione pelo menos um produto com quantidade maior que zero para prosseguir";
                  if (!foliarHasPoints) return "Informe o número de pontos de amostragem da coleta foliar";
                  if (!compactacaoHasPoints) return "Informe o número de pontos de compactação";
                  if (!hasValidServiceValue) return "O valor total do serviço deve ser maior que zero";
                  return "";
                };

                return (
                  <Button
                    type="submit"
                    disabled={isInvalid}
                    className="w-full sm:w-auto bg-green-600 hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed font-semibold shadow-sm"
                    title={getDisabledReason()}
                  >
                    {editingOrder
                      ? (isProductOrder ? "Atualizar Pedido de Venda" : "Atualizar Pedido")
                      : (isProductOrder ? "Concluir Pedido de Venda" : "Criar Pedido")}
                  </Button>
                );
              })()}
            </div>
          </div>
        </form>
      </DialogContent>

      {/* Modal Oficial de Cadastro de Cliente */}
      <CustomersForm
        open={showQuickClient}
        onOpenChange={setShowQuickClient}
        editingClient={null}
        onSave={handleQuickCreateClient}
        onUpdate={() => {}}
        onCancel={() => setShowQuickClient(false)}
      />

      {/* Modal Oficial de Cadastro de Fazenda */}
      <FarmForm
        open={showQuickFarm}
        onOpenChange={setShowQuickFarm}
        editingFarm={null}
        formData={quickFarmForm}
        onInputChange={handleQuickFarmInputChange}
        onSubmit={handleQuickCreateFarm}
        onCancel={() => setShowQuickFarm(false)}
      />

      {/* Modal Oficial de Cadastro de Talhão */}
      <Dialog open={showQuickPlot} onOpenChange={setShowQuickPlot}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Adicionar Talhão - {farms.find(f => f.id === formData.farmId)?.name || "Fazenda"}
            </DialogTitle>
            <DialogDescription className="sr-only">
              Formulário padrão para adicionar talhão à fazenda selecionada no pedido
            </DialogDescription>
          </DialogHeader>
          <PlotForm
            plotForm={quickPlotForm}
            setPlotForm={setQuickPlotForm}
            editingPlot={null}
            onSubmit={handleQuickCreatePlot}
            onCancel={() => setShowQuickPlot(false)}
            hideHeader
          />
        </DialogContent>
      </Dialog>
    </Dialog>
  );
};
