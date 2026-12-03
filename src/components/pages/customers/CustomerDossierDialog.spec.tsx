import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CustomerDossierDialog } from './CustomerDossierDialog';

vi.mock('@/hooks/useOrders', () => ({
  useOrders: () => ({
    orders: [
      {
        id: 'ord-active',
        clientId: 'cli-1',
        client: { id: 'cli-1', name: 'Produtor Teste' },
        farmId: 'farm-1',
        farm: { id: 'farm-1', name: 'Fazenda Boa Vista' },
        type: 'Aplicação ATV',
        serviceName: 'Aplicação ATV',
        productsData: [],
        serviceGroup: 'Aplicação',
        area: '50 ha',
        value: 'R$ 10.000,00',
        numericValue: 10000,
        status: 'Em Andamento',
        payment: 'Aguardando',
        executions: [],
        schedules: [],
        payments: [],
        logs: [],
        executedArea: 0,
        paidAmount: 2000,
        createdAt: '2026-12-01T10:00:00Z',
      },
      {
        id: 'ord-canceled',
        clientId: 'cli-1',
        client: { id: 'cli-1', name: 'Produtor Teste' },
        farmId: 'farm-1',
        farm: { id: 'farm-1', name: 'Fazenda Boa Vista' },
        type: 'Equaliza',
        serviceName: 'Equaliza Cancelado',
        productsData: [],
        serviceGroup: 'Consultoria',
        area: '100 ha',
        value: 'R$ 99.000,00',
        numericValue: 99000,
        status: 'Cancelado',
        payment: 'Cancelado',
        executions: [],
        schedules: [],
        payments: [],
        logs: [],
        executedArea: 0,
        paidAmount: 0,
        createdAt: '2026-12-02T10:00:00Z',
      },
    ],
    recordExecution: vi.fn(),
    recordPayment: vi.fn(),
    addSchedule: vi.fn(),
  }),
}));

vi.mock('@/hooks/useFarms', () => ({
  useFarms: () => ({
    farms: [
      {
        id: 'farm-1',
        clientId: 'cli-1',
        name: 'Fazenda Boa Vista',
        area: 150,
        plots: [],
      },
    ],
  }),
}));

describe('CustomerDossierDialog', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('excludes canceled orders from dossier orders list, counts, and financial metrics', () => {
    render(
      <CustomerDossierDialog
        client={{
          id: 'cli-1',
          name: 'Produtor Teste',
          cpf: '12345678900',
          phone: '64999999999',
          email: 'produtor@teste.com',
          city: 'Rio Verde',
          state: 'GO',
        }}
        open={true}
        onOpenChange={vi.fn()}
      />
    );

    expect(screen.getByText('Dossiê do Produtor')).toBeInTheDocument();
    expect(screen.getByText('1 pedido')).toBeInTheDocument();
    expect(screen.getByText('Pedidos (1)')).toBeInTheDocument();
    expect(screen.getAllByText(/Aplicação ATV/i).length).toBeGreaterThan(0);
    expect(screen.queryByText(/Equaliza Cancelado/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/99\.000/)).not.toBeInTheDocument();
  });
});
