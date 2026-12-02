# GEMINI.md - FarmFlow Frontend (Preciza CRM)

## 📋 Project Status & Tasks
- **Current Board**: [.gemini/tasks/BOARD.md](.gemini/tasks/BOARD.md)
- **Architecture Context**: [.gemini/context/ARCHITECTURE.md](.gemini/context/ARCHITECTURE.md)
- **Business Rules**: [.gemini/context/BUSINESS_RULES.md](.gemini/context/BUSINESS_RULES.md)
- **Active Handoff**: [.gemini/context/HANDOFF.md](.gemini/context/HANDOFF.md)

## 🛠️ Engineering Rules & Mandates
- **Core Rules**: [.gemini/rules/ENGINEERING.md](.gemini/rules/ENGINEERING.md)
- **Design System & Patterns**: [.gemini/rules/DESIGN_SYSTEM_AND_PATTERNS.md](.gemini/rules/DESIGN_SYSTEM_AND_PATTERNS.md)
- **Tech Stack**: React 18, Vite 5, TypeScript, Tailwind CSS, Shadcn/Radix UI, Vitest.

## ⚙️ Development Workflows

### 1. Research & Strategy
- Search the codebase using `rg` / `Select-String` before creating or modifying UI/logic.
- **Mandatory Design System Read**: ALWAYS read `.gemini/rules/DESIGN_SYSTEM_AND_PATTERNS.md` before building or editing any UI component, page, form, table, or modal.
- **Zero Wheel Reinvention**: Always inspect existing pages, dialogs, `src/components/ui/*`, and `src/lib/utils.ts` (`formatDateBR`, `getLocalDateISO`, `formatCurrencyBRL`, `getLaboratoriesFromCollaborators`) before creating anything new. Reuse official dialogs and components (`ProductModal`, `StockMovementDialog`, `SampleLabelsDialog`, `OrderAnalysesDialog`, `OrderExecutionDialog`, `OrderPaymentDialog`, `OrderPrintDialog`, `DecimalInput`).
- **Create & Document Rule**: If a needed UI component, token, or helper does NOT exist yet, create it following the project's tokens and patterns and **immediately document it** in `.gemini/rules/DESIGN_SYSTEM_AND_PATTERNS.md` (and keep `.agents/rules/DESIGN_SYSTEM_AND_PATTERNS.md` synchronized).

### 2. Execution & Validation
- **Autonomous Execution**: Execute all requested code and architecture tasks autonomously.
- **Git Commit & Push (STRICT MANDATE)**: **ONLY commit and push to git when EXPLICITLY requested by the user.** NEVER commit automatically on your own without direct user instruction. When requested, use concise English Conventional Commits without any co-author or AI signatures (`Lucas Silva <rm.pessoal13@gmail.com>`).
- Implement surgical changes.
- Always run `npm run build` (and `npm run test` when applicable) to validate changes.

### 3. Reporting
- Update `.gemini/tasks/BOARD.md` after completing a task.
- Document architectural shifts in `.gemini/context/ARCHITECTURE.md` and operational snapshots in `.gemini/context/HANDOFF.md`.
- Keep `.gemini/rules/` and `.gemini/skills/` synchronized with `.agents/rules/` and `.agents/skills/` whenever edited.

## 📂 Structure Overview
- `.gemini/tasks/`: Granular task tracking (`BOARD.md`).
- `.gemini/rules/`: Engineering, UI, and design system mandates.
- `.gemini/context/`: Architecture, business rules, and session handoffs.
- `.gemini/skills/`: Project-specific AI skills (`farm-flow-domain`, `farm-flow-standards`, etc.).
- `.agents/`: Auto-discovered rules and skills for Antigravity IDE.

---
*This file is a foundational mandate for Gemini CLI / Antigravity and takes precedence over general defaults.*
