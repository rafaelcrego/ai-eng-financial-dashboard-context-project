# Technical Context — Financial Metrics Dashboard

> Verified directly from `docker-compose.yml`, `backend/`, and `frontend/` source files.

## 1. Infrastructure & Startup (`docker-compose.yml`)
- **Start both services:** `docker compose up --build`
- **Services & Ports:**
  - `frontend` (`node:24-alpine`, `frontend/Dockerfile`): `http://localhost:5173` (hot reload via `./frontend:/app`, anonymous volume `/app/node_modules`, `depends_on: [backend]`).
  - `backend` (`python:3.13-slim`, `backend/Dockerfile`): `http://localhost:8000` (Swagger OpenAPI at `/docs`), plus `debugpy` debugger on port `5678`.
- **Proxy (`frontend/vite.config.ts`, `README.md`, `frontend/.env.example`):** Vite proxies `/api` → `http://backend:8000` (Docker Compose service name); no env vars are needed when running through Docker Compose, locally or in Codespaces. `VITE_API_BASE_URL` is an optional override for a different backend origin. Running Vite on the host without Docker is untested.

## 2. Backend Stack (`backend/`)
- **Dependencies (`backend/requirements.txt`):** `fastapi`, `uvicorn[standard]`, `debugpy`, `pytest`, `pytest-cov`, `httpx`.
- **Entry & Router:** `backend/app/main.py` (`FastAPI(title="Financial Metrics API")`, wildcard CORS) → `backend/app/routes.py`.
- **Verified Endpoints (9 total):**
  1. `GET /health` → `{"status": "ok"}`
  2. `GET /api/metrics` (`start_date?`, `end_date?`, `category?`, `operation_type?`) → `list[FinancialMovement]`
  3. `GET /api/metrics/facets` → `MetricsFacets` (`operation_types`, `business_types`, `categories`, `min_date`, `max_date`)
  4. `GET /api/metrics/summary` (`group_by=month`, `start_date?`, `end_date?`, `category?`, `operation_type?`, `business_type?`) → `list[MetricsSummaryItem]`
  5. `GET /api/metrics/categories/top` (`operation_type=outcome`, `limit=5 [1..20]`, `start_date?`, `end_date?`, `business_type?`) → `list[TopCategoryItem]`
  6. `GET /api/metrics/comparison` (**required** `start_date`, `end_date`; optional `business_type`) → `MetricsComparison`
  7. `GET /api/metrics/alerts` (`threshold=0.3 [>=0]`, `group_by=month`, `start_date?`, `end_date?`, `business_type?`) → `list[MetricsAlert]` *(baseline = mean of all prior periods' outcome)*
  8. `GET /api/metrics/b2b` (`start_date?`, `end_date?`, `category?`, `operation_type?`) → `list[FinancialMovement]`
  9. `GET /api/metrics/b2c` (`start_date?`, `end_date?`, `category?`, `operation_type?`) → `list[FinancialMovement]`
- **Tests:** `backend/tests/test_routes.py` (15 `pytest` tests).

## 3. Frontend Stack (`frontend/`)
- **Core dependencies (`frontend/package.json`):** React `^19.2.4`, TypeScript `~6.0.2`, Vite `^8.0.4`, Tailwind CSS `^4.2.2` (`@tailwindcss/vite`), Recharts `^3.8.1`, `lucide-react ^1.8.0`, shadcn/ui (`components.json`: `new-york`, `zinc`).
- **Quality & testing tools:** ESLint `^9.39.4` (`npm run lint`, `tseslint.configs.recommended`), Vitest `^4.1.4` (`npm test`; `frontend/src/lib/financial-utils.test.ts`, 5 unit tests).
- **TypeScript settings (`frontend/tsconfig.app.json`):** `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly`, `verbatimModuleSyntax`; no explicit `strict`. Type-check with `npx tsc -b` (`frontend/tsconfig.json` has `"files": []` and only `references`).
- **Path alias:** `@` → `./src` (`frontend/vite.config.ts`, `frontend/tsconfig.app.json` `paths`).
- **Theme variables (`frontend/src/index.css`):** OKLCH custom properties for `:root` and `.dark` (`--chart-income`, `--chart-outcome`, `--chart-profit`, `--*-badge*`).
