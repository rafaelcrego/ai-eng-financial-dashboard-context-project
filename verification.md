# Phase 1 — Repository Verification & Audit Trail (`Financial Dashboard`)

> Source repository audited: `https://github.com/4GeeksAcademy/ai-eng-financial-dashboard-context-project` (`main`, 41 files).
> Legend: **✅ Verified in source files or by running it** · **❌ Incorrect assumption corrected** · **❓ Not verified**

---

## 1. Verified Repository Map & Entry Points

| Layer | Path | Role & Entry Point | Verification |
|---|---|---|---|
| Root orchestration | `docker-compose.yml` | Builds and runs `backend` (`8000:8000`, `5678:5678`) and `frontend` (`5173:5173`, `depends_on: [backend]`) with live bind mounts | ✅ Verified (`docker-compose.yml`) |
| Agent instructions | `AGENTS.md` | Instructs agents to check `./.agents/rules`, `./.agents/skills`, and `./memory-bank` before analyzing/modifying code | ✅ Verified (`AGENTS.md`) |
| Backend app | `backend/app/main.py` | FastAPI app (`title="Financial Metrics API"`), permissive `CORSMiddleware` (`allow_origins=["*"]`), includes router from `app.routes` | ✅ Verified (`backend/app/main.py`) |
| Backend routes & data | `backend/app/routes.py` | 9 endpoints, Pydantic models, and deterministic mock generator (`generate_mock_movements(seed=42)`, 360 rows: 30/month × 12 months) | ✅ Verified (`backend/app/routes.py`) |
| Backend container | `backend/Dockerfile` | `python:3.13-slim`; runs `python -m debugpy --listen 0.0.0.0:5678 -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload` | ✅ Verified (`backend/Dockerfile`) |
| Backend tests | `backend/tests/test_routes.py` | 15 `pytest` tests (`conftest.py` + `httpx` client) covering helper functions and all 9 routes | ✅ Verified (`backend/tests/test_routes.py`) |
| Frontend entry | `frontend/src/main.tsx`, `frontend/src/App.tsx` | React 19 + TypeScript 6 + Vite 8 + Tailwind CSS v4 + Recharts 3 dashboard fetching `${API_BASE_URL}/api/metrics` | ✅ Verified (`frontend/package.json`, `frontend/src/App.tsx`) |
| Frontend proxy | `frontend/vite.config.ts` | Alias `@` → `./src`; proxies `/api` → `http://backend:8000` (`changeOrigin: true`) | ✅ Verified (`frontend/vite.config.ts`) |
| Frontend utilities & tests | `frontend/src/lib/financial-utils.ts`, `financial-utils.test.ts` | KPI/monthly aggregation & formatters + 5 Vitest unit tests | ✅ Verified (`frontend/src/lib/financial-utils.test.ts`, 5 `it(...)` blocks) |

---

## 2. Startup Commands & Ports (From Repo Files Only)

- **Documented primary command (`README.md`, `docker-compose.yml`):**
  ```bash
  docker compose up --build
  ```
- **Declared ports (`docker-compose.yml`, `backend/Dockerfile`, `frontend/Dockerfile`):**
  - Frontend (Vite dev server): `http://localhost:5173` (inside Codespaces: forward port `5173`)
  - Backend (FastAPI / Uvicorn): `http://localhost:8000` (Swagger OpenAPI docs: `http://localhost:8000/docs`)
  - Backend debugger (`debugpy`): port `5678`

---

## 3. Claim-by-Claim Verification Summary

| # | Claim | Evidence / File | Status |
|---|---|---|---|
| 1 | The backend exposes 9 endpoints (`/health`, `/api/metrics`, `/api/metrics/facets`, `/api/metrics/summary`, `/api/metrics/categories/top`, `/api/metrics/comparison`, `/api/metrics/alerts`, `/api/metrics/b2b`, `/api/metrics/b2c`). | `backend/app/routes.py` | ✅ |
| 2 | The frontend currently calls only `GET /api/metrics` and computes KPIs and monthly series client-side. | `frontend/src/App.tsx`, `frontend/src/lib/financial-utils.ts` | ✅ |
| 3 | The frontend uses Next.js (`next/image`, App Router) on port `3000`. | `frontend/package.json`, `frontend/vite.config.ts`, `frontend/Dockerfile` | ❌ Corrected below |
| 4 | The backend loads data from a database or CSV file persisted across requests. | `backend/app/routes.py` (`generate_mock_movements(seed=42)`) | ❌ Corrected below |
| 5 | `frontend/src/lib/mock-data.ts` feeds the live dashboard UI. | `frontend/src/App.tsx` | ❌ Corrected below |
| 6 | The Vite dev proxy forwards `/api` to `localhost:8000`. | `frontend/vite.config.ts` | ❌ Corrected below |
| 7 | `docker compose up --build` starts cleanly in Codespaces, serving UI on `5173` and Swagger on `8000/docs`. | Live run, section 5 | ✅ Verified in Codespaces |
| 8 | Existing test suites (`pytest` in `backend/`, `npm test` / `vitest` in `frontend/`) pass cleanly out of the box. | Live run, section 5 | ✅ Verified in Codespaces (15 + 5 passed) |

