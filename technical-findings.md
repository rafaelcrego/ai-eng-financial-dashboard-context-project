# Phase 2 — Technical Findings & Proposed Agent Rules (`Financial Dashboard`)

> Every convention, risk, and proposed rule below cites concrete files verified in `4GeeksAcademy/ai-eng-financial-dashboard-context-project`.

---

## 1. Existing Repository Conventions

### A. Architecture & API Layer
- **Two-service Docker Compose layout:** `docker-compose.yml` runs FastAPI (`backend/`, port `8000`, `debugpy` on `5678`) and Vite/React (`frontend/`, port `5173`).
- **Single-router FastAPI backend:** `backend/app/main.py` initializes `FastAPI(title="Financial Metrics API")` with permissive CORS and mounts `router` from `backend/app/routes.py`.
- **Typed literals & Pydantic schemas:** `backend/app/routes.py` centralizes domain literals (`OperationType`, `Category`, `BusinessType`, `GroupBy`) and Pydantic models (`FinancialMovement`, `MetricsFacets`, `MetricsSummaryItem`, `TopCategoryItem`, `MetricsComparison`, `MetricsAlert`).
- **Frontend API convention:** `frontend/src/App.tsx` reads `import.meta.env.VITE_API_BASE_URL` (default `""`, relying on Vite proxy `/api` → `http://backend:8000` in `frontend/vite.config.ts`).

### B. Naming, TypeScript & Styling Conventions
- **File naming:** Frontend uses `kebab-case` filenames (`financial-types.ts`, `financial-utils.ts`, `dashboard-header.tsx`, `kpi-row.tsx`, `income-outcome-chart.tsx`) with `PascalCase` React components and `camelCase` utilities.
- **TypeScript compiler flags:** `frontend/tsconfig.app.json` sets `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly` (forbids TS enums and parameter properties) and `verbatimModuleSyntax` (type-only imports must be marked with `type`; the repo style is inline `import { type X }`, see `frontend/src/App.tsx`). It does **not** set `strict` explicitly. `any` is flagged by ESLint (`frontend/eslint.config.js` → `tseslint.configs.recommended`).
- **Type-check entry point:** `frontend/tsconfig.json` has `"files": []` plus `references` to `tsconfig.app.json` and `tsconfig.node.json`, so type-checking must use `tsc -b` (as `npm run build` does), not plain `tsc --noEmit`.
- **Path alias:** `@/` maps to `./src/` (`frontend/vite.config.ts` → `resolve.alias`, `frontend/tsconfig.app.json` → `paths`).
- **Styling & design tokens:** Tailwind CSS v4 (`@import "tailwindcss"` in `frontend/src/index.css`) with shadcn/ui (`frontend/components.json`: `new-york` style, `zinc` base, `cssVariables: false`; icons from `lucide-react` in `frontend/package.json`) and OKLCH CSS variables for light/dark themes (`--chart-income`, `--chart-outcome`, `--chart-profit`, `--income-badge*`, `--outcome-badge*`, `--profit-badge*`). `App.tsx` locks `<main className="dark ...">`.

### C. Testing & Documentation
- **Backend tests:** `backend/tests/conftest.py` + `backend/tests/test_routes.py` (15 `pytest` tests using `httpx` / FastAPI `TestClient`).
- **Frontend tests:** `frontend/src/lib/financial-utils.test.ts` (5 Vitest unit tests covering KPI calculation, monthly grouping, and formatting).
- **Agent discovery hook:** Root `AGENTS.md` already directs coding agents to inspect `./.agents/rules`, `./.agents/skills`, and `./memory-bank`.

---

## 2. Verified Bugs, Gaps & Change Risks

