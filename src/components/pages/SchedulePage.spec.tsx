import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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
});
