import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSafeQueryClient } from "@/hooks/useSafeQueryClient";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Users,
  MapPin,
  FileText,
  Calendar,
  DollarSign,
  TrendingUp,
  PlusCircle,
  ArrowRight,
  CheckCircle2,
  Clock,
  AlertCircle,
  XCircle,
} from "lucide-react";
import { useCounterAnimation } from "@/hooks/useCounterAnimation";
import { api } from "@/services/api";
import { formatDateBR } from "@/lib/utils";
import { useAuth } from "@/hooks/useAuth";

const AnimatedValue = ({
  value,
  prefix = "",
  suffix = "",
  decimals = 0,
}: {
  value: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
}) => {
  const animatedCount = useCounterAnimation(Math.round(value * Math.pow(10, decimals)), 1500);
  const displayValue = decimals > 0 ? animatedCount / Math.pow(10, decimals) : animatedCount;

  const formatNumber = (num: number) => {
    return num.toLocaleString("pt-BR", {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
  };

  return (
    <span>
      {prefix}
      {formatNumber(displayValue)}
      {suffix}
    </span>
  );
};

interface DashboardStats {
  activeClients: number;
  registeredFarms: number;
  pendingOrders: number;
  scheduledExecutions: number;
  monthlyRevenue: number;
  workedHectares: number;
}

interface OrderItem {
  id: string;
  order_number?: string;
  client?: { name: string };
  farm?: { name: string };
  service_name?: string;
  type?: string;
  area?: number;
  executed_area?: number;
  value?: number;
  status: string;
  payment?: string;
  created_at?: string;
}

interface DashboardHomeProps {
  onNavigate?: (pageId: string) => void;
  canNavigate?: (pageId: string) => boolean;
}

const DashboardHome = ({ onNavigate, canNavigate = () => true }: DashboardHomeProps) => {
  const { canView, canEdit } = useAuth();
  const canSeeFinancial = canView("financial") && canNavigate("financial");
  const queryClient = useSafeQueryClient();
  const { data: rawData } = useQuery({
    queryKey: ["dashboard-summary"],
    queryFn: async () => {
      const [clients, farms, orders] = await Promise.all([
        api.get<any[]>("/clients").catch(() => []),
        api.get<any[]>("/farms").catch(() => []),
        api.get<any[]>("/orders").catch(() => []),
      ]);
      return {
        clients: Array.isArray(clients) ? clients : [],
        farms: Array.isArray(farms) ? farms : [],
        orders: Array.isArray(orders) ? (orders as OrderItem[]) : [],
      };
    },
  }, queryClient);

  const {
    stats,
    recentActivities,
    upcomingExecutions,
    recentOrders,
    statusDistribution,
  } = useMemo(() => {
    const clientsList = rawData?.clients || [];
    const farmsList = rawData?.farms || [];
    const ordersList = rawData?.orders || [];

    const pendingOrdersCount = ordersList.filter(
      (o) => o.status === "Pendente" || o.status === "Pending"
    ).length;
    const concluidosCount = ordersList.filter(
      (o) => o.status === "Concluído" || o.status === "Concluido"
    ).length;
    const emAndamentoCount = ordersList.filter(
      (o) => o.status === "Em Andamento" || o.status === "Aprovado"
    ).length;
    const canceladosCount = ordersList.filter((o) => o.status === "Cancelado").length;

    let scheduledCount = 0;
    const upcomingList: any[] = [];
    ordersList
      .filter((o) => o.status !== "Cancelado")
      .forEach((order) => {
        const scheds = Array.isArray((order as any).schedules) ? (order as any).schedules : [];
        scheduledCount += scheds.length;
        scheds.forEach((s: any) => {
          const matchingPlot = Array.isArray((order as any).plots)
            ? (order as any).plots.find((p: any) => p.id === s.plotId || p.name === s.plotName)
            : undefined;
          const areaNum = Number(s.plotArea ?? s.area ?? matchingPlot?.area ?? order.area) || 0;
          const plotLabel = s.plotName || matchingPlot?.name;
          upcomingList.push({
            id: s.id || Math.random().toString(),
            service: order.service_name || order.type || "Serviço",
            area: areaNum > 0 ? `${areaNum.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha` : "-",
            farmName: `${order.farm?.name || "Fazenda"}${plotLabel ? ` • ${plotLabel}` : ""}`,
            date: s.scheduledDate ? formatDateBR(s.scheduledDate) : "A definir",
          });
        });
      });

    const totalRevenue = ordersList
      .filter((o) => o.status !== "Cancelado" && (o.status === "Concluído" || o.payment === "Pago"))
      .reduce((sum, o) => sum + (Number(o.value) || 0), 0);

    const totalHectares = ordersList
      .filter((o) => o.status !== "Cancelado")
      .reduce((sum, o) => sum + (Number(o.executed_area) || 0), 0);

    return {
      stats: {
        activeClients: clientsList.length,
        registeredFarms: farmsList.length,
        pendingOrders: pendingOrdersCount,
        scheduledExecutions: scheduledCount,
        monthlyRevenue: totalRevenue,
        workedHectares: Math.round(totalHectares * 10) / 10,
      },
      statusDistribution: {
        concluidos: concluidosCount,
        emAndamento: emAndamentoCount,
        pendentes: pendingOrdersCount,
        cancelados: canceladosCount,
        total: ordersList.length,
      },
      recentActivities: clientsList.slice(0, 5).map((c) => ({
        action: c.name,
        time: c.created_at ? new Date(c.created_at).toLocaleDateString("pt-BR") : "Recentemente",
        user: c.name,
      })),
      upcomingExecutions: upcomingList.slice(0, 4),
      recentOrders: ordersList.slice(0, 5),
    };
  }, [rawData]);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "Concluído":
      case "Concluido":
        return <Badge className="bg-emerald-100 text-emerald-800 hover:bg-emerald-200 border-none font-medium whitespace-nowrap">Concluído</Badge>;
      case "Em Andamento":
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-200 border-none font-medium whitespace-nowrap">Em Andamento</Badge>;
      case "Aprovado":
        return <Badge className="bg-indigo-100 text-indigo-800 hover:bg-indigo-200 border-none font-medium whitespace-nowrap">Aprovado</Badge>;
      case "Cancelado":
        return <Badge className="bg-rose-100 text-rose-800 hover:bg-rose-200 border-none font-medium whitespace-nowrap">Cancelado</Badge>;
      default:
        return <Badge className="bg-amber-100 text-amber-800 hover:bg-amber-200 border-none font-medium whitespace-nowrap">Pendente</Badge>;
    }
  };

  const dashboardCards = [
    {
      title: "Clientes Ativos",
      value: stats.activeClients,
      description: "Total cadastrado",
      icon: Users,
      color: "text-blue-600",
      bgLight: "bg-blue-50/80"
    },
    {
      title: "Fazendas Cadastradas",
      value: stats.registeredFarms,
      description: "Total cadastrado",
      icon: MapPin,
      color: "text-green-600",
      bgLight: "bg-green-50/80"
    },
    {
      title: "Pedidos Pendentes",
      value: stats.pendingOrders,
      description: "Para aprovação",
      icon: FileText,
      color: "text-orange-600",
      bgLight: "bg-orange-50/80"
    },
    {
      title: "Execuções Agendadas",
      value: stats.scheduledExecutions,
      description: "Próximos dias",
      icon: Calendar,
      color: "text-purple-600",
      bgLight: "bg-purple-50/80"
    },
    ...(canSeeFinancial
      ? [{
          title: "Faturamento Real",
          value: stats.monthlyRevenue,
          prefix: "R$ ",
          decimals: 2,
          description: "Pedidos concluídos / pagos",
          icon: DollarSign,
          color: "text-emerald-600",
          bgLight: "bg-emerald-50/80"
        }]
      : []),
    {
      title: "Hectares Trabalhados",
      value: stats.workedHectares,
      suffix: " ha",
      description: "Total executado",
      icon: TrendingUp,
      color: "text-cyan-600",
      bgLight: "bg-cyan-50/80"
    }
  ];

  return (
    <div className="space-y-6 w-full">
      {/* Page Title & Subtitle */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">Visão geral em tempo real da Preciza Agricultura de Precisão</p>
        </div>
        <div className="flex items-center gap-2">
          {onNavigate && canNavigate("orders") && canEdit("orders") && (
            <Button
              onClick={() => onNavigate("orders")}
              className="bg-green-700 hover:bg-green-800 text-white shadow-sm gap-2"
            >
              <PlusCircle className="h-4 w-4" />
              Novo Pedido
            </Button>
          )}
        </div>
      </div>

      {/* KPI Cards: 1 col on mobile, 2 on sm, 3 on md/lg, 6 on 2xl/xl */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6 gap-4">
        {dashboardCards.map((card, index) => (
          <Card key={index} className="shadow-sm hover:shadow-md transition-all duration-200 border-slate-200/80 bg-white">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-xs sm:text-sm font-medium text-slate-600 truncate">{card.title}</CardTitle>
              <div className={`p-1.5 rounded-md ${card.bgLight}`}>
                <card.icon className={`h-4 w-4 ${card.color}`} />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight">
                <AnimatedValue
                  value={card.value}
                  prefix={card.prefix || ""}
                  suffix={card.suffix || ""}
                  decimals={(card as any).decimals || 0}
                />
              </div>
              <p className="text-xs text-slate-500 mt-1 truncate">{card.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Operations & Activities: 3-column balanced grid on widescreen */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6 w-full">
        {/* Atividades Recentes */}
        <Card className="shadow-sm border-slate-200/80 bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-slate-900">Atividades Recentes</CardTitle>
                <CardDescription className="text-xs text-slate-500">Últimos clientes cadastrados</CardDescription>
              </div>
              {onNavigate && canNavigate("customers") && (
                <Button variant="ghost" size="sm" onClick={() => onNavigate("customers")} className="text-xs text-green-700 hover:text-green-800 p-0 h-auto font-medium">
                  Ver clientes <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {recentActivities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground gap-1.5">
                <Users className="h-6 w-6 text-muted-foreground/40" />
                <p className="text-sm font-medium text-slate-600">Nenhuma atividade recente</p>
                <p className="text-xs text-muted-foreground">Novos clientes cadastrados aparecerão aqui.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {recentActivities.map((activity, index) => (
                  <div key={index} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50/80 border border-slate-100 hover:bg-slate-100/80 transition-colors text-xs sm:text-sm">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-700 font-semibold text-xs flex items-center justify-center shrink-0">
                        {activity.user ? activity.user.slice(0, 2).toUpperCase() : "CL"}
                      </div>
                      <div className="min-w-0">
                        <p className="font-medium text-slate-800 truncate">{activity.action}</p>
                        <p className="text-[11px] text-slate-500">Cliente cadastrado</p>
                      </div>
                    </div>
                    <span className="text-slate-400 text-xs shrink-0 ml-2">{activity.time}</span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Próximas Execuções */}
        <Card className="shadow-sm border-slate-200/80 bg-white">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-base font-semibold text-slate-900">Próximas Execuções</CardTitle>
                <CardDescription className="text-xs text-slate-500">Serviços agendados no campo</CardDescription>
              </div>
              {onNavigate && canNavigate("schedule") && (
                <Button variant="ghost" size="sm" onClick={() => onNavigate("schedule")} className="text-xs text-purple-700 hover:text-purple-800 p-0 h-auto font-medium">
                  Ver agenda <ArrowRight className="h-3 w-3 ml-1" />
                </Button>
              )}
            </div>
          </CardHeader>
          <CardContent>
            {upcomingExecutions.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground gap-1.5">
                <Calendar className="h-6 w-6 text-muted-foreground/40" />
                <p className="text-sm font-medium text-slate-600">Nenhuma execução agendada</p>
                <p className="text-xs text-muted-foreground">Serviços com datas definidas na Agenda aparecerão aqui.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {upcomingExecutions.map((execution, index) => (
                  <div key={index} className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50/80 border border-slate-100 hover:bg-slate-100/80 transition-colors text-xs sm:text-sm">
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 truncate">{execution.service}</p>
                      <p className="text-xs text-slate-500 truncate">{execution.farmName} • {execution.area}</p>
                    </div>
                    <span className="text-xs font-semibold px-2 py-1 rounded bg-purple-100 text-purple-800 shrink-0 ml-2">
                      {execution.date}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Status dos Pedidos & Ações Rápidas */}
        <Card className="shadow-sm border-slate-200/80 bg-white">
          <CardHeader className="pb-3">
            <CardTitle className="text-base font-semibold text-slate-900">Visão Geral dos Pedidos</CardTitle>
            <CardDescription className="text-xs text-slate-500">Distribuição operacional</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="p-3 rounded-lg bg-emerald-50/70 border border-emerald-100">
                <div className="flex items-center gap-1.5 text-emerald-800 font-semibold mb-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Concluídos
                </div>
                <div className="text-lg font-bold text-emerald-900">{statusDistribution.concluidos}</div>
              </div>
              <div className="p-3 rounded-lg bg-blue-50/70 border border-blue-100">
                <div className="flex items-center gap-1.5 text-blue-800 font-semibold mb-1">
                  <Clock className="h-3.5 w-3.5" /> Em Andamento
                </div>
                <div className="text-lg font-bold text-blue-900">{statusDistribution.emAndamento}</div>
              </div>
              <div className="p-3 rounded-lg bg-amber-50/70 border border-amber-100">
                <div className="flex items-center gap-1.5 text-amber-800 font-semibold mb-1">
                  <AlertCircle className="h-3.5 w-3.5" /> Pendentes
                </div>
                <div className="text-lg font-bold text-amber-900">{statusDistribution.pendentes}</div>
              </div>
              <div className="p-3 rounded-lg bg-rose-50/70 border border-rose-100">
                <div className="flex items-center gap-1.5 text-rose-800 font-semibold mb-1">
                  <XCircle className="h-3.5 w-3.5" /> Cancelados
                </div>
                <div className="text-lg font-bold text-rose-900">{statusDistribution.cancelados}</div>
              </div>
            </div>

            {/* Quick Actions Shortcuts */}
            {onNavigate && (
              (canNavigate("customers") && canEdit("customers")) ||
              (canNavigate("farms") && canEdit("farms")) ||
              canNavigate("schedule") ||
              canNavigate("financial")
            ) && (
              <div className="pt-2 border-t border-slate-100 space-y-2">
                <span className="text-xs font-semibold text-slate-500 block">Atalhos Operacionais</span>
                <div className="grid grid-cols-2 gap-2">
                  {canNavigate("customers") && canEdit("customers") && (
                    <Button variant="outline" size="sm" onClick={() => onNavigate("customers")} className="text-xs justify-start h-8">
                      <Users className="h-3.5 w-3.5 mr-1.5 text-blue-600" /> + Cliente
                    </Button>
                  )}
                  {canNavigate("farms") && canEdit("farms") && (
                    <Button variant="outline" size="sm" onClick={() => onNavigate("farms")} className="text-xs justify-start h-8">
                      <MapPin className="h-3.5 w-3.5 mr-1.5 text-green-600" /> + Fazenda
                    </Button>
                  )}
                  {canNavigate("schedule") && (
                    <Button variant="outline" size="sm" onClick={() => onNavigate("schedule")} className="text-xs justify-start h-8">
                      <Calendar className="h-3.5 w-3.5 mr-1.5 text-purple-600" /> Agenda
                    </Button>
                  )}
                  {canNavigate("financial") && (
                    <Button variant="outline" size="sm" onClick={() => onNavigate("financial")} className="text-xs justify-start h-8">
                      <DollarSign className="h-3.5 w-3.5 mr-1.5 text-emerald-600" /> Financeiro
                    </Button>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Orders Overview Table: Fills widescreen naturally */}
      <Card className="shadow-sm border-slate-200/80 bg-white">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-base font-semibold text-slate-900">Últimos Pedidos Cadastrados</CardTitle>
              <CardDescription className="text-xs text-slate-500">Acompanhamento rápido de serviços recentes</CardDescription>
            </div>
            {onNavigate && canNavigate("orders") && (
              <Button variant="outline" size="sm" onClick={() => onNavigate("orders")} className="text-xs gap-1.5 font-medium">
                Ver todos os pedidos <ArrowRight className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </CardHeader>
        <CardContent>
          {recentOrders.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground gap-2">
              <FileText className="h-8 w-8 text-muted-foreground/40" />
              <p className="text-sm font-medium text-slate-700">Nenhum pedido recente</p>
              <p className="text-xs text-muted-foreground">
                Crie um novo pedido para começar a acompanhar o fluxo operacional.
              </p>
            </div>
          ) : (
            <>
              {/* Visão Mobile em Cards */}
              <div className="space-y-3 md:hidden">
                {recentOrders.map((order) => (
                  <div key={order.id} className="p-3 rounded-lg border border-slate-200 bg-slate-50/60 space-y-2 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-slate-900 truncate">{order.client?.name || "-"}</p>
                        <p className="text-slate-500 truncate">{order.farm?.name || "-"}</p>
                      </div>
                      {getStatusBadge(order.status)}
                    </div>
                    <div className="flex items-center justify-between pt-1 border-t border-slate-200/70">
                      <span className="text-slate-700 font-medium">{order.service_name || order.type || "-"}</span>
                      <span className="text-slate-500">
                        {order.area ? `${Number(order.area).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha` : "-"}
                      </span>
                    </div>
                    {canSeeFinancial && (
                      <div className="flex justify-end font-bold text-slate-900 text-sm">
                        {order.value ? `R$ ${Number(order.value).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "R$ 0,00"}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              {/* Visão Desktop em Tabela */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-xs sm:text-sm text-left">
                  <thead>
                    <tr className="border-b border-slate-100 text-slate-400 text-xs font-medium">
                      <th className="pb-2">Cliente</th>
                      <th className="pb-2">Fazenda</th>
                      <th className="pb-2">Serviço</th>
                      <th className="pb-2">Área Total</th>
                      {canSeeFinancial && <th className="pb-2">Valor</th>}
                      <th className="pb-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {recentOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-2.5 font-medium text-slate-800">{order.client?.name || "-"}</td>
                        <td className="py-2.5 text-slate-600">{order.farm?.name || "-"}</td>
                        <td className="py-2.5 text-slate-700 font-medium">{order.service_name || order.type || "-"}</td>
                        <td className="py-2.5 text-slate-600 whitespace-nowrap">
                          {order.area ? `${Number(order.area).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ha` : "-"}
                        </td>
                        {canSeeFinancial && (
                          <td className="py-2.5 font-semibold text-slate-900 whitespace-nowrap">
                            {order.value ? `R$ ${Number(order.value).toLocaleString("pt-BR", { minimumFractionDigits: 2 })}` : "R$ 0,00"}
                          </td>
                        )}
                        <td className="py-2.5">{getStatusBadge(order.status)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DashboardHome;
