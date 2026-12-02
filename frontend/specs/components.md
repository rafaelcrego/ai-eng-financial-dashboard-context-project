# Frontend Component Specifications (`Financial Metrics Dashboard`)

> Scope: Frontend component contracts for Features 1, 2, and 3 only.
> All prop types reference `./api-types.ts` and `./param-types.ts`. No React components, `fetch` calls, or backend edits are implemented in this specification phase.
> All user-facing copy must be in **English** and styled using Tailwind v4 utility classes + shadcn/ui primitives (`Card`, `Skeleton`) + CSS variables in `frontend/src/index.css`.

---

## Feature 1 — Date Range Filter on Home Dashboard

### Component: `DateRangeFilterBar`
Planned path (for implementation phase): `frontend/src/components/dashboard/date-range-filter-bar.tsx`

- **Placement:** top of the home dashboard, directly below `DashboardHeader` and above the KPI cards.
- **State owner:** `App.tsx` keeps one `DateRangeFilter` in `useState`. The home dashboard (Features 1 and 2) and the comparison view (Feature 3) read and update that same state, so switching views keeps the selected dates.

#### Props
```ts
interface DateRangeFilterBarProps {
  /** Active filter values (`start_date` and/or `end_date` in `YYYY-MM-DD`, or undefined when empty). */
  value: DateRangeFilter;
  /** Earliest and latest dates available in the dataset, sourced from `GET /api/metrics/facets`. */
  availableRange: Pick<FacetsResponse, "min_date" | "max_date"> | null;
  /** Whether `/api/metrics/facets` is currently loading. */
  isLoadingRange: boolean;
  /** Callback invoked ONLY when the updated filter is valid (never fires for inverted dates). */
  onChange: (next: DateRangeFilter) => void;
  /** Resets both inputs to empty (`{}`), restoring the full unfiltered dataset. */
  onReset: () => void;
}
```

#### Resolved Ambiguities & Explicit Rules
1. **Available dataset range hint:** Displays `"Available data: {min_date} to {max_date}"` adjacent to the date inputs once `availableRange` resolves. Also sets HTML `min={availableRange.min_date}` and `max={availableRange.max_date}` attributes on both `<input type="date">` controls as a soft guide without breaking manual typing.
2. **Dynamic header period:** Replaces the hardcoded `period="2024 - Full Year"` prop that `App.tsx` passes to `DashboardHeader` with the active range: the `facets` bounds when unfiltered (e.g. `"2025-12-02 – 2026-11-27"` on 2026-12-02; the mock dates roll with `date.today()`), or the active filtered bounds. Dates are shown as the raw `YYYY-MM-DD` strings, never through `new Date(...)` (UTC shift).
3. **Single-date-input behavior (EXPLICIT):**
   - **Both empty (`{}`):** Valid. Dashboard fetches unfiltered data (`GET /api/metrics` without `start_date`/`end_date`).
   - **Only `start_date` filled (`{ start_date: "2026-03-01" }`):** Valid. Queries from `start_date` inclusive through the latest available record (`end_date` omitted from query string). Helper hint shows `"Showing data from 2026-03-01 onward"`.
   - **Only `end_date` filled (`{ end_date: "2026-06-30" }`):** Valid. Queries from the earliest available record through `end_date` inclusive (`start_date` omitted from query string). Helper hint shows `"Showing data up to 2026-06-30"`.
   - **Equal dates (`start_date === end_date`):** Valid (inclusive single-day range).
4. **Invalid range behavior (`start_date > end_date`):**
   - Displays inline validation error: `"Start date must be on or before end date."`
   - **Blocks `onChange` / blocks any API request** while the range is inverted (preserving the last valid dashboard data on screen so no spurious `GET` is triggered).
5. **Reset control:** A `"Clear dates"` button is visible/enabled whenever either `value.start_date` or `value.end_date` is set; clicking it clears both inputs, clears any validation error, and invokes `onReset()`.

