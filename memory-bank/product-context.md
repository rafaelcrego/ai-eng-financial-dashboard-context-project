# Product Context — Financial Metrics Dashboard

## 1. What the Product Currently Is
A full-stack financial metrics web dashboard that displays company financial movements (`income` vs. `outcome`) across B2B and B2C business lines and categories (`suppliers`, `sales`, `operational`, `administrative`, `others`).

## 2. Currently Implemented User Experience (`frontend/src/App.tsx`)
The live UI currently renders a single dark-mode dashboard view containing:
- **Header (`dashboard-header.tsx`):** Displays title and a hardcoded period string (`"2024 - Full Year"` in `App.tsx`).
- **4 KPI Summary Cards (`kpi-row.tsx`, `kpi-card.tsx`):** `Total Income`, `Total Outcome`, `Profit` (`income - outcome`), and `Profit Margin` (`profit / income * 100`), formatted via `formatCurrency` (USD, 0 decimals) and `formatPercent` (1 decimal) in `frontend/src/lib/financial-utils.ts`.
- **Income vs. Outcome Line Chart (`income-outcome-chart.tsx`):** Recharts `LineChart` plotting monthly income and outcome totals.
- **Profit Percentage Line Chart (`profit-percent-chart.tsx`):** Recharts `LineChart` plotting monthly profit percentage with a `y={0}` reference line.
- **Loading & Error States:** Skeleton placeholders (`components/ui/skeleton.tsx`) while fetching and a static error banner if `/api/metrics` fails.

## 3. Data Model (`backend/app/routes.py`)
- **Dataset:** Deterministic in-memory mock generator `generate_mock_movements(seed=42)` producing **360 financial movements** (30/month × 12 rolling months relative to `date.today()`).
- **Dimensions:**
  - `operation_type`: `"income"` | `"outcome"`
  - `business_type`: `"B2B"` (~55%) | `"B2C"` (~45%)
  - `category`: income is `"sales"` (~90%) or `"others"` (~10%); outcome is picked uniformly from `"suppliers"`, `"operational"`, `"administrative"` and `"others"` (~25% each) — `OUTCOME_CATEGORIES` and the income branch of the generator in `backend/app/routes.py`
  - `amount`: float (`800..12000` for income, `500..9000` for outcome)
  - `create_date`: ISO `YYYY-MM-DD` (`date`)

## 4. Available Backend Capabilities Not Yet Wired to UI
The backend already exposes analytics endpoints in `backend/app/routes.py` that the UI does not yet consume:
- Available facets and dataset date bounds (`GET /api/metrics/facets`)
- Grouped period summaries by day/week/month (`GET /api/metrics/summary`)
- Top categories by income/outcome and B2B/B2C (`GET /api/metrics/categories/top`)
- Period-over-period net comparison (`GET /api/metrics/comparison`)
- Spending anomaly alerts (`GET /api/metrics/alerts`)
- B2B-only and B2C-only movement feeds (`GET /api/metrics/b2b`, `GET /api/metrics/b2c`)
