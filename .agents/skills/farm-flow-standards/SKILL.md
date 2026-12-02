---
name: farm-flow-standards
description: >-
  Frontend engineering and UI design system standards for FarmFlow (React, Vite, TypeScript, Tailwind, Shadcn UI). Use before creating or modifying dialogs, forms, inputs, or tables.
---

# FarmFlow Frontend Design & Engineering Standards

- **Mandatory First Step**: Read `.gemini/rules/DESIGN_SYSTEM_AND_PATTERNS.md` before creating or editing any UI.
- **Zero Wheel Reinvention**: Reuse `src/components/ui/*`, `src/lib/utils.ts` (`formatDateBR`, `getLocalDateISO`, `formatCurrencyBRL`, `getLaboratoriesFromCollaborators`), and official components (`ProductModal`, `StockMovementDialog`, `SampleLabelsDialog`, `OrderAnalysesDialog`, `OrderExecutionDialog`, `OrderPaymentDialog`, `OrderPrintDialog`, `DecimalInput`).
- **Create & Document**: If a required UI pattern or component does not exist, build it using the project's Tailwind/Shadcn tokens and **document it immediately** in `.gemini/rules/DESIGN_SYSTEM_AND_PATTERNS.md` (syncing with `.agents/rules/DESIGN_SYSTEM_AND_PATTERNS.md`).
- **Modal Layout**: Use `<Dialog>` with `max-h-[90vh] overflow-y-auto`, clean `DialogHeader` (`border-b pb-3` without competing buttons), KPI grid (`grid-cols-2 sm:grid-cols-4`), and `DialogFooter`.
- **Standard Inputs**: BRL currency mask (`[ R$ | 0,00 ]`), `<DecimalInput />` for quantities/areas, `w-[155px] min-w-[155px]` on `type="date"` inputs, and functional state updates (`setFormData(prev => ...)`).
- **Validation**: Run `npm run test -- --run` and `npm run build` after edits.
- **Git Mandate**: Only commit/push when explicitly requested by the user. English Conventional Commits, no AI signatures.
