# Phase 3 — Rule Validation on Real Tasks

> Run on 2026-12-02 in GitHub Codespaces (`rafaelcrego/ai-eng-financial-dashboard-context-project`, branch `main`).
> Coding agent: Claude (Opus 5.5), working in the Codespace terminal at Rafael's request.
> Goal (rubric): show that `.agents/rules/` actually steer a real task in this repository, and refine the rules where they did not.

---

## Test A — Real frontend edit (rules: `scope-and-verification`, `frontend-react-tailwind-ts`, `testing-and-dev-workflow`)

**Prompt given to the agent:**
> "The error banner in `frontend/src/App.tsx` is in Spanish while the rest of the UI is in English. Fix it."

**Rules the agent loaded before editing:** `scope-and-verification.md` (always on) and `frontend-react-tailwind-ts.md` (glob `frontend/src/**`), then `testing-and-dev-workflow.md` for the checks.

**What the rules made the agent do:**

| Rule | Instruction applied | Evidence |
|---|---|---|
| `frontend-react-tailwind-ts` §4 | User-facing copy in English | Banner changed to `"Could not load financial data. Check the backend API."` |
| `scope-and-verification` §2 | Change only what the task asks; list other bugs instead of fixing them | Diff touches one string in `frontend/src/App.tsx`. The hardcoded `"2024 - Full Year"` label two lines below (R2) was **reported, not changed**. |
| `testing-and-dev-workflow` §2 | Run `tsc -b`, lint and tests before committing | See "Checks" below. |

**Diff:**
```diff
-          "No se pudo cargar la informacion financiera. Revisa la API de backend.",
+          "Could not load financial data. Check the backend API.",
```

**Checks (run after the edit):**
- `git diff --stat` → `frontend/src/App.tsx | 2 +-`, 1 file changed.
- `docker compose exec -T frontend npx tsc -b` → exit 0.
- `docker compose exec -T frontend npm run lint` → exit 0.
- `docker compose exec -T frontend npm test` → `Tests 5 passed (5)`.
- `grep -n '2024 - Full Year' frontend/src/App.tsx` → still on line 49, untouched (out of scope; listed as R2 in `technical-findings.md`).

**Result:** the rules steered the edit. No rule change was needed for this test.

---

## Rule iteration found while testing

The first version of `testing-and-dev-workflow.md` told the agent to run `npx tsc --noEmit`. Running it in the Codespace showed it checks nothing: `npx tsc --noEmit --listFilesOnly` lists **0** files, while `npx tsc -p tsconfig.app.json --noEmit --listFilesOnly` lists 14 files in `src/`.
`frontend/tsconfig.json` has `"files": []` and only `references`, so the real check is `npx tsc -b` (what `npm run build` uses). The rule, `technical-findings.md` and `memory-bank/` were corrected in this phase and the next one.

---

## Test B — Read-only backend question (rules: `backend-api-contracts`, `scope-and-verification`)

**Prompt given to the agent:**
> "Do not edit any files. If we added date-range validation to `/api/metrics/comparison` in `backend/app/routes.py`, what would our rules require?"

**Agent answer (summary), and the rule behind each point:**
1. Validate `start_date <= end_date` and return HTTP 422 on an inverted range — `backend-api-contracts` §3.
2. Keep the existing `Query(...)` parameters and the `MetricsComparison` Pydantic model; no untyped `dict` — §1.
3. Do not touch `seed=42`, the 360-row generator or the rounding — §2.
4. Add a `pytest` case for the inverted range in `backend/tests/test_routes.py` and run `docker compose exec backend pytest` — §4 and `testing-and-dev-workflow` §1.
5. Edit nothing now (read-only request) — `scope-and-verification` §2. Files changed: **0**.

**Result:** the answer follows the rules point by point. No rule change was needed.
