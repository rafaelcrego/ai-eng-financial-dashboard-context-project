/**
 * Query parameter type specifications for the Financial Metrics Dashboard frontend.
 *
 * Every interface and property below was checked against the FastAPI route
 * signatures in `backend/app/routes.py` and the live OpenAPI schema
 * (`GET /openapi.json`) on 2026-12-02 (evidence: `verification.md`).
 */

import type { BusinessType, Category, GroupBy, OperationType } from "./api-types";

/**
 * Shared optional inclusive calendar date range filter supported across analytics endpoints.
 * When both fields are omitted or undefined, the backend returns data across the full dataset.
 * The backend does NOT reject `start_date > end_date` (it answers `200` with `[]`),
 * so the frontend must block inverted ranges before sending a request.
 */
export interface DateRangeFilter {
  /**
   * Optional inclusive start date formatted as `YYYY-MM-DD` (ISO 8601 calendar date).
   * Omit or leave undefined to apply no lower date bound.
   */
  start_date?: string;
  /**
   * Optional inclusive end date formatted as `YYYY-MM-DD` (ISO 8601 calendar date).
   * Omit or leave undefined to apply no upper date bound.
   */
  end_date?: string;
}

/**
 * Query parameters accepted by `GET /api/metrics`.
 * Note: `backend/app/routes.py` does NOT accept `business_type` on `/api/metrics`
 * (use `/api/metrics/b2b`, `/api/metrics/b2c`, or `/api/metrics/summary` for line filtering).
 */
export interface MetricsParams extends DateRangeFilter {
  /** Optional category filter; must match one of the 5 `Category` values. */
  category?: Category;
  /** Optional operation type filter: `"income"` or `"outcome"`. */
  operation_type?: OperationType;
}

/**
 * Query parameters accepted by `GET /api/metrics/alerts`.
 * Extends `DateRangeFilter` so anomaly alerts respect the dashboard's active date window.
 */
export interface AlertsParams extends DateRangeFilter {
  /**
   * Optional relative spike threshold ratio above which a period triggers an alert
   * (`increase_ratio > threshold`).
   * Backend default: `0.3` (30% increase). Backend constraint: `>= 0`.
   * Frontend UI constraint (per PM brief): restrict user input to `0.01`..`1.0` (step `0.01`).
   */
  threshold?: number;
  /**
   * Optional aggregation period granularity for computing outcome totals and baseline averages.
   * Valid values: `"day"`, `"week"`, or `"month"`. Backend default: `"month"`.
   */
  group_by?: GroupBy;
  /**
   * Optional business line filter (`"B2B"` or `"B2C"`).
   * Omit to evaluate combined company-wide outcome anomalies.
   */
  business_type?: BusinessType;
}

/**
 * Query parameters accepted by `GET /api/metrics/categories/top`.
 * Extends `DateRangeFilter` so top-category rankings respect the selected date range.
 */
export interface TopCategoriesParams extends DateRangeFilter {
  /**
   * Movement direction to rank.
   * Valid values: `"income"` or `"outcome"`.
   * CRITICAL: Backend default is `"outcome"`; Feature 3 (B2B vs B2C income comparison)
   * MUST explicitly pass `operation_type: "income"`.
   */
  operation_type?: OperationType;
  /**
   * Maximum number of ranked categories to return.
   * Valid integer range enforced by backend (`Query(default=5, ge=1, le=20)`): `1` to `20`.
   * Backend default: `5`.
   */
  limit?: number;
  /**
   * Optional business line filter (`"B2B"` or `"B2C"`).
   * Feature 3 issues two parallel requests: one with `"B2B"` and one with `"B2C"`.
   */
  business_type?: BusinessType;
}

/**
 * Query parameters accepted by `GET /api/metrics/summary`.
 * Extends `DateRangeFilter`; used in Feature 3 to obtain full-group B2B vs. B2C income totals
 * for the comparison chart and `% of group total` denominator when needed.
 */
export interface SummaryParams extends DateRangeFilter {
  /** Aggregation granularity (`"day"`, `"week"`, `"month"`). Backend default: `"month"`. */
  group_by?: GroupBy;
  /** Optional category filter. */
  category?: Category;
  /** Optional movement direction filter (`"income"` or `"outcome"`). */
  operation_type?: OperationType;
  /** Optional business line filter (`"B2B"` or `"B2C"`). */
  business_type?: BusinessType;
}
