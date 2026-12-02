# Frontend Data Contract & Feature Specification (`frontend/specs/`)

> Handover-ready specification for the **Financial Metrics Dashboard** frontend (branch `feature/frontend-specs`).
> All endpoints, field names, types, defaults, and bounds below were checked against `backend/app/routes.py` and the live OpenAPI schema (`GET /openapi.json`) in GitHub Codespaces on 2026-12-02. Evidence: `verification.md`.
>
> **Strict Scope Boundary:** This folder specifies contracts and UI behavior ONLY. No React components, `fetch` calls, or backend files are modified in this milestone.

---

## 0. Files in This Specification Package
- **`api-types.ts`** — Strict TypeScript response types matching FastAPI Pydantic schemas (`FacetsResponse`, `AlertEntry`, `AlertsResponse`, `CategoryEntry`, `TopCategoriesResponse`, `MetricsResponse`, `MetricsSummaryResponse`).
- **`param-types.ts`** — Strict TypeScript query parameter interfaces (`DateRangeFilter`, `MetricsParams`, `AlertsParams`, `TopCategoriesParams`, `SummaryParams`).
- **`components.md`** — Component names, typed props, resolved PM ambiguities, and conditional rendering states for Features 1, 2, and 3.
- **`README.md`** *(this file)* — Authoritative data contract, verified backend mismatches, parameter rules, and edge cases.
- **`tsconfig.json`** — Type-check config for the spec files: extends `../tsconfig.app.json` and adds `strict`.
- **`verification.md`** — Live checks behind the claims in this folder (OpenAPI schema, real responses, type-check results).

### Verified PM Brief vs. Real Backend API Mismatches (Resolved Here)
| # | PM Brief Wording | Verified Backend Reality (`backend/app/routes.py`) | Spec Resolution |
|---|---|---|---|
| M1 | Anomaly baseline described as *"rolling average of previous 3 periods"* | `GET /api/metrics/alerts` computes `baseline_average` as the **mean of ALL prior periods** in the filtered series. | Label column as *"Baseline Average (Prior Periods)"* and explain exact backend math in tooltip/docs; do not claim a 3-period window. |
| M2 | Anomaly `threshold` range `0.01`–`1.0` (default `0.3`) | Backend enforces only `threshold: float = Query(default=0.3, ge=0)` (no upper cap `<= 1.0`). | Enforce `0.01`–`1.0` validation client-side in `ThresholdControl` before dispatching requests. |
| M3 | Anomaly *"percentage increase"* column | Backend returns `increase_ratio` as a decimal ratio rounded to 4 decimals (e.g., `0.3521`, not `35.21`). | Frontend multiplies `increase_ratio * 100` for display (e.g., `+35.2%`). |
| M4 | B2B/B2C tables show *"% of group total"* | `TopCategoryItem` returns only `category`, `operation_type`, and `total_amount` (no percentage field). | Frontend computes `(total_amount / groupTotalIncome) * 100` client-side using segment total income from `/api/metrics/summary`. |
| M5 | Feature 3 requests top 5 **income** categories | `GET /api/metrics/categories/top` defaults `operation_type` to **`"outcome"`**! | Frontend MUST always pass `operation_type=income` explicitly. |
| M6 | Alerts & Top Categories responses | Both endpoints return **top-level JSON arrays** (`AlertEntry[]`, `CategoryEntry[]`), not wrapped objects. | Typed as `type AlertsResponse = AlertEntry[]` and `type TopCategoriesResponse = CategoryEntry[]`. |
| M7 | B2B/B2C tables list each line's categories | `GET /api/metrics/facets` takes no parameters: its `categories` are global (all 5), not per business line. | Table rows come only from `/categories/top?business_type=…`; `facets` is used for date bounds only. |
| M8 | *(not covered by the brief)* Inverted date range | `GET /api/metrics` answers `200` with `[]` for `start_date > end_date` instead of an error (checked live). | The frontend validates the range and sends no request while it is inverted (Feature 1, case 1). |

---

## Feature 1 — Date Range Filter on Home Dashboard

### Consumed Endpoints
1. **`GET /api/metrics/facets`** *(called once on mount)*
   - **Request Params:** None
   - **Response Type:** `FacetsResponse` (`api-types.ts`)
   - **Purpose:** Retrieves `min_date` and `max_date` (`YYYY-MM-DD`) to display the dataset's available bounds near the filter controls and replace the hardcoded `"2024 - Full Year"` period that `App.tsx` passes to `DashboardHeader`.
