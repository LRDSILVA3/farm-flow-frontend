---
name: farm-flow-domain
description: >-
  Domain and business rules cheatsheet for FarmFlow (Preciza CRM) frontend. Use whenever implementing or debugging orders, budget forms (budget.xlsm), schedules, lab analyses, TrackMaker labels, farms/plots hierarchy, or products/stock.
---

# FarmFlow Frontend Domain & Business Rules

1. **Agronomic Units**: `1 alqueire = 2.42 hectares`. Keep 2 decimal places (`ha`, `alq`, BRL).
2. **TrackMaker Label Hierarchy (`SampleLabelsDialog.tsx`)**: `Plot.responsible_name` -> `Farm.responsible_name` -> `Client.name`. Points (emitted + pending) persist automatically in `/sample-label-batches`.
3. **Service Due Date & Pricing**: Clearing the service due date falls back to `new Date()` so order prices never freeze.
4. **Schedule & Lab Analyses (`SchedulePage.tsx`)**: Default schedule view is `plots`. Clicking the lab analysis button opens the detailed sent-analyses view first, with an `Incluir Novas Análises` button to add new batches.
5. **Analysis Table (`AnalysisPage.tsx`)**: Material badge is rendered inside the unified `Tipo / Material` column.