| # | Category | Concrete Evidence | Impact / Risk for Future Changes |
|---|---|---|---|
| R1 | **Date / Timezone Bug** | `frontend/src/lib/financial-utils.ts` (`computeMonthlyData` calls `new Date(m.create_date)` + local `getFullYear()`/`getMonth()`) | `"YYYY-MM-DD"` parses as UTC midnight; in negative-UTC timezones, records on the 1st of a month shift into the previous month, distorting charts and totals. |
| R2 | **Hardcoded Period Label** | `frontend/src/App.tsx` (`<DashboardHeader period="2024 - Full Year" />`) | Backend `generate_mock_movements` generates rolling dates relative to `date.today()` (not fixed to 2024), so the header displays stale/false dates. |
| R3 | **Mixed UI Language** | `frontend/src/App.tsx` (Spanish error banner `"No se pudo cargar la informacion financiera..."` inside an English UI) | Inconsistent user-facing copy across headers, charts, and error banners. |
| R4 | **Chart Empty-State Bug** | `frontend/src/components/dashboard/profit-percent-chart.tsx` (`hasData = data.some((d) => d.profitPercent !== 0)`) | A valid dataset where income equals outcome (`profitPercent === 0`) is falsely rendered as *"No data available to display"*. |
| R5 | **Missing Backend Range Validation** | `backend/app/routes.py` (`GET /api/metrics/comparison` accepts `start_date > end_date`) | Returns a meaningless negative-window comparison instead of HTTP 400/422. |
| R6 | **Unused Backend Endpoints & Client Aggregation** | `frontend/src/App.tsx` calls only `/api/metrics`; 7 analytics endpoints in `backend/app/routes.py` are unused; `frontend/src/lib/mock-data.ts` is unused dead data. | Agents adding new features may duplicate server analytics client-side or invent endpoint shapes unless directed to `backend/app/routes.py` / `/docs`. |
| R7 | **Docker-Only Proxy Target** | `frontend/vite.config.ts` (`target: "http://backend:8000"`); `README.md` and `frontend/.env.example` document the proxy for Docker Compose (local or Codespaces) | Inferred from the config, not executed: running Vite on the host without Docker would not resolve `backend`; `frontend/.env.example` documents `VITE_API_BASE_URL` as the override. |
| R8 | **Unsolicited Business Logic Edits** | `backend/app/routes.py` deterministic `seed=42` financial calculations | During documentation/context/spec tasks, an unconstrained agent may "helpfully" rewrite Python calculations or fix bugs out of scope, breaking expected test fixtures. |

---

## 3. Proposed `.agents/rules/` Mapped to Repository Evidence

1. **`scope-and-verification.md`** *(Always active)*
   - Grounded in: `AGENTS.md`, R6, R7, R8.
   - Purpose: Require file/OpenAPI verification before stating contracts, ban modifying `backend/app/routes.py` or React logic during docs/spec-only tasks, and clarify Docker vs. host proxy setup.
2. **`backend-api-contracts.md`** *(Globs: `backend/**/*.py`)*
   - Grounded in: `backend/app/routes.py`, `backend/app/main.py`, R5, R8.
   - Purpose: Preserve Pydantic models, `Literal` domain enums, deterministic `seed=42` generator, and 2-decimal/4-decimal rounding conventions; validate date ranges explicitly on any new or edited endpoints.
3. **`frontend-react-tailwind-ts.md`** *(Globs: `frontend/src/**/*.{ts,tsx,css}`)*
   - Grounded in: `frontend/tsconfig.app.json`, `frontend/src/index.css`, `frontend/src/lib/financial-utils.ts`, R1, R2, R3, R4.
   - Purpose: Enforce `kebab-case` files, the repo's TS settings (type-only imports marked with `type`, no `any`, no enums), Tailwind v4 CSS variables (no hardcoded hex colors), UTC-safe `YYYY-MM-DD` string parsing (avoiding R1), consistent English UI copy (avoiding R3), and accurate empty-state checks (avoiding R4).
4. **`testing-and-dev-workflow.md`** *(Globs: `**/tests/**`, `**/*.test.ts`, `docker-compose.yml`)*
   - Grounded in: `backend/tests/test_routes.py`, `frontend/src/lib/financial-utils.test.ts`, `frontend/package.json` scripts, `frontend/tsconfig.json`, `docker-compose.yml`.
   - Purpose: Require running `pytest` for backend edits and `npm test` (Vitest) + `npx tsc -b` + `npm run lint` for frontend edits, keep commits atomic per phase, and preserve live-reload Docker volumes.