2. **`GET /api/metrics`** *(called on mount and whenever valid `DateRangeFilter` changes)*
   - **Request Params Type:** `MetricsParams` (`param-types.ts`, extends `DateRangeFilter`)
   - **Response Type:** `MetricsResponse` (`FinancialMovement[]`, `api-types.ts`)

### Parameters & Constraints
| Parameter | Type | Required | Format / Valid Values | Default |
|---|---|:---:|---|---|
| `start_date` | `string` | No | ISO `YYYY-MM-DD` (inclusive lower bound) | Omitted (unbounded) |
| `end_date` | `string` | No | ISO `YYYY-MM-DD` (inclusive upper bound) | Omitted (unbounded) |
| `category` | `Category` | No | `"suppliers" \| "sales" \| "operational" \| "administrative" \| "others"` | Omitted |
| `operation_type` | `OperationType` | No | `"income" \| "outcome"` | Omitted |

*(Note: Omit undefined/empty query keys from the URL rather than sending `start_date=`, which FastAPI rejects with HTTP 422).*

### Edge Cases & Required UI Behavior (5 cases)
1. **Inverted dates (`start_date > end_date`):** Display inline validation error `"Start date must be on or before end date."`, keep the previously loaded dashboard metrics intact, and **do NOT dispatch any `GET /api/metrics` or `/api/metrics/alerts` request** (the backend would not reject it: it answers `200` with `[]`, see M8).
2. **Single-sided filter (only `start_date` OR only `end_date` entered):** Treat as valid; omit the empty parameter from the query string, fetch matching records, and show a concise active-filter caption (`"Showing data from {start_date} onward"` or `"Showing data up to {end_date}"`).
3. **Date range outside `[min_date, max_date]` (or single day with 0 movements):** Backend returns `200 OK` with `[]`. Dashboard displays `$0` KPIs and charts' explicit `"No data available to display"` states cleanly without crashing (and must NOT rely on `profitPercent !== 0` checks).
4. **`GET /api/metrics/facets` fails while `/api/metrics` succeeds:** Hide/degrade only the available-range caption (`"Dataset range unavailable"`); keep the date inputs and main dashboard fully functional.
5. **Timezone shift on `YYYY-MM-DD` strings:** Keep `min_date`, `max_date` and the filter values as strings and compare them as strings (`"2026-03-01" <= "2026-06-30"` works for ISO dates). Never format them through `new Date("YYYY-MM-DD")`: that is UTC midnight and shows the previous day in negative-UTC timezones (same bug as `computeMonthlyData` in `frontend/src/lib/financial-utils.ts`).

---

## Feature 2 — Anomaly Alerts Table on Home Dashboard

### Consumed Endpoint
- **`GET /api/metrics/alerts`** *(called on mount and whenever valid `DateRangeFilter` or valid `threshold` changes)*
  - **Request Params Type:** `AlertsParams` (`param-types.ts`, extends `DateRangeFilter`)
  - **Response Type:** `AlertsResponse` (`AlertEntry[]`, `api-types.ts`)

### Parameters & Constraints
| Parameter | Type | Required | Format / Valid Values | Default |
|---|---|:---:|---|---|
| `threshold` | `number` | No | UI: `0.01`–`1.0` (ratio); Backend: `>= 0` (backend keeps a period when the unrounded `increase_ratio > threshold`) | `0.3` |
| `group_by` | `GroupBy` | No | `"day" \| "week" \| "month"` | `"month"` |
| `start_date` | `string` | No | ISO `YYYY-MM-DD` (synced from Feature 1) | Omitted |
| `end_date` | `string` | No | ISO `YYYY-MM-DD` (synced from Feature 1) | Omitted |
| `business_type` | `BusinessType` | No | `"B2B" \| "B2C"` | Omitted (all lines) |

