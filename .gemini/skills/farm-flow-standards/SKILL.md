---
name: farm-flow-standards
description: >-
  Frontend engineering and UI design system standards for FarmFlow (React, Vite, TypeScript, Tailwind, Shadcn UI). Use before creating or modifying dialogs, forms, inputs, or tables.
---

# FarmFlow Frontend Design & Engineering Standards

- **Zero Wheel Reinvention**: Reuse `ProductModal`, `StockMovementDialog`, `SampleLabelsDialog`, `OrderAnalysesDialog`, `OrderExecutionDialog`, `OrderPaymentDialog`, `OrderPrintDialog`, and `<DecimalInput />`.
- **Modal Layout**: Use `<Dialog>` with `max-h-[90vh] overflow-y-auto`, clean `DialogHeader` (`border-b pb-3` without competing buttons), KPI grid (`grid-cols-2 sm:grid-cols-4`), and `DialogFooter`.
- **Standard Inputs**: BRL currency mask (`[ R$ | 0,00 ]`), `<DecimalInput />` for quantities/areas, and `w-[150px] min-w-[150px]` on `type="date"` inputs.
- **Validation**: Run `npm run build` after edits.
- **Git Mandate**: Only commit/push when explicitly requested by the user. English Conventional Commits, no AI signatures.
