# Engineering Rules - FarmFlow Frontend

## Tech Stack & Styling
- **Framework**: React 18 (Vite 5) with TypeScript.
- **Styling**: Tailwind CSS for layout and utilities.
- **UI Components**: Shadcn UI (Radix UI primitives).
- **Icons**: Lucide React.
- **API Client**: `src/services/api.ts` (REST calls to `farm-flow-backend`).

## Code Standards
- **Naming**: `PascalCase` for components and types (`SampleLabelsDialog.tsx`), `camelCase` for functions, hooks, and variables (`useOrders.ts`).
- **Typing**: Strict TypeScript. Avoid `any` whenever an interface or type exists.
- **State Management**: React Hooks (`useState`, `useMemo`, `useCallback`, custom hooks in `src/hooks/`).
- **Hooks Rules**: NEVER declare React hooks conditionally after an early `return`.

## Component Reuse & UI Mandates (ZERO WHEEL REINVENTION)
- **NUNCA crie modais, formulários ou lógicas duplicadas** quando já existirem equivalentes no sistema.
- Antes de criar ou editar qualquer tela, consulte [.gemini/rules/DESIGN_SYSTEM_AND_PATTERNS.md](.gemini/rules/DESIGN_SYSTEM_AND_PATTERNS.md).
- **Modal Design**: Todos os formulários de criação/edição e diálogos detalhados devem usar `<Dialog>` com `max-h-[90vh] overflow-y-auto`, `<DialogHeader className="border-b pb-3">`, `<DialogDescription>` (ou `sr-only`), e `<DialogFooter>` com ações alinhadas à direita.
- **Reset de Modais**: Ao abrir/fechar modais de criação/edição, garanta reset limpo do estado do formulário.
- **Inputs Padronizados**:
  - Valores monetários em BRL: máscara `[ R$ | 0,00 ]`.
  - Quantidades e áreas decimais: `<DecimalInput />` (preservando 2 casas decimais).
  - Inputs `type="date"`: largura mínima `w-[150px]` / `min-w-[150px]` para não espremer o ícone do calendário.

## Testing & Validation
- **Build Check**: Sempre execute `npm run build` após alterações para garantir que o bundle Vite compila sem erros.
- **Tests**: Vitest (`npm run test -- --run`) seguindo padrão AAA e descrições em Inglês (`it('should ...')`).

## Git Workflow & Commits (STRICT MANDATE)
- **Trigger**: **ONLY commit and push to git when EXPLICITLY requested by the user.** NEVER commit automatically on your own.
- **Language**: Commit messages MUST ALWAYS be written in **English**.
- **Format**: Conventional Commits (`feat:`, `fix:`, `chore:`, `refactor:`, `docs:`).
- **Author Identity**: `Lucas Silva <rm.pessoal13@gmail.com>`.
- **No Signatures**: NEVER include `Co-authored-by` lines or AI assistant signatures in commits.
