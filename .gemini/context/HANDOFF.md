# 🚀 Documento de Handoff Técnico - FarmFlow Frontend

**Data de Atualização**: 01/12/2026  
**Repositório**: `farm-flow-frontend`  
**Stack**: React 18, Vite 5, TypeScript, Tailwind CSS, Shadcn/Radix UI, Vitest.

---

## 📌 1. Ambiente Local Ativo
- **Frontend Vite**: `http://localhost:8080` (`npm run dev`).
- **Backend API**: `http://localhost:3333` (`C:\Users\rmpes\Projects\farm-flow-backend`).

### Comandos Úteis
```powershell
# Subir servidor de desenvolvimento
npm run dev

# Build de produção (validação recomendada após edições)
npm run build

# Rodar suíte de testes
npm run test -- --run
```

---

## 🛠️ 2. Alterações & Estado Recente
- **`SchedulePage.tsx`**:
  - Visão padrão da Agenda agrupada por talhão/área (`viewMode = 'plots'`).
  - Modal de **Análises Laboratoriais do Serviço** alinhado ao design system padrão: abre por padrão na aba `Análises Enviadas` com 4 cards métricos (`Contratadas`, `Enviadas Lab`, `Saldo a Enviar`, `Remessas`), tabela detalhada e botão `Incluir Novas Análises` no rodapé.
- **`AnalysisPage.tsx`**:
  - Coluna `Material` unificada com `Tipo de Análise` em `Tipo / Material` (reduzindo 1 coluna da tabela).
- **`SampleLabelsDialog.tsx`**:
  - Persistência automática de pontos emitidos e pendentes no banco (`/sample-label-batches`).
  - Hierarquia automática do nome na etiqueta (`Talhão > Fazenda > Cliente`) com badge indicando a origem.
- **`ProductModal.tsx` & `StockMovementDialog.tsx`**:
  - Padronizados com máscara monetária BRL (`[ R$ | 0,00 ]`) e `<DecimalInput />`.
- **Inputs de Data (`index.css`, `OrdersPage.tsx`, `SchedulePage.tsx`)**:
  - Largura mínima `150px–155px` e margem no `::-webkit-calendar-picker-indicator` para evitar corte do ícone de calendário.
- **Working Tree**: Limpo na branch `main` (último commit `1a2c146`).
