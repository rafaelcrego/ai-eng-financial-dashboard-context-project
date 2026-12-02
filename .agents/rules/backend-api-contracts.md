---
description: "Conventions and safety guardrails for FastAPI routes, Pydantic models, and financial mock data in backend/."
globs: ["backend/**/*.py"]
alwaysApply: false
---
# Rule · Backend FastAPI Contracts & Data Integrity

**Scope:** `backend/**/*.py`

## Rationale
`backend/app/routes.py` defines all domain literals (`OperationType`, `Category`, `BusinessType`, `GroupBy`), Pydantic response models, deterministic mock data (`generate_mock_movements(seed=42)`), and 9 API routes tested by 15 tests in `backend/tests/test_routes.py`.

## Instructions
1. **Reuse canonical literals and Pydantic models:** Use existing `OperationType`, `Category`, `BusinessType`, `GroupBy`, and Pydantic schemas in `backend/app/routes.py`; do not return untyped `dict` payloads for analytics routes.
2. **Protect deterministic fixtures:** Do not change `seed=42`, record count (`360`), or rounding precision (2 decimals for amounts/percentages, 4 decimals for `increase_ratio`) unless the task explicitly calls for modifying the data generator and updating `backend/tests/test_routes.py`.
3. **Keep route contracts explicit:** Validate query parameters with FastAPI `Query(...)` bounds (e.g., `limit` `ge=1, le=20`, `threshold` `ge=0`). For any new or modified date-range endpoint, validate `start_date <= end_date` and return HTTP 422/400 on inverted ranges.
4. **Update tests with contract changes:** Every route or schema change must have matching `pytest` coverage in `backend/tests/test_routes.py`.
