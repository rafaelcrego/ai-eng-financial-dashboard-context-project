---
description: "Testing, type-checking, and atomic commit verification workflow for the Financial Dashboard repo."
globs: ["backend/tests/**", "frontend/**/*.test.ts", "docker-compose.yml"]
alwaysApply: false
---
# Rule · Testing & Verification Workflow

**Scope:** `backend/tests/**`, `frontend/**/*.test.ts`, and `docker-compose.yml`.

## Rationale
The repository includes 15 backend `pytest` tests (`backend/tests/test_routes.py`), 5 frontend Vitest tests (`frontend/src/lib/financial-utils.test.ts`), a project-references TypeScript setup (`frontend/tsconfig.json` has `"files": []`, so only `tsc -b` checks anything) and ESLint (`frontend/eslint.config.js`). Running the right check per layer catches regressions early without wasting tokens.

## Instructions
1. **Backend changes:** Run `pytest` inside the backend container (`docker compose exec backend pytest`) and verify Swagger OpenAPI at `http://localhost:8000/docs`.
2. **Frontend changes:** Run `npx tsc -b`, `npm run lint` and `npm test` (Vitest) inside `frontend/` (or via `docker compose exec frontend ...`) before committing. Do not use plain `npx tsc --noEmit` as proof: with this `tsconfig.json` it checks no files.
3. **Avoid trivial/dead tests:** Every test must assert observable business or contract behavior (e.g., date filtering, empty state, schema bounds), never tautologies.
4. **Atomic commits:** Keep one focused commit per project phase or feature; inspect `git status` and `git diff` before committing to ensure no unrelated files were modified.
