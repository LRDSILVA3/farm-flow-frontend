import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { OrderPrintDialog } from "./OrderPrintDialog";

vi.mock("@/hooks/useClients", () => ({
  useClients: () => ({
    clients: [{ id: "c1", name: "Vinicius Constantino", cpf: "111.222.333-44", city: "Cascavel", state: "PR" }],
  }),
}));

vi.mock("@/hooks/useFarms", () => ({
  useFarms: () => ({
    farms: [{ id: "f1", clientId: "c1", name: "Fazenda Alvorada", area: "100", city: "Cascavel", state: "PR" }],
  }),
}));

const baseOrder: any = {
  id: "ord-1",
  clientId: "c1",
  farmId: "f1",
  area: "48.40",
  value: "15000",
  numericValue: 15000,
  status: "Aprovado",
  payment: "Aguardando",
  plots: [{ id: "p1", name: "Talhão D", area: "48.40" }],
  createdAt: "2026-12-02T12:00:00Z",
};

describe("OrderPrintDialog — PDF classification across all service types", () => {
  it("renders Aplicação ATV without falling into Agricultura de Precisão (AP)", () => {
    render(
      <OrderPrintDialog
        open
        onOpenChange={() => {}}
        order={{
          ...baseOrder,
          type: "Serviço",
          serviceName: "Aplicação ATV (Sistematização)",
          productsData: [
            {
              id: "atv_app_0",
              type: "SERVICO_ATV",
              name: "APLICAÇÃO TAXA VARIÁVEL (ATV) - CALCÁRIO DOLOMÍTICO (Talhão D)",
              quantity: 20,
              unit: "ALQ",
              price: 315,
              totalPrice: 6300,
            },
            {
              id: "atv_frete_0",
              type: "FRETE_INSUMO",
              name: "FRETE DE INSUMO (Calcário Dolomítico) - 20 CARGA(S) [249.23000000000002 TON]",
              quantity: 20,
              unit: "CARGA",
              price: 1425.6,
              totalPrice: 28512,
            },
          ],
        }}
      />
    );

    expect(screen.getByText(/PEDIDO VIA CLIENTE - APLICAÇÃO ATV/i)).toBeInTheDocument();
    expect(screen.getByText(/APLICAÇÃO TAXA VARIÁVEL \(ATV\) - CALCÁRIO DOLOMÍTICO/i)).toBeInTheDocument();
    expect(screen.getByText(/\[249,23 TON\]/i)).toBeInTheDocument();
    expect(screen.queryByText(/249\.23000000000002/)).not.toBeInTheDocument();
    expect(screen.queryByText(/SERVIÇO AGRICULTURA DE PRECISÃO/i)).not.toBeInTheDocument();
  });

  it("renders Voo de Drone (Mapeamento) without colliding 'mapeamento' with AP", () => {
    render(
      <OrderPrintDialog
        open
        onOpenChange={() => {}}
        order={{
          ...baseOrder,
          type: "Serviço",
          serviceName: "Voo de Drone (Mapeamento)",
          productsData: [
            { id: "drone_map", name: "MAPEAMENTO AÉREO COM DRONE", quantity: 20, unit: "ALQ", price: 150, totalPrice: 3000 },
          ],
        }}
      />
    );

    expect(screen.getByText(/PEDIDO VIA CLIENTE - MAPEAMENTO COM DRONE/i)).toBeInTheDocument();
    expect(screen.getByText(/MAPEAMENTO AÉREO COM DRONE/i)).toBeInTheDocument();
    expect(screen.queryByText(/SERVIÇO AGRICULTURA DE PRECISÃO/i)).not.toBeInTheDocument();
  });

  it("renders Amostragem de Solo (AP) correctly as AP", () => {
    render(
      <OrderPrintDialog
        open
        onOpenChange={() => {}}
        order={{
          ...baseOrder,
          type: "Serviço",
          serviceName: "Amostragem de Solo (AP)",
          productsData: [{ id: "servico_ap", type: "SERVICO_AP", quantity: 20, totalPrice: 10387.95 }],
        }}
      />
    );

    expect(screen.getByText(/PEDIDO VIA CLIENTE - AP$/i)).toBeInTheDocument();
    expect(screen.getByText(/SERVIÇO AGRICULTURA DE PRECISÃO/i)).toBeInTheDocument();
  });

  it.each([
    { serviceName: "Equaliza", type: "Serviço", expectedTitle: "EQUALIZA" },
    { serviceName: "Conferência", type: "Serviço", expectedTitle: "CONFERÊNCIA" },
    { serviceName: "Pulverização com Drone", type: "Serviço", expectedTitle: "PULVERIZAÇÃO COM DRONE" },
    { serviceName: "Compactação de Solo", type: "Serviço", expectedTitle: "COMPACTAÇÃO DE SOLO" },
    { serviceName: "Coleta Foliar", type: "Serviço", expectedTitle: "ANÁLISE FOLIAR" },
    { serviceName: "Venda de Produtos", type: "Produto", expectedTitle: "VENDA DE PRODUTOS" },
    { serviceName: "Consultoria Avulsa", type: "Serviço", expectedTitle: "CONSULTORIA AVULSA" },
  ])("renders $serviceName with expected title suffix", ({ serviceName, type, expectedTitle }) => {
    render(
      <OrderPrintDialog
        open
        onOpenChange={() => {}}
        order={{
          ...baseOrder,
          type,
          serviceName,
          productsData: [{ id: "item-1", name: `ITEM ${serviceName.toUpperCase()}`, quantity: 1, unit: "UNID", price: 15000, totalPrice: 15000 }],
        }}
      />
    );

    expect(screen.getByText(`PEDIDO VIA CLIENTE - ${expectedTitle}`)).toBeInTheDocument();
  });
});
