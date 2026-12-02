# M3 Verification Trail (`feature/frontend-specs`)

> Checked on 2026-12-02 in GitHub Codespaces (`rafaelcrego/ai-eng-financial-dashboard-context-project`, branch `feature/frontend-specs`), with the stack started by `docker compose up --build -d`.
> Legend: ✅ verified by running it · ❌ wrong claim, corrected · ❓ not verified

## 1. Spec types vs. the live OpenAPI schema
A short Python script read `http://localhost:8000/openapi.json` and printed every response field and query parameter.

| Feature | Endpoint | Backend model | Spec type | Status |
|---|---|---|---|---|
| F1 | `GET /api/metrics/facets` (no params) | `MetricsFacets` | `FacetsResponse` | ✅ same 5 fields, all required |
| F1 | `GET /api/metrics` | `FinancialMovement[]` | `MetricsResponse` + `MetricsParams` | ✅ same 5 fields; params `start_date`, `end_date`, `category`, `operation_type` (no `business_type`) |
| F2 | `GET /api/metrics/alerts` | `MetricsAlert[]` | `AlertsResponse` + `AlertsParams` | ✅ same 4 fields; `threshold` default `0.3`, minimum `0`, no maximum; `group_by` default `month` |
| F3 | `GET /api/metrics/categories/top` | `TopCategoryItem[]` | `TopCategoriesResponse` + `TopCategoriesParams` | ✅ same 3 fields; `operation_type` default `outcome`; `limit` default `5`, range `1`–`20` |
| F3 | `GET /api/metrics/summary` | `MetricsSummaryItem[]` | `MetricsSummaryResponse` + `SummaryParams` | ✅ same 4 fields; `group_by` default `month` |

## 2. Behaviour checks (live calls)
| Check | Request | Result | Used in |
|---|---|---|---|
| Dataset range | `/api/metrics/facets` | `min_date` `2025-12-02`, `max_date` `2026-11-27`; `categories` = all 5 | F1 header, M7 |
| Default alerts | `/api/metrics/alerts` | `200`, 3 alerts, lowest `increase_ratio` `0.3118` | F2 |
| Weekly alerts | `/api/metrics/alerts?group_by=week` | `200`, 14 alerts | F2 |
| High threshold | `/api/metrics/alerts?threshold=2` | `200`, `[]` | F2 empty state |
| Negative threshold | `/api/metrics/alerts?threshold=-1` | `422` | M2 |
| Default top categories | `/api/metrics/categories/top` | `200`, 4 rows, all `outcome` | M5 |
| Income top, B2B | `/api/metrics/categories/top?operation_type=income&business_type=B2B` | 2 rows: `sales` 557,903.97 · `others` 57,636.75 | F3 case 1 |
| Income top, B2C | same, `business_type=B2C` | 2 rows: `sales` 574,193.41 · `others` 68,412.74 | F3 case 1 |
| Group totals | `/api/metrics/summary?operation_type=income&business_type=B2B` and `B2C`, sum of `income` | 615,540.72 and 642,606.15: equal to the sum of the rows above | `% of group total` |
| Limit above max | `/api/metrics/categories/top?limit=21` | `422` | `limit` range |
| Empty date param | `/api/metrics?start_date=` | `422` | omit empty query keys |
| Range after the data | `/api/metrics?start_date=2099-01-01` | `200`, `[]` | F1 case 3 |
| Inverted range | `/api/metrics?start_date=2026-06-01&end_date=2026-01-01` | `200`, `[]`, no error | M8 |

The mock data rolls with `date.today()` (`generate_mock_movements` in `backend/app/routes.py`), so the dates and amounts above are those of 2026-12-02.

## 3. Type-check and lint
| Command | Result |
|---|---|
| `docker compose exec -T frontend npx tsc -p specs/tsconfig.json --listFilesOnly` | lists `specs/api-types.ts` and `specs/param-types.ts` |
| `docker compose exec -T frontend npx tsc -p specs/tsconfig.json` | exit 0, with `strict` on |
| `docker compose exec -T frontend npx eslint specs` | exit 0 |
| `docker compose exec -T frontend npx tsc -b` | exit 0 (app build check, unchanged) |

## 4. Wrong claims in the first draft (corrected)
The first draft came from an AI coding agent and was checked only against the source files. Running it found:
1. ❌ "Run `npx tsc --noEmit` to verify the specs." It checks 0 files here: `frontend/tsconfig.json` has `"files": []` and `tsconfig.app.json` only includes `src/`. → Added `specs/tsconfig.json` and the commands in section 3.
2. ❌ "`tsconfig.app.json` is `strict`." It does not set `strict`. → `specs/tsconfig.json` turns it on for the spec files only.
3. ❌ Threshold input with step `0.05` and minimum `0.01`: the browser would then accept only `0.01`, `0.06`, … and mark the default `0.3` as invalid. → Step `0.01`.
4. ❌ "`increase_ratio` is always strictly greater than `threshold`." The backend compares the unrounded ratio and then rounds it to 4 decimals. → `>= threshold` after rounding.
5. ❌ Example header range `"2025-12-01 – 2026-11-28"` was invented. → Real values from section 2, noted as rolling.
6. ❌ "The `"2024 - Full Year"` label is in `DashboardHeader`." It is a prop that `App.tsx` passes to `DashboardHeader`. → Reworded.

The same review also filled three gaps in `components.md`: where the date filter goes and which component owns its state, a named component for the Overview / B2B vs B2C navigation, and separate loading and error states for the totals request.

## 5. Not verified (❓)
- No UI was built: `components.md` holds contracts only, as this milestone asks.
- Swagger UI (`/docs`) was not opened in a browser; the same schema was read from `/openapi.json`.