#### Conditional Rendering States
| Condition | Rendered UI |
|---|---|
| `isLoadingRange === true` | Compact `<Skeleton />` placeholder in the available-range caption area; inputs remain visible and usable. |
| `availableRange === null && !isLoadingRange` | Range caption hidden (or shows `"Dataset range unavailable"`); inputs remain functional without `min`/`max` bounds. |
| `start_date > end_date` | Inline destructive validation message below inputs; red border ring on inputs; API call suppressed. |
| Valid filter active (`start_date` or `end_date` set) | `"Clear dates"` button enabled + subtle caption summarizing active single-sided or bounded range. |

---

## Feature 2 — Anomaly Alerts Table on Home Dashboard

Rendered below the existing `IncomeOutcomeChart` and `ProfitPercentChart` on the home dashboard. Must subscribe to the same active `DateRangeFilter` from Feature 1.

### Component 1: `AnomalyAlertsSection`
Planned path: `frontend/src/components/dashboard/anomaly-alerts-section.tsx`

#### Props
```ts
interface AnomalyAlertsSectionProps {
  /** Active date filter inherited from Home Dashboard Feature 1. */
  dateRange: DateRangeFilter;
  /** Current spike threshold ratio (`0.01` to `1.0`, default `0.3`). */
  threshold: number;
  /** Callback fired when the user submits/updates a valid threshold within `0.01`..`1.0`. */
  onThresholdChange: (nextThreshold: number) => void;
  /** Alerts returned by `GET /api/metrics/alerts`. */
  alerts: AlertsResponse;
  /** Loading state for the alerts request. */
  isLoading: boolean;
  /** Non-null English error message if `/api/metrics/alerts` failed. */
  error: string | null;
}
```

### Component 2: `ThresholdControl`
Planned path: `frontend/src/components/dashboard/threshold-control.tsx`

#### Props
```ts
interface ThresholdControlProps {
  /** Current numeric ratio (`0.01`..`1.0`, default `0.3`). */
  value: number;
  /** Called only when input parses as a finite number within `[0.01, 1.0]`. */
  onChange: (nextValue: number) => void;
  /** Disables control while loading if desired. */
  disabled?: boolean;
}
```
- **Resolved ambiguity:** Accepts ratio values `0.01` to `1.0` (step `0.01`, default `0.3`; with step `0.05` and minimum `0.01` the browser would reject `0.3`) and shows the percentage equivalent beside it (e.g., `"0.30 (30% above baseline)"`). If the user enters `< 0.01`, `> 1.0`, or `NaN`, displays `"Threshold must be between 0.01 (1%) and 1.0 (100%)."` and does **not** fire `onChange` or fetch `/api/metrics/alerts`.

### Component 3: `AnomalyAlertsTable`
Planned path: `frontend/src/components/dashboard/anomaly-alerts-table.tsx`

#### Props
```ts
interface AnomalyAlertsTableProps {
  /** Non-empty or empty array of detected anomaly entries (`AlertsResponse`). */
  alerts: AlertsResponse;
  /** Active threshold ratio, used to contextualize the empty-state message. */
  threshold: number;
}
```

#### Table Columns (4 Required Columns)
| Column Header | Source Field | Formatting & API Alignment Note |
|---|---|---|
| **Period** | `entry.period` | Rendered verbatim (`"YYYY-MM"` for default `group_by="month"`). |
| **Recorded Outcome** | `entry.outcome_total` | Formatted with `formatCurrency` (USD, 0 decimals or 2 decimals consistent with dashboard). |
| **Baseline Average (Prior Periods)** | `entry.baseline_average` | Formatted with `formatCurrency`. Subtitle/tooltip notes: *"Mean outcome of all prior periods in the selected range"* (explicitly reflecting real backend math rather than 3-period rolling average). |
| **Percentage Increase** | `entry.increase_ratio` | Rendered as `+{formatPercent(entry.increase_ratio * 100)}` (e.g. `0.3521` → `+35.2%`) inside an outcome/alert badge using `--outcome-badge*` CSS tokens. |

