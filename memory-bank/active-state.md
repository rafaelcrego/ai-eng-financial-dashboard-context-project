# Active State — Financial Metrics Dashboard

> Reflects strictly what exists in the repository today (audited 2026-12-02). No invented roadmap.

## 1. What Currently Works (Verified in Code)
- **Backend API:** All 9 FastAPI endpoints, Pydantic models, deterministic mock dataset (360 rows, `seed=42`), and 15 `pytest` test cases exist in `backend/app/routes.py` and `backend/tests/test_routes.py`.
- **Frontend Dashboard:** Single-page dark-mode dashboard (`frontend/src/App.tsx`) fetches `/api/metrics`, computes 4 KPI cards and 2 monthly Recharts line charts via `frontend/src/lib/financial-utils.ts`, and includes 5 Vitest unit tests.
- **Agent Configuration:** Root `AGENTS.md`, `.agents/rules/` (4 scoped project rules, validated on real tasks in `rule-validation.md`), `verification.md`, `technical-findings.md`, and `memory-bank/`.

## 2. Verified Known Bugs & Gaps in Inherited Code
1. **Hardcoded 2024 period (`frontend/src/App.tsx`):** `<DashboardHeader period="2024 - Full Year" />` contradicts backend rolling dates (`date.today()`).
2. **UTC-to-local date shift (`frontend/src/lib/financial-utils.ts`):** `computeMonthlyData` parses `"YYYY-MM-DD"` with `new Date(...)` and reads local `getFullYear()`/`getMonth()`, shifting the 1st of a month backward in negative-UTC timezones.
3. **Mixed UI language (`frontend/src/App.tsx`):** The error banner was in Spanish while all other UI strings are in English. **Fixed on 2026-12-02** as the Phase 3 rule-validation task (`rule-validation.md`).
4. **False empty state on 0% profit (`frontend/src/components/dashboard/profit-percent-chart.tsx`):** Uses `data.some((d) => d.profitPercent !== 0)` instead of checking `data.length > 0`.
5. **No `start_date > end_date` guard (`backend/app/routes.py`):** `/api/metrics/comparison` accepts inverted dates instead of returning HTTP 422/400.
6. **Unused dead file:** `frontend/src/lib/mock-data.ts` (static 2024 data) is not imported by `App.tsx`.
7. **Unconnected analytics endpoints:** Frontend does not yet consume `/facets`, `/summary`, `/categories/top`, `/comparison`, `/alerts`, `/b2b`, or `/b2c`, and has no filter UI, anomaly alerts table, or B2B vs. B2C comparison page.

## 3. Runtime Status (verified in GitHub Codespaces, 2026-12-02)
- `docker compose up --build` starts both services; `/health` returns `{"status":"ok"}`, `/docs` and the UI on `5173` return `200`, and the Vite proxy serves 360 rows from `/api/metrics`.
- `pytest`: 15 passed (1 Starlette deprecation warning about `httpx`). Vitest: 5 passed. `npx tsc -b`: no errors. `npm run lint`: no errors.
- Full command log: `verification.md`, section 5.

## 4. Next Priorities (derived from the known gaps above, not a product roadmap)
1. Parse `YYYY-MM-DD` dates without the UTC shift in `financial-utils.ts` (gap 2), with a Vitest case.
2. Replace the hardcoded `"2024 - Full Year"` label with the real data range, e.g. from `GET /api/metrics/facets` (gap 1).
3. Fix the `profitPercent !== 0` empty-state check (gap 4).
4. Reject `start_date > end_date` in `/api/metrics/comparison` with a `pytest` case (gap 5).
5. Remove or use `mock-data.ts` (gap 6).
6. Wire the unused analytics endpoints only when a feature needs them (gap 7).