---

## 4. Verification Trail (Erroneous Assumption → Verified Correction)

1. **Wrong:** Assuming the frontend is Next.js on port `3000`.
   - **Correction:** `frontend/package.json` and `frontend/vite.config.ts` confirm it is **React `^19.2.4` + Vite `^8.0.4` + Tailwind CSS `^4.2.2`** served on port **`5173`** (`frontend/Dockerfile`).
2. **Wrong:** Assuming the backend reads from PostgreSQL/SQLite or a static CSV.
   - **Correction:** `backend/app/routes.py` has no database; `generate_mock_movements(seed=42)` regenerates 360 deterministic mock `FinancialMovement` objects in memory on every request (rolling dates relative to `date.today()`).
3. **Wrong:** Assuming `frontend/src/lib/mock-data.ts` is imported by `App.tsx`.
   - **Correction:** `frontend/src/App.tsx` fetches live data from `${API_BASE_URL}/api/metrics`; `mock-data.ts` contains static 2024 movements and is currently unused by `App.tsx`.
4. **Wrong:** Assuming the Vite proxy forwards `/api` to `localhost:8000`.
   - **Correction:** `frontend/vite.config.ts` sets `target: "http://backend:8000"`, the Docker Compose service name. `README.md` and `frontend/.env.example` say no extra variables are needed in local development or Codespaces (both run through Docker Compose); `VITE_API_BASE_URL` is only an override for a different backend origin. Running Vite on the host without Docker was **not** tested (❓): from the config alone, `backend` would not resolve there.
5. **Wrong:** Assuming `/api/metrics` supports a `business_type` filter parameter like `/api/metrics/summary`.
   - **Correction:** In `backend/app/routes.py`, `GET /api/metrics` accepts only `start_date`, `end_date`, `category`, and `operation_type`; B2B/B2C raw movements are exposed via `/api/metrics/b2b` and `/api/metrics/b2c` (or `business_type` on `/summary`, `/categories/top`, `/comparison`, and `/alerts`).

### Second review pass (2026-12-02)
The first draft came from an AI coding agent. A second agent re-checked every claim against the source files and found three more wrong claims, which were corrected in all files that repeated them:

6. **Wrong:** "6 Vitest unit tests" in `frontend/src/lib/financial-utils.test.ts`.
   - **Correction:** the file has **5** `it(...)` blocks.
7. **Wrong:** "`frontend/tsconfig.app.json` enables `strict`."
   - **Correction:** neither `tsconfig.app.json` nor `tsconfig.node.json` sets `strict`. What they set is `noUnusedLocals`, `noUnusedParameters`, `erasableSyntaxOnly` and `verbatimModuleSyntax`; `any` is flagged by ESLint (`frontend/eslint.config.js` → `tseslint.configs.recommended`).
8. **Wrong:** "`npx tsc --noEmit` type-checks the frontend."
   - **Correction:** `frontend/tsconfig.json` has `"files": []` and only `references`, so plain `tsc --noEmit` checks nothing (confirmed live: 0 files, section 5). The repo's own build uses `tsc -b` (`frontend/package.json` → `"build": "tsc -b && vite build"`).

---

## 5. Live Run (GitHub Codespaces, 2026-12-02)

Commands run from the repository root, exactly as the repo documents them (`README.md`, `docker-compose.yml`):

| Check | Command | Observed result |
|---|---|---|
| Start both services | `docker compose up --build -d` | exit 0; `backend` running on `8000` and `5678`, `frontend` running on `5173` |
| Backend health | `curl localhost:8000/health` | `{"status":"ok"}` |
| Swagger UI | `curl -o /dev/null -w '%{http_code}' localhost:8000/docs` | `200` |
| Frontend | `curl -o /dev/null -w '%{http_code}' localhost:5173` | `200` |
| Vite proxy | `curl localhost:5173/api/metrics` | JSON array with `360` rows (proxy to `backend:8000` works) |
| Backend tests | `docker compose exec -T backend pytest -q` | `15 passed, 1 warning` (Starlette deprecation warning about `httpx` in `fastapi/testclient.py`, not a test failure) |
| Frontend tests | `docker compose exec -T frontend npm test` | `Test Files 1 passed (1)`, `Tests 5 passed (5)` |
| Type-check (wrong command) | `docker compose exec -T frontend npx tsc --noEmit --listFilesOnly` | `0` files listed: it checks nothing |
| Type-check (right command) | `docker compose exec -T frontend npx tsc -b` | exit 0, no errors (`tsconfig.app.json` alone covers 14 files in `src/`) |
| Lint | `docker compose exec -T frontend npm run lint` | exit 0, no errors or warnings |
