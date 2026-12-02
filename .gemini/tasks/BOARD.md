# Project Task Board - FarmFlow Frontend

## 🎯 Próximos Passos / Backlog
- [x] **Validação E2E em navegador** das telas atualizadas (`SchedulePage`, `AnalysisPage`, `SampleLabelsDialog`, `ProductModal`, `OrdersPage`) após novas alterações.
- [ ] **Refatoração incremental de tipagem estrita** para zerar avisos de `tsc -p tsconfig.app.json --noEmit` em módulos legados.

## ✅ Concluídos Recentemente (Sprint Atual)
- [x] **Modal de Análises na Agenda (`SchedulePage.tsx`)**:
  - Abertura padrão na aba `Análises Enviadas` com cards métricos padrão do sistema (`Contratadas`, `Enviadas Lab`, `Saldo a Enviar`, `Remessas`), tabela detalhada e botão `Incluir Novas Análises` no rodapé, seguindo estritamente o design system (`OrderAnalysesDialog.tsx`).
- [x] **Unificação da Coluna `Tipo / Material` (`AnalysisPage.tsx`)**:
  - Mesclada a coluna `Material` junto com `Tipo de Análise`, reduzindo uma coluna da tabela e otimizando espaço horizontal.
- [x] **Hierarquia Automática de Responsável na Etiqueta TrackMaker (`SampleLabelsDialog.tsx`)**:
  - Implementada cascata estrita `1º Responsável pelo Talhão -> 2º Responsável pela Fazenda -> 3º Nome do Cliente` com badge indicador de origem e exibição nos dropdowns.
  - Persistência automática e restauração de lotes (pontos emitidos + pendentes) em `/sample-label-batches`.
- [x] **Padronização de Produtos/Estoque & Inputs de Data (`ProductModal.tsx`, `StockMovementDialog.tsx`, `OrdersPage.tsx`, `SchedulePage.tsx`, `index.css`)**:
  - Máscara BRL `[ R$ | 0,00 ]` e `<DecimalInput />` em produtos/estoque.
  - Largura mínima e espaçamento no ícone de calendário para inputs `type="date"`.
- [x] **Agenda Prevista & Agenda de Pagamento Prevista em Todos os Serviços**:
  - Sincronização com **Vencimento do Serviço** (inclusive ao limpar a data, usando `new Date()` como referência) e suporte a venda de produtos.
- [x] **Visão Operacional da Agenda por Talhão (`SchedulePage.tsx`)**:
  - Visão padrão `viewMode = 'plots'` agrupada por talhão/área.

## ✅ Histórico Consolidado (Sprints Anteriores)
- [x] **Motores `budget.xlsm` & Gabarito Editável AP**: Paridade 100% com planilha Excel, recálculo automático ao editar análises customizadas e conversão `1 alq = 2,42 ha`.
- [x] **RBAC & Auditoria Global**: Permissões granulares em `UsersSection.tsx`/`UserModal.tsx` e trilha de auditoria em `OrderHistoryDialog.tsx` e `AuditLogsPanel.tsx`.
- [x] **Padronização de Modais `<Dialog>`**: Clientes, Fazendas, Talhões, Usuários e Configurações Operacionais com filtros e busca em tempo real.
- [x] **PDFs & Relatórios**: Download direto em PDF (`jsPDF`), personalização de cabeçalho (`PdfHeaderTab.tsx`) e relatórios de produtividade/maquinário (`ReportsPage.tsx`).
