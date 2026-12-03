# Padrões de Estilização & Design System - FarmFlow (Preciza CRM)

> **GUIA OBRIGATÓRIO PARA AGENTES DE IA (GEMINI / ANTIGRAVITY)**  
> **Mandato Estrito**:
> 1. **Leia este arquivo antes de qualquer alteração visual ou criação de componente.**
> 2. **Reutilize o que já existe**: consulte `src/components/ui/*`, os utilitários de `src/lib/utils.ts` e o Catálogo Oficial abaixo antes de escrever código novo.
> 3. **Se precisar criar algo novo**: siga exatamente os tokens de cor, tipografia, espaçamento e padrões deste documento — **e documente obrigatoriamente o novo componente/padrão aqui** (sincronizando `.gemini/rules/` com `.agents/rules/`).

---

## 🎨 1. Tokens, Cores & Tipografia (`src/index.css` + Tailwind)

### 1.1. Paleta Base & Superfícies
- Usar sempre os tokens semânticos do Shadcn/Tailwind (`bg-background`, `text-foreground`, `bg-muted/30`, `text-muted-foreground`, `border`) em vez de cores hexadecimais soltas.
- **Cards de página**: `shadow-sm border-slate-200/80 bg-white` (hover sutil `hover:shadow-md transition-all duration-200` em KPIs clicáveis/principais).
- **Ação Primária (Botões principais de criação/confirmação)**: `bg-green-600 hover:bg-green-700 text-white` ou `bg-emerald-600 hover:bg-emerald-700 text-white`.
- **Ação Secundária / Fechar / Cancelar**: `<Button variant="outline" size="sm">`.

### 1.2. Cores Semânticas & Badges
- **Sucesso / Concluído / Pago / Talhão**: `bg-emerald-50 text-emerald-700 border-emerald-300`
- **Em Andamento / Info / Fazenda**: `bg-blue-50 text-blue-700 border-blue-300` ou `bg-indigo-50 text-indigo-700 border-indigo-200`
- **Pendente / Aguardando / Alerta**: `bg-amber-50 text-amber-800 border-amber-300`
- **Erro / Cancelado / Bloqueio**: `bg-rose-50 text-rose-700 border-rose-200` ou `variant="destructive"`
- **Material de Análise** (`AnalysisPage.tsx`): badges compactos na coluna unificada `Tipo / Material` (`🌱 Solo`, `🌿 Foliar`, `🦠 Biológico`, `🪨 Físico`, `📦 Outro`).

### 1.3. Tipografia & Cabeçalho de Página
- **Título da Página (`h1`)**: `text-2xl sm:text-3xl font-bold tracking-tight text-slate-900`
- **Subtítulo da Página**: `text-sm text-slate-500 mt-0.5`
- **Layout do Cabeçalho**: `flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4` com botões de ação alinhados à direita.

---

## 📐 2. Padrões de Layout (Modais, Tabelas & Responsividade)

### 2.1. Estrutura Padrão de Modais (`<Dialog>`)
Todos os modais do sistema devem seguir exatamente este esqueleto (referência: `OrderAnalysesDialog.tsx`):
- **`DialogContent`**: `max-w-2xl` ou `max-w-3xl max-h-[90vh] overflow-y-auto p-4 sm:p-6` (ou `max-w-5xl w-[96vw]` para fluxos largos como `OrderPaymentDialog`).
- **`DialogHeader`**: `className="border-b pb-3"` contendo apenas `<DialogTitle className="flex items-center gap-2 text-lg font-bold text-foreground">` e `<DialogDescription className="text-xs text-muted-foreground mt-0.5">` (nunca colocar botões extras competindo com o botão `X` nativo no cabeçalho).
- **Barra de Identificação (quando vinculada a Pedido/Serviço)**: Box `p-3 border rounded-md bg-muted/30 text-xs space-y-1` com Cliente • Fazenda, Badge de Status, Serviço/Área e `#Pedido`.
- **Cards de Métricas (KPIs)**: Grid `grid-cols-2 sm:grid-cols-4 gap-2` com cards `p-2.5 rounded-lg border text-center space-y-0.5 min-w-0`.
- **`DialogFooter`**: `pt-3 border-t` com botões padrão (`variant="outline" size="sm"` para Fechar/Cancelar e botão primário `size="sm"` para ação principal).

### 2.2. Tabelas, Filtros, Paginação & Empty State
- **Tabelas**: usar `<Table>`, `<TableHeader>`, `<TableBody>`, `<TableRow>`, `<TableHead>`, `<TableCell>` de `@/components/ui/table`.
- **Responsividade Mobile**: em tabelas densas (ex.: `DashboardHome`, `OrdersTable`), renderizar cards compactos em `md:hidden` e a tabela completa em `hidden md:block overflow-x-auto`.
- **Paginação padrão**: `10` itens por página com seletor (`10`, `25`, `50`, `100`) e texto `Mostrando X a Y de Z <entidade>`.
- **Estado Vazio (Empty State)**: centralizado (`py-8` ou `py-10 text-center text-muted-foreground`) com ícone suave (`text-muted-foreground/40`), título `text-sm font-medium text-slate-700` e instrução curta `text-xs text-muted-foreground`.

---