#### Conditional Rendering States (`AnomalyAlertsSection` & `AnomalyAlertsTable`)
| Condition | Rendered UI |
|---|---|
| `isLoading === true` | Card shell with header + 3-row `<Skeleton />` table placeholder. |
| `error !== null` | English error banner inside the Card (`"Unable to load anomaly alerts. Please verify the backend API."`) without crashing the rest of the dashboard. |
| `!isLoading && !error && alerts.length === 0` (**EXPLICIT EMPTY STATE**) | Dedicated empty-state panel inside the Card: *"No spending anomalies detected for the selected date range at the current threshold (`{threshold * 100}%`)."* (Renders **no** empty `<tbody>` table rows). |
| `!isLoading && !error && alerts.length > 0` | Full 4-column semantic `<table>` (`<thead>` + `<tbody>`) ordered chronologically by `entry.period`, plus summary count badge (`"{alerts.length} anomalies"`). |

---

## Feature 3 — B2B vs. B2C Comparison View

A dedicated view/page reachable via top-level navigation between `"Overview"` (Home Dashboard) and `"B2B vs B2C"` (Comparison View). Includes its own `DateRangeFilterBar` instance (reusing Feature 1's component contract), bound to the same shared `DateRangeFilter` state in `App.tsx`.

### Component 0: `DashboardViewTabs`
Planned path: `frontend/src/components/dashboard/dashboard-view-tabs.tsx`

Rendered in the header area of `App.tsx`, above both views. `App.tsx` owns `activeView` in `useState` (no router, see below).

#### Props
```ts
type DashboardView = "overview" | "b2b-vs-b2c";

interface DashboardViewTabsProps {
  /** View currently shown. Default: `"overview"`. */
  activeView: DashboardView;
  /** Called when the user picks the other tab. */
  onViewChange: (next: DashboardView) => void;
}
```
- Tab labels: `"Overview"` and `"B2B vs B2C"`. The active tab has `aria-selected="true"`.

### Component 1: `BusinessComparisonPage`
Planned path: `frontend/src/components/comparison/business-comparison-page.tsx`

#### Props
```ts
interface BusinessComparisonPageProps {
  /** Active date range filter for the comparison view. */
  dateRange: DateRangeFilter;
  /** Dataset date bounds from `GET /api/metrics/facets`. */
  availableRange: Pick<FacetsResponse, "min_date" | "max_date"> | null;
  /** Top 5 income categories for B2B (`GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2B`). */
  b2bCategories: TopCategoriesResponse;
  /** Top 5 income categories for B2C (`GET /api/metrics/categories/top?operation_type=income&limit=5&business_type=B2C`). */
  b2cCategories: TopCategoriesResponse;
  /** Total B2B income in USD for the active date range (used for chart & `% of group total` denominator). */
  b2bTotalIncome: number;
  /** Total B2C income in USD for the active date range (used for chart & `% of group total` denominator). */
  b2cTotalIncome: number;
  /** Loading flags per request group, so each panel shows its own skeleton. */
  isLoadingB2b: boolean;
  isLoadingB2c: boolean;
  isLoadingTotals: boolean;
  /** Per-request error messages, so one failing request does not hide the other panels. */
  b2bError: string | null;
  b2cError: string | null;
  /** Error from the two `GET /api/metrics/summary` calls (group totals). */
  totalsError: string | null;
  /** Date range handlers forwarded to `DateRangeFilterBar`. */
  onDateRangeChange: (next: DateRangeFilter) => void;
  onDateRangeReset: () => void;
}
```

#### Resolved Ambiguities
- **`% of group total` calculation:** Since `TopCategoryItem` in `backend/app/routes.py` does not include a percentage field, each table computes `(entry.total_amount / groupTotalIncome) * 100` client-side (falling back to `0.0%` if `groupTotalIncome <= 0`). `groupTotalIncome` is derived from `GET /api/metrics/summary?business_type=B2B|B2C` (sum of `item.income`) so percentages stay accurate even if more than 5 income categories ever exist (on 2026-12-02, with 2 income categories per line, the summary totals equal the sum of the returned rows; see `verification.md`).
- **Rows come only from `/categories/top`:** `GET /api/metrics/facets` returns the global category list (no `business_type` filter, see README M7). Never build table rows from `facets.categories`; that would list categories with no income for that line.
- **Totals failure:** if `totalsError` is set, both tables still show Category and Total Income, the `% of Group Total` column shows `"—"`, and only `BusinessIncomeComparisonChart` shows the error.
- **Navigation without router bloat:** Because `frontend/package.json` does **not** install `react-router-dom`, the page can be mounted via a top-level view tab/state toggle in `App.tsx` (no new routing dependency required unless decided at implementation time).

### Component 2: `TopIncomeCategoriesTable`
Planned path: `frontend/src/components/comparison/top-income-categories-table.tsx`

*(Rendered twice side-by-side in a responsive 2-column grid `grid-cols-1 lg:grid-cols-2`: once with `businessType="B2B"` and once with `businessType="B2C"`.)*

#### Props
```ts
interface TopIncomeCategoriesTableProps {
  /** Business line label (`"B2B"` or `"B2C"`). */
  businessType: BusinessType;
  /** Ranked top-5 income categories for this business line (`TopCategoriesResponse`). */
  categories: TopCategoriesResponse;
  /** Total income for this business line in the active date range (USD), used to compute `% of group total`. `null` while the totals load or after `totalsError`: the % column then shows `"—"`. */
  groupTotalIncome: number | null;
  /** Loading state for this business line panel. */
  isLoading: boolean;
  /** Error message for this business line panel, or `null`. */
  error: string | null;
}
```

#### Table Columns (3 Required Columns)
1. **Category:** Capitalized `entry.category` label (e.g., `"Sales"`, `"Others"`).
2. **Total Income:** `formatCurrency(entry.total_amount)`.
3. **% of Group Total:** `groupTotalIncome === null ? "—" : formatPercent(groupTotalIncome > 0 ? (entry.total_amount / groupTotalIncome) * 100 : 0)`.

#### Conditional Rendering States (Independent per B2B and B2C Panel!)
| Condition | Rendered UI |
|---|---|
| `isLoading === true` | Card titled `"Top 5 Income Categories — {businessType}"` with 5-row `<Skeleton />` placeholder. |
| `error !== null` | Card displays English error message (`"Unable to load {businessType} top income categories."`) without blocking the sibling panel. |
| `!isLoading && !error && categories.length === 0` (**EXPLICIT EMPTY STATE FOR BOTH B2B AND B2C**) | Panel renders explicit empty state: *"No {businessType} income categories found for the selected date range."* (Must work independently for B2B alone, B2C alone, or both simultaneously.) |
| `!isLoading && !error && categories.length > 0` | 3-column table showing up to 5 rows sorted descending by `total_amount`, plus footer showing total `{businessType}` income. *(Note: if fewer than 5 income categories exist — e.g., mock data has only `sales` and `others` — render only the returned rows with no synthetic placeholder rows.)* |

### Component 3: `BusinessIncomeComparisonChart`
Planned path: `frontend/src/components/comparison/business-income-comparison-chart.tsx`

*(Rendered full-width below the two side-by-side tables.)*

#### Props
```ts
interface BusinessIncomeComparisonChartProps {
  /** Total B2B income in USD for the active date range. */
  b2bTotalIncome: number;
  /** Total B2C income in USD for the active date range. */
  b2cTotalIncome: number;
  /** Loading state for the comparison totals. */
  isLoading: boolean;
  /** Error message if summary totals failed to load. */
  error: string | null;
}
```

#### Conditional Rendering States
| Condition | Rendered UI |
|---|---|
| `isLoading === true` | Card with `<Skeleton />` chart block (`h-[300px]`). |
| `error !== null` | Card with English error state (`"Unable to load B2B vs. B2C income comparison."`). |
| `b2bTotalIncome === 0 && b2cTotalIncome === 0` | Explicit empty-state message: *"No B2B or B2C income recorded for the selected date range."* |
| At least one segment `> 0` | Recharts `ResponsiveContainer` + `BarChart` comparing `B2B` vs. `B2C` total income in USD, styled with CSS theme tokens from `frontend/src/index.css` and accessible currency tooltips (if one segment is `0`, still renders both bars so the `$0` segment is visible). |
