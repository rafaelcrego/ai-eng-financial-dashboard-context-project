# Active State — Financial Metrics Dashboard

> Reflects strictly what exists in the repository today (audited 2026-12-02). No invented roadmap.

## 1. What Currently Works (Verified in Code)
- **Backend API:** All 9 FastAPI endpoints, Pydantic models, deterministic mock dataset (360 rows, `seed=42`), and 15 `pytest` test cases exist in `backend/app/routes.py` and `backend/tests/test_routes.py`.
- **Frontend Dashboard:** Single-page dark-mode dashboard (`frontend/src/App.tsx`) fetches `/api/metrics`, computes 4 KPI cards and 2 monthly Recharts line charts via `frontend/src/lib/financial-utils.ts`, and includes 6 Vitest unit tests.
- **Agent Configuration:** Root `AGENTS.md`, `.agents/rules/` (4 scoped project rules), `verification.md`, `technical-findings.md`, and `memory-bank/` are prepared.

## 2. Verified Known Bugs & Gaps in Inherited Code (Not Modified in M2)
1. **Hardcoded 2024 period (`frontend/src/App.tsx`):** `<DashboardHeader period="2024 - Full Year" />` contradicts backend rolling dates (`date.today()`).
2. **UTC-to-local date shift (`frontend/src/lib/financial-utils.ts`):** `computeMonthlyData` parses `"YYYY-MM-DD"` with `new Date(...)` and reads local `getFullYear()`/`getMonth()`, shifting the 1st of a month backward in negative-UTC timezones.
3. **Mixed UI language (`frontend/src/App.tsx`):** Error banner is in Spanish while all other UI strings are in English.
4. **False empty state on 0% profit (`frontend/src/components/dashboard/profit-percent-chart.tsx`):** Uses `data.some((d) => d.profitPercent !== 0)` instead of checking `data.length > 0`.
5. **No `start_date > end_date` guard (`backend/app/routes.py`):** `/api/metrics/comparison` accepts inverted dates instead of returning HTTP 422/400.
6. **Unused dead file:** `frontend/src/lib/mock-data.ts` (static 2024 data) is not imported by `App.tsx`.
7. **Unconnected analytics endpoints:** Frontend does not yet consume `/facets`, `/summary`, `/categories/top`, `/comparison`, `/alerts`, `/b2b`, or `/b2c`, and has no filter UI, anomaly alerts table, or B2B vs. B2C comparison page.

## 3. Pending Live Verification & Next Module
- **Runtime check in Codespaces:** Execute `docker compose up --build`, verify `5173` and `8000/docs`, and run `pytest` + `npm test` + `npx tsc --noEmit` to confirm green runtime status.
- **Next course step (C01-M3):** Specify the 3 new frontend features (`DateRangeFilter`, `AnomalyAlerts`, `B2B vs B2C comparison`) in `frontend/specs/` on branch `feature/frontend-specs` without touching React components or backend code.