## ⌨️ 3. Inputs & Utilitários Padronizados (MANDATÓRIO)

### 3.1. Inputs
- **Valores Monetários (BRL)**: Usar máscara padrão `[ R$ | 0,00 ]` (referência: `ProductModal.tsx` e `StockMovementDialog.tsx`).
- **Quantidades e Áreas (`ha` / `alq`)**: Usar `<DecimalInput />` com suporte a decimais (`2` casas).
- **Inputs de Data (`type="date"`)**: Usar largura mínima `w-[155px] min-w-[155px] px-2.5 pr-1.5` (ex.: `OrdersPage.tsx`, `SchedulePage.tsx`, `PlannedSchedulesSection.tsx`). O CSS global em `src/index.css` garante espaçamento no `::-webkit-calendar-picker-indicator`.
- **Estado React em formulários**: usar sempre atualização funcional `setFormData((prev) => ({ ...prev, campo }))` para evitar perda de valores em atualizações simultâneas.

### 3.2. Utilitários Oficiais (`src/lib/utils.ts`)
- **`formatDateBR(value)`**: obrigatório para formatar datas `YYYY-MM-DD` em `DD/MM/YYYY` (evita bug de rollover UTC `-03:00` de `new Date(...).toLocaleDateString`).
- **`getLocalDateISO(date)`**: obrigatório para obter `YYYY-MM-DD` no fuso local.
- **`formatCurrencyBRL(value)`**: formatação oficial `R$ 0,00`.
- **`formatCPF(cpf)`** e **`formatPhoneNumber(phone)`**: máscaras de exibição.
- **`getLaboratoriesFromCollaborators(collaborators)`**: extrai laboratórios ativos de `/collaborators` (com fallback `DEFAULT_LABORATORIES`).

---

## 🏛️ 4. Catálogo Oficial de Componentes (PROIBIDO REINVENTAR)

### 4.1. Primitivos UI (`src/components/ui/*`)
Use os primitivos Shadcn/Radix já instalados (`button`, `card`, `dialog`, `alert-dialog`, `input`, `decimal-input`, `label`, `select`, `table`, `tabs`, `badge`, `checkbox`, `switch`, `pagination`, `multi-status-filter`, `toast`, `popover`, `command`, etc.) antes de instalar ou criar novos wrappers.

### 4.2. Componentes de Domínio (`src/components/pages/...`)
| Componente | Caminho (`src/components/pages/...`) | Responsabilidade |
| :--- | :--- | :--- |
| `OrderForm` | `orders/OrderForm.tsx` | Criação/edição de pedidos (9 serviços + produtos) |
| `ProductOrderForm` | `orders/ProductOrderForm.tsx` | Formulário de venda direta de produtos |
| `PlannedSchedulesSection` | `orders/PlannedSchedulesSection.tsx` | Agenda prevista em campo por talhão |
| `PlannedPaymentSchedulesSection` | `orders/PlannedPaymentSchedulesSection.tsx` | Agenda de pagamento prevista sincronizada ao vencimento |
| `OrderAnalysesDialog` | `orders/OrderAnalysesDialog.tsx` | Detalhamento de análises contratadas vs enviadas no pedido |
| `OrderExecutionDialog` | `orders/OrderExecutionDialog.tsx` | Apontamento de execução em campo |
| `OrderPaymentDialog` | `orders/OrderPaymentDialog.tsx` | Baixa financeira e parcelamento de pedidos |
| `OrderPrintDialog` | `orders/OrderPrintDialog.tsx` | Folha de pedido e exportação em PDF (`jsPDF`) |
| `OrderHistoryDialog` | `orders/OrderHistoryDialog.tsx` | Timeline de alterações, auditoria e versões do pedido |
| `SampleLabelsDialog` | `analyses/SampleLabelsDialog.tsx` | Etiquetas TrackMaker, persistência de lotes e hierarquia de responsável |
| `ImportOrderAnalysesDialog` | `analyses/ImportOrderAnalysesDialog.tsx` | Importação parcial/total de análises vinculadas a pedido |
| `ProductModal` | `settings/ProductModal.tsx` | Cadastro/edição de produtos com máscara BRL e `<DecimalInput />` |
| `StockMovementDialog` | `settings/StockMovementDialog.tsx` | Entrada/saída/ajuste de estoque padronizada |
| `CollaboratorModal` | `settings/CollaboratorModal.tsx` | Cadastro/edição de colaboradores e laboratórios (`role: "Laboratório"`) |
| `FarmForm` & `PlotForm` | `farms/FarmForm.tsx`, `farms/PlotForm.tsx` | Fazendas e talhões com medida dupla `ha`/`alq` e responsável |
| `CustomersForm` | `customers/CustomersForm.tsx` | Cadastro de clientes em `<Dialog>` |
| `CustomerDossierDialog` | `customers/CustomerDossierDialog.tsx` | Dossiê consolidado do produtor |
| `AuditLogsPanel` | `audit/AuditLogsPanel.tsx` | Consulta global de logs de auditoria |
| `ORDER_SERVICE_KIND` / `resolveOrderServiceKind` | `constants/orderServiceTypes.ts` | Enum canônico de tipos de pedido/serviço (proibido usar `.includes("ap")` ou strings soltas) |
