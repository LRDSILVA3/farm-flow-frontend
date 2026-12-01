# Padrões de Projeto & Design System - FarmFlow (Preciza CRM)

> **GUIA OBRIGATÓRIO PARA AGENTES DE IA (GEMINI / ANTIGRAVITY)**  
> **Mandato Estrito**: Antes de construir ou modificar qualquer tela, diálogo, formulário ou tabela, o agente DEVE consultar este catálogo e seguir exatamente a identidade visual e os componentes já consolidados na base de código.

---

## 🎨 1. Padrões Visuais & Layout

### 1.1. Estrutura Padrão de Modais (`<Dialog>`)
Todos os modais do sistema devem seguir exatamente este esqueleto (referência: `OrderAnalysesDialog.tsx`):
- **`DialogContent`**: `max-w-2xl` ou `max-w-3xl max-h-[90vh] overflow-y-auto p-4 sm:p-6`.
- **`DialogHeader`**: `className="border-b pb-3"` contendo apenas `<DialogTitle className="flex items-center gap-2 text-lg font-bold text-foreground">` e `<DialogDescription className="text-xs text-muted-foreground mt-0.5">` (nunca colocar botões extras competindo com o botão `X` nativo no cabeçalho).
- **Barra de Identificação**: Box `p-3 border rounded-md bg-muted/30 text-xs space-y-1` com Cliente • Fazenda, Badge de Status, Serviço/Área e `#Pedido`.
- **Cards de Métricas (KPIs)**: Grid `grid-cols-2 sm:grid-cols-4 gap-2` com cards `p-2.5 rounded-lg border text-center space-y-0.5 min-w-0`.
- **`DialogFooter`**: `pt-3 border-t` com botões padrão (`variant="outline" size="sm"` para Fechar/Cancelar e botão primário `size="sm"` para ação principal).

### 1.2. Inputs Padronizados (MANDATÓRIO)
- **Valores Monetários (BRL)**: Usar máscara padrão `[ R$ | 0,00 ]` (referência: `ProductModal.tsx` e `StockMovementDialog.tsx`).
- **Quantidades e Áreas (ha / alq)**: Usar `<DecimalInput />` com suporte a decimais (`2` casas).
- **Inputs de Data (`type="date"`)**: Usar largura mínima `w-[150px] min-w-[150px] px-2.5 pr-1.5` (ex: `OrdersPage.tsx`, `SchedulePage.tsx`). O CSS global em `src/index.css` garante espaçamento no `::-webkit-calendar-picker-indicator`.

### 1.3. Cores Semânticas & Badges
- **Sucesso / Concluído / Talhão**: `bg-emerald-50 text-emerald-700 border-emerald-300`
- **Em Andamento / Info / Fazenda**: `bg-blue-50 text-blue-700 border-blue-300` ou `bg-indigo-50 text-indigo-700 border-indigo-200`
- **Pendente / Alerta**: `bg-amber-50 text-amber-800 border-amber-300`
- **Material de Análise**: Badges compactos na coluna unificada `Tipo / Material` (`🌱 Solo`, `🌿 Foliar`, `🦠 Biológico`, `🪨 Físico`, `📦 Outro`).

---

## 🏛️ 2. Catálogo Oficial de Componentes (PROIBIDO REINVENTAR)

| Componente | Caminho (`src/components/pages/...`) | Responsabilidade |
| :--- | :--- | :--- |
| `OrderForm` | `orders/OrderForm.tsx` | Criação/edição de pedidos (9 serviços + produtos) |
| `PlannedSchedulesSection` | `orders/PlannedSchedulesSection.tsx` | Agenda prevista em campo por talhão |
| `PlannedPaymentSchedulesSection` | `orders/PlannedPaymentSchedulesSection.tsx` | Agenda de pagamento prevista sincronizada ao vencimento |
| `OrderAnalysesDialog` | `orders/OrderAnalysesDialog.tsx` | Detalhamento de análises contratadas vs enviadas no pedido |
| `OrderExecutionDialog` | `orders/OrderExecutionDialog.tsx` | Apontamento de execução em campo |
| `OrderPaymentDialog` | `orders/OrderPaymentDialog.tsx` | Baixa financeira e parcelamento de pedidos |
| `OrderPrintDialog` | `orders/OrderPrintDialog.tsx` | Folha de pedido e exportação em PDF (`jsPDF`) |
| `SampleLabelsDialog` | `analyses/SampleLabelsDialog.tsx` | Etiquetas TrackMaker, persistência de lotes e hierarquia de responsável |
| `ProductModal` | `settings/ProductModal.tsx` | Cadastro/edição de produtos com máscara BRL e `<DecimalInput />` |
| `StockMovementDialog` | `settings/StockMovementDialog.tsx` | Entrada/saída de estoque padronizada |
| `FarmForm` & `PlotForm` | `farms/FarmForm.tsx`, `farms/PlotForm.tsx` | Fazendas e talhões com medida dupla `ha`/`alq` e responsável |
| `CustomersForm` | `customers/CustomersForm.tsx` | Cadastro de clientes em `<Dialog>` |
