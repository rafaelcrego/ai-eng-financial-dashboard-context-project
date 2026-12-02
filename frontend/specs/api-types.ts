/**
 * API response type specifications for the Financial Metrics Dashboard frontend.
 *
 * Every interface and property name below was checked against the Pydantic models
 * in `backend/app/routes.py` and the live OpenAPI schema (`GET /openapi.json`) on
 * 2026-12-02 (evidence: `verification.md`). Type-checked with `strict` on through
 * `specs/tsconfig.json`: no `any`, no `object`, and erasable syntax only.
 */

/** Direction of a financial movement as defined by `OperationType` in `backend/app/routes.py`. */
export type OperationType = "income" | "outcome";

/**
 * Classification bucket for a financial movement as defined by `Category` in `backend/app/routes.py`.
 * Note: In the backend mock generator, `income` records use `"sales"` or `"others"`,
 * whereas `outcome` records use `"suppliers"`, `"operational"`, `"administrative"`, or `"others"`.
 */
export type Category =
  | "suppliers"
  | "sales"
  | "operational"
  | "administrative"
  | "others";

/** Customer segment / business line as defined by `BusinessType` in `backend/app/routes.py`. */
export type BusinessType = "B2B" | "B2C";

/** Aggregation time granularity as defined by `GroupBy` in `backend/app/routes.py`. */
export type GroupBy = "day" | "week" | "month";

/**
 * Single financial movement item returned inside the array from
 * `GET /api/metrics`, `GET /api/metrics/b2b`, and `GET /api/metrics/b2c`.
 * Matches Pydantic model `FinancialMovement` in `backend/app/routes.py`.
 */
export interface FinancialMovement {
  /** Transaction date serialized as an ISO 8601 calendar date string (`YYYY-MM-DD`). */
  create_date: string;
  /** Positive monetary amount in USD (rounded to 2 decimal places). */
  amount: number;
  /** Movement direction: `"income"` or `"outcome"`. */
  operation_type: OperationType;
  /** Financial category bucket; one of the 5 `Category` union values. */
  category: Category;
  /** Business segment that generated the movement: `"B2B"` or `"B2C"`. */
  business_type: BusinessType;
}

/**
 * Array payload returned by `GET /api/metrics`, `GET /api/metrics/b2b`, and `GET /api/metrics/b2c`.
 */
export type MetricsResponse = FinancialMovement[];

/**
 * Metadata and valid filter bounds returned by `GET /api/metrics/facets`.
 * Matches Pydantic model `MetricsFacets` in `backend/app/routes.py`.
 */
export interface FacetsResponse {
  /** Sorted distinct operation types present in the dataset (`["income", "outcome"]`). */
  operation_types: OperationType[];
  /** Sorted distinct business lines present in the dataset (`["B2B", "B2C"]`). */
  business_types: BusinessType[];
  /**
   * Sorted distinct categories present in the whole dataset. Global: `/facets` takes no
   * parameters, so this list is NOT filtered by `business_type` or `operation_type`.
   */
  categories: Category[];
  /** Earliest available movement date in the dataset, formatted as `YYYY-MM-DD`. */
  min_date: string;
  /** Latest available movement date in the dataset, formatted as `YYYY-MM-DD`. */
  max_date: string;
}

/**
 * Single detected spending anomaly entry returned by `GET /api/metrics/alerts`.
 * Matches Pydantic model `MetricsAlert` in `backend/app/routes.py`.
 *
 * API Mismatch Note: Although the PM brief describes a 3-period rolling average,
 * `backend/app/routes.py` computes `baseline_average` as the mean outcome of ALL
 * preceding periods in the filtered range (not a 3-period window).
 */
export interface AlertEntry {
  /**
   * Aggregated time bucket identifier matching the requested `group_by`:
   * `"YYYY-MM-DD"` (`day`), `"YYYY-Www"` ISO week (`week`), or `"YYYY-MM"` (`month`).
   */
  period: string;
  /** Total recorded `outcome` amount for this period in USD (rounded to 2 decimal places). */
  outcome_total: number;
  /**
   * Mean `outcome` amount across all prior periods in the filtered series, in USD
   * (rounded to 2 decimal places). The backend skips periods whose baseline is `0`.
   */
  baseline_average: number;
  /**
   * Relative spike ratio `(outcome_total - baseline_average) / baseline_average`,
   * rounded to 4 decimal places (e.g., `0.3521` represents a `35.21%` increase).
   * The backend keeps a period only when the unrounded ratio is `> threshold`,
   * so the returned (rounded) value is `>= threshold`.
   */
  increase_ratio: number;
}

/**
 * Top-level JSON array returned by `GET /api/metrics/alerts`.
 * Empty array (`[]`) when no periods exceed the requested spike threshold.
 */
export type AlertsResponse = AlertEntry[];

/**
 * Aggregated category row returned by `GET /api/metrics/categories/top`.
 * Matches Pydantic model `TopCategoryItem` in `backend/app/routes.py`.
 *
 * API Mismatch Note: The backend does NOT return a `% of group total` field;
 * the frontend must compute each category's percentage share client-side.
 */
export interface CategoryEntry {
  /** Financial category bucket name. */
  category: Category;
  /** Movement direction included in the aggregation (`"income"` or `"outcome"`). */
  operation_type: OperationType;
  /** Sum of `amount` for this category within the active filter, in USD (rounded to 2 decimals). */
  total_amount: number;
}

/**
 * Top-level JSON array returned by `GET /api/metrics/categories/top`,
 * sorted descending by `total_amount` and capped at `limit` items (empty `[]` if no matches).
 */
export type TopCategoriesResponse = CategoryEntry[];

/**
 * Period aggregate returned by `GET /api/metrics/summary`.
 * Matches Pydantic model `MetricsSummaryItem` in `backend/app/routes.py`.
 */
export interface MetricsSummaryItem {
  /**
   * Aggregated time bucket identifier:
   * `"YYYY-MM-DD"` (`day`), `"YYYY-Www"` (`week`), or `"YYYY-MM"` (`month`).
   */
  period: string;
  /** Sum of `income` movements in this period, in USD (rounded to 2 decimal places). */
  income: number;
  /** Sum of `outcome` movements in this period, in USD (rounded to 2 decimal places). */
  outcome: number;
  /** Net result (`income - outcome`) in this period, in USD (rounded to 2 decimal places). */
  net: number;
}

/** Top-level JSON array returned by `GET /api/metrics/summary`, sorted ascending by `period`. */
export type MetricsSummaryResponse = MetricsSummaryItem[];
