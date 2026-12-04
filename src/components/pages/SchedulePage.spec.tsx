import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";
import { SchedulePage } from "./SchedulePage";
import { api } from "@/services/api";

vi.mock("@/services/api", () => ({
  api: {
    get: vi.fn(),
    put: vi.fn(),
    post: vi.fn(),
    delete: vi.fn(),
  },
}));

vi.mock("@/hooks/useCostVariables", () => ({
  useCostVariables: () => ({
    costVariables: [],
    loading: false,
  }),
}));

describe("SchedulePage runtime audit", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    (api.get as any).mockImplementation((url: string) => {
      if (url === "/orders") {
        return Promise.resolve([
          {
            id: "ord-1",
            status: "Aprovado",
            client_name: "Fazendeiro Teste",
            farm_name: "Fazenda Santa Clara",
            service_name: "Amostragem de Solo (AP)",
            area: "100",
            value: "15000",
            plots: [
              { id: "p1", name: "Talhão 01", area: "60" },
              { id: "p2", name: "Talhão 02", area: "40" },
            ],
            schedules: [
              { id: "s1", plotName: "Talhão 01", scheduledDate: "2026-12-01", status: "Agendado" },
              { id: "s2", plotName: "Talhão 02", scheduledDate: "2026-12-02", status: "Agendado" },
            ],
            executions: [],
            created_at: "2026-11-28T10:00:00Z",
          },
          {
            id: "ord-2",
            status: "Em Andamento",
            client_name: "Cliente Edge",
            farm_name: "Fazenda Edge",
            service_name: "Conferência",
            area: "50",
            plots: [null, 123, { id: "p3" }],
            schedules: [{ id: "s3", plotName: 123, date: "2026-12-05" }],
            executions: [
              { id: "e1", date: "2026-11-28", areaExecuted: 25, splits: [{ plotName: 123, areaHa: 25 }] },
            ],
          },
        ]);
      }
      return Promise.resolve([]);
    });
  });

  it("renders SchedulePage in default plot view without crashing", async () => {
    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getByText(/Agenda de Serviços Agrícolas/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Talhão 01/i).length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Talhão 02/i).length).toBeGreaterThan(0);
    });
  });

  it("maps Equaliza schedules by plotNames/plotName per talhão without leaking dates across plots", async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url === "/orders") {
        return Promise.resolve([
          {
            id: "ord-eq-1",
            status: "Aprovado",
            client_name: "Produtor Equaliza",
            farm_name: "Fazenda Modelo",
            service_name: "Equaliza",
            area: "200",
            value: "50000",
            plots: [
              { id: "p-a", name: "Talhão A", area: "100" },
              { id: "p-b", name: "Talhão B", area: "100" },
              { id: "p-c", name: "Talhão C", area: "50" },
            ],
            schedules: [
              {
                id: "s-eq-1",
                plotNames: ["Talhão A", "Talhão B"],
                plotName: "Talhão A, Talhão B",
                scheduledDate: "2027-08-15",
                collaborators: ["Técnico Alfa"],
                status: "Agendado",
              },
            ],
            executions: [],
            created_at: "2026-12-01T10:00:00Z",
          },
        ]);
      }
      return Promise.resolve([]);
    });

    render(<SchedulePage />);
    await waitFor(() => {
      expect(screen.getAllByText("Talhão A").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Talhão B").length).toBeGreaterThan(0);
      expect(screen.getAllByText("Talhão C").length).toBeGreaterThan(0);
      expect(screen.getAllByText("15/08/2027").length).toBeGreaterThan(0);
      expect(screen.getAllByText(/Técnico Alfa/).length).toBeGreaterThan(0);
      expect(screen.getAllByText("Aprovado").length).toBeGreaterThan(0);
    });
  });

  it("renames Apontar to Execução, opens execution history first, and switches to form on Incluir Novo", async () => {
    render(<SchedulePage />);

    const execButtons = await screen.findAllByRole("button", { name: /^Execução$/i }, { timeout: 5000 });
    expect(execButtons.length).toBeGreaterThan(0);
    expect(screen.queryByRole("button", { name: /^Apontar$/i })).not.toBeInTheDocument();

    // ord-2 (Conferência) possui 1 execução prévia de 25 ha em 2026-11-28
    const targetBtn = execButtons[execButtons.length - 1];
    fireEvent.click(targetBtn);

    await waitFor(() => {
      expect(screen.getByText(/Histórico de Execuções —/i)).toBeInTheDocument();
      expect(screen.getByText(/Execuções Registradas \(1\)/i)).toBeInTheDocument();
      expect(screen.getAllByText(/25\.00 ha/i).length).toBeGreaterThan(0);
    });

    const includeButtons = screen.getAllByRole("button", { name: /Incluir Novo/i });
    fireEvent.click(includeButtons[0]);

    await waitFor(() => {
      expect(screen.getByText(/Nova Execução —/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Voltar ao Histórico/i })).toBeInTheDocument();
    });
  }, 15000);

  it("detects ATV surplus tonnage on Concluir without blocking surplus execution", async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url === "/orders") {
        return Promise.resolve([
          {
            id: "ord-atv-1",
            status: "Em Andamento",
            client_name: "Produtor ATV",
            farm_name: "Fazenda Calcário",
            service_name: "Aplicação ATV",
            area: "100",
            value: "10000",
            products_data: [
              { id: "ATV-1", name: "Aplicação ATV", toneladas: 100, totalPrice: 10000, unit: "ALQ" },
            ],
            plots: [{ id: "p1", name: "Talhão Único", area: "100" }],
            schedules: [{ id: "s1", plotName: "Talhão Único", scheduledDate: "2026-12-01", status: "Agendado" }],
            executions: [
              {
                id: "e-atv-1",
                date: "2026-12-02",
                areaExecuted: 100,
                splits: [
                  {
                    id: "sp-1",
                    collaboratorName: "Operador",
                    equipmentName: "Trator",
                    productName: "Calcário",
                    quantity: 120,
                    unit: "Ton",
                    areaHa: 100,
                  },
                ],
              },
            ],
            created_at: "2026-12-01T10:00:00Z",
          },
        ]);
      }
      return Promise.resolve([]);
    });

    render(<SchedulePage />);

    const concluirBtns = await screen.findAllByRole("button", { name: /Concluir/i }, { timeout: 5000 });
    fireEvent.click(concluirBtns[0]);

    await waitFor(() => {
      expect(screen.getByText(/Tonelagem Excedente Aplicada \(\+20\.00 TON\)/i)).toBeInTheDocument();
      expect(screen.getByRole("button", { name: /Aplicar R\$ 12000\.00/i })).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 15000);

  it("ignores freight/loading items in pricePerTon and avoids double-charging when both area and tonnage exceed contracted", async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url === "/orders") {
        return Promise.resolve([
          {
            id: "ord-atv-combo",
            status: "Em Andamento",
            client_name: "Produtor Combo ATV",
            farm_name: "Fazenda Mix",
            service_name: "Aplicação ATV",
            area: "100",
            value: "14000",
            products_data: [
              { id: "atv_app_0", type: "SERVICO_ATV", name: "APLICAÇÃO TAXA VARIÁVEL (ATV)", toneladas: 100, totalPrice: 10000, unit: "ALQ" },
              { id: "atv_frete_0", type: "FRETE_INSUMO", name: "FRETE DE INSUMO (Calcário) - 5 CARGA(S) [100 TON]", quantity: 5, totalPrice: 3000, unit: "CARGA" },
              { id: "atv_carregamento", type: "CARREGAMENTO_PA", name: "CARREGAMENTO", quantity: 1, totalPrice: 1000, unit: "DIÁRIA" },
            ],
            plots: [{ id: "p1", name: "Talhão Mix", area: "100" }],
            schedules: [{ id: "s1", plotName: "Talhão Mix", scheduledDate: "2026-12-01", status: "Agendado" }],
            executions: [
              {
                id: "e-atv-combo",
                date: "2026-12-02",
                areaExecuted: 110,
                splits: [
                  {
                    id: "sp-1",
                    collaboratorName: "Operador",
                    equipmentName: "Trator",
                    productName: "Calcário",
                    quantity: 120,
                    unit: "Ton",
                    areaHa: 110,
                  },
                ],
              },
            ],
            created_at: "2026-12-01T10:00:00Z",
          },
        ]);
      }
      return Promise.resolve([]);
    });

    render(<SchedulePage />);

    const concluirBtns = await screen.findAllByRole("button", { name: /Concluir/i }, { timeout: 5000 });
    fireEvent.click(concluirBtns[0]);

    await waitFor(() => {
      expect(screen.getByText(/Área Excedente Executada \(\+10\.00 ha\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Tonelagem Excedente Aplicada \(\+20\.00 TON\)/i)).toBeInTheDocument();
      // Área +R$ 1400 (10/100 * 14000) vs Tonelagem +R$ 2000 (20 * 100/TON) -> aplica maior (2000) => 14000 + 2000 = 16000.00
      expect(screen.getByRole("button", { name: /Aplicar R\$ 16000\.00/i })).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 15000);

  it("does not double-count servico_foliar when detecting surplus samples in Coleta Foliar", async () => {
    (api.get as any).mockImplementation((url: string) => {
      if (url === "/orders") {
        return Promise.resolve([
          {
            id: "ord-foliar-1",
            status: "Em Andamento",
            client_name: "Produtor Foliar",
            farm_name: "Fazenda Folha",
            service_name: "Coleta Foliar",
            area: "24.20",
            value: "3000",
            products_data: [
              { id: "servico_foliar", type: "SERVICO_FOLIAR", name: "SERVIÇO DE COLETA DE ANÁLISE FOLIAR", quantity: 10, unit: "ALQ", price: 120 },
              { id: "analise_foliar", type: "ANALISE DE FOLIAR", name: "ANÁLISE FOLIAR (NUTRIÇÃO FOLIAR)", quantity: 20, unit: "PTOS", price: 90 },
            ],
            plots: [{ id: "p1", name: "Talhão Foliar", area: "24.20" }],
            schedules: [{ id: "s1", plotName: "Talhão Foliar", scheduledDate: "2026-12-01", status: "Agendado" }],
            executions: [
              { id: "e-fol-1", date: "2026-12-02", areaExecuted: 24.2, samplesExecuted: 25 },
            ],
            created_at: "2026-12-01T10:00:00Z",
          },
        ]);
      }
      return Promise.resolve([]);
    });

    render(<SchedulePage />);

    const concluirBtns = await screen.findAllByRole("button", { name: /Concluir/i }, { timeout: 5000 });
    fireEvent.click(concluirBtns[0]);

    await waitFor(() => {
      // 25 enviadas vs 20 contratadas (não 10+20=30) => +5 excedentes
      expect(screen.getByText(/Amostras Excedentes Detectadas \(\+5 análises\)/i)).toBeInTheDocument();
    }, { timeout: 5000 });
  }, 15000);
});
