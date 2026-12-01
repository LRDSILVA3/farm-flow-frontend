# Architectural Context - FarmFlow Frontend

## Overview
**FarmFlow (Preciza CRM)** frontend is a React 18 + Vite 5 + TypeScript SPA using Tailwind CSS and Shadcn/Radix UI primitives. It connects via REST (`src/services/api.ts`) to the `farm-flow-backend` Express/TypeORM API on port `3333`.

## Tech Stack
- **Core**: React 18, Vite 5, TypeScript
- **UI & Styling**: Tailwind CSS, Shadcn UI (Radix UI), Lucide React icons
- **PDF & Export**: `jsPDF`, `html2canvas`
- **Masks & Inputs**: `react-imask`, custom `<DecimalInput />`, BRL currency inputs
- **Testing**: Vitest (`npm run test`)

## Key Pages & Modules (`src/components/pages/`)
- **Dashboard (`DashboardHome.tsx`)**: Operational and commercial KPIs.
- **Clientes (`CustomersPage.tsx`, `customers/`)**: Cadastro em modal `<Dialog>`, filtros, tabela e Dossiê do Cliente (`CustomerDossierDialog.tsx`).
- **Fazendas & Talhões (`FarmPage.tsx`, `farms/`)**: Fazendas (`FarmForm.tsx`) e Talhões (`PlotForm.tsx`, `PlotsModal.tsx`, `AddPlotModal.tsx`) com medida dupla (`ha` / `alq`) e responsável opcional.
- **Pedidos & Orçamentos (`OrdersPage.tsx`, `orders/`)**:
  - 9 formulários especializados de serviço (`SoilSamplingServiceForm`, `EqualizaServiceForm`, `ConferenciaServiceForm`, `FoliarServiceForm`, `CompactionServiceForm`, `DroneMappingServiceForm`, `ATVServiceForm`, `DroneSprayingServiceForm`, `ProductOrderForm`).
  - Seções compartilhadas: `PlannedSchedulesSection.tsx` (Agenda Prevista) e `PlannedPaymentSchedulesSection.tsx` (Agenda de Pagamento Prevista sincronizada com Vencimento do Serviço).
  - Diálogos oficiais: `OrderPrintDialog`, `OrderHistoryDialog`, `OrderAnalysesDialog`, `OrderExecutionDialog`, `OrderPaymentDialog`, `OrderScheduleDialog`.
- **Agenda (`SchedulePage.tsx`)**:
  - Visão padrão agrupada por talhão/área (`viewMode = 'plots'`).
  - Apontamento de execução total/parcial, conclusão financeira e modal de Análises Laboratoriais do Serviço (abre por padrão em `Análises Enviadas` com botão `Incluir Novas Análises`).
- **Análises (`AnalysisPage.tsx`, `analyses/`)**:
  - Tabela unificada com coluna `Tipo / Material`.
  - Importação por pedido (`ImportOrderAnalysesDialog.tsx`) e Etiquetas TrackMaker (`SampleLabelsDialog.tsx` com persistência em `/sample-label-batches` e hierarquia `Talhão > Fazenda > Cliente`).
- **Financeiro (`FinancialPage.tsx`, `financial/`)**: Fluxo de caixa, entradas/saídas (`FinancialTransactionsTab.tsx`) e baixas parciais.
- **Relatórios (`ReportsPage.tsx`) & Auditoria (`audit/AuditLogsPanel.tsx`)**: Produtividade, uso de equipamentos e logs imutáveis.
- **Configurações (`SettingsPage.tsx`, `settings/`)**: 7 abas operacionais (Variáveis de Custo, Equipamentos, Serviços, Produtos, Colaboradores, Análises, Grupos de Serviços), Cabeçalho PDF (`PdfHeaderTab.tsx`), Usuários/RBAC (`UsersSection.tsx`, `UserModal.tsx`) e Movimentação de Estoque (`StockMovementDialog.tsx`, `StockHistoryDialog.tsx`).

## Local Environment
- **Dev Server**: `http://localhost:8080` (`npm run dev`)
- **Backend API**: `http://localhost:3333` (`farm-flow-backend`)