### Edge Cases & Required UI Behavior (4 cases)
1. **No anomalies detected (`alerts.length === 0`, e.g., high threshold like `0.95` or short 1-month date range where no prior baseline exists):** Render explicit empty-state message: *"No spending anomalies detected for the selected date range at the current threshold (`{threshold * 100}%`)."* Do not render an empty table grid.
2. **Threshold outside `[0.01, 1.0]` or non-numeric input (e.g., `0`, `-0.2`, `1.5`, empty string):** Show inline validation message (`"Threshold must be between 0.01 (1%) and 1.0 (100%)."`), preserve the previous valid alerts table, and block the API call.
3. **Inverted dates in Feature 1 (`start_date > end_date`):** Alerts section does NOT re-fetch with invalid dates; retains last valid alerts until dates are corrected or reset.
4. **Backend error on `/api/metrics/alerts` (5xx / network failure):** Render isolated English error banner inside `AnomalyAlertsSection` without disrupting KPI cards or main charts above it.

---

## Feature 3 — B2B vs. B2C Comparison View

### Consumed Endpoints
1. **`GET /api/metrics/facets`** *(reused for available date bounds only; its `categories` are global, see M7)* → `FacetsResponse`
2. **`GET /api/metrics/categories/top`** *(called twice in parallel: `business_type=B2B` and `business_type=B2C`)*
   - **Request Params Type:** `TopCategoriesParams` (`param-types.ts`, extends `DateRangeFilter`)
   - **Required explicit params:** `operation_type=income`, `limit=5`, `business_type="B2B"` | `"B2C"`
   - **Response Type:** `TopCategoriesResponse` (`CategoryEntry[]`, `api-types.ts`)
3. **`GET /api/metrics/summary`** *(called twice in parallel: `business_type=B2B` and `business_type=B2C`, with `operation_type=income` + active `DateRangeFilter`)*
   - **Request Params Type:** `SummaryParams` (`param-types.ts`, extends `DateRangeFilter`)
   - **Response Type:** `MetricsSummaryResponse` (`MetricsSummaryItem[]`, `api-types.ts`)
   - **Purpose:** Sums `item.income` per business line to obtain exact `b2bTotalIncome` and `b2cTotalIncome` for the comparison chart and `% of group total` denominator.

### Parameters & Constraints (`/api/metrics/categories/top`)
| Parameter | Type | Required | Format / Valid Values | Default |
|---|---|:---:|---|---|
| `operation_type` | `OperationType` | Yes (by Feature 3) | Must pass `"income"` (backend defaults to `"outcome"`) | `"outcome"` *(backend)* |
| `limit` | `number` | No | Integer `1`–`20` (`Query(default=5, ge=1, le=20)`) | `5` |
| `business_type` | `BusinessType` | Yes (by Feature 3) | `"B2B"` for left panel; `"B2C"` for right panel | Omitted |
| `start_date` | `string` | No | ISO `YYYY-MM-DD` (inclusive) | Omitted |
| `end_date` | `string` | No | ISO `YYYY-MM-DD` (inclusive) | Omitted |

### Edge Cases & Required UI Behavior (4 cases)
1. **Fewer than 5 income categories returned (normal in current mock dataset!):** Backend mock generator creates income only under `"sales"` (~90%) and `"others"` (~10%), so `TopCategoriesResponse` returns 2 rows, not 5. Render strictly the returned rows; never pad with fake zero-value rows.
2. **Empty top-5 for ONE business line while the other has data (asymmetric empty state, e.g., single-day date filter with B2B income only):** The empty panel renders *"No B2C income categories found for the selected date range."* while the B2B panel renders its ranked table normally, and the chart renders B2B's bar alongside B2C at `$0`.
3. **Empty top-5 for BOTH B2B and B2C (date range outside available data):** Both panels independently render their explicit empty-state messages, and `BusinessIncomeComparisonChart` renders *"No B2B or B2C income recorded for the selected date range."* (no division-by-zero `NaN%`).
4. **Partial failure (B2B request fails while B2C succeeds):** Display an isolated English error banner inside the B2B card while still rendering the B2C table cleanly.

---

## Verification Commands
Run from the repository root with the stack up (`docker compose up --build -d`):
```bash
docker compose exec -T frontend npx tsc -p specs/tsconfig.json   # spec types, strict on
docker compose exec -T frontend npx eslint specs
docker compose exec -T frontend npx tsc -b                       # app build check, unchanged
```
`specs/tsconfig.json` extends `tsconfig.app.json` (`verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals`, `noUnusedParameters`) and adds `strict`, which the app config does not set. A plain `npx tsc --noEmit` checks 0 files in this repo (`frontend/tsconfig.json` has `"files": []`), so it is not used. Results of the 2026-12-02 run: `verification.md`.
