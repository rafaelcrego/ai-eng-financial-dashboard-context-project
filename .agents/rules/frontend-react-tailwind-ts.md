---
description: "TypeScript, React 19, Tailwind v4, date-handling, and UI copy conventions for frontend/src/."
globs: ["frontend/src/**/*.{ts,tsx,css}", "frontend/specs/**/*.{ts,md}"]
alwaysApply: false
---
# Rule · Frontend React, TypeScript & Tailwind v4 Conventions

**Scope:** `frontend/src/**/*.{ts,tsx,css}` and `frontend/specs/**/*.{ts,md}`

## Rationale
`frontend/tsconfig.app.json` sets `verbatimModuleSyntax`, `erasableSyntaxOnly`, `noUnusedLocals` and `noUnusedParameters` (it does not set `strict` explicitly), `frontend/eslint.config.js` applies `tseslint.configs.recommended` (flags `any`), `frontend/src/index.css` defines OKLCH Tailwind v4 design tokens, and the audit uncovered concrete bugs in `financial-utils.ts` (UTC date shift), `App.tsx` (hardcoded 2024 label and Spanish error string in an English UI), and `profit-percent-chart.tsx` (`!== 0` empty-state bug).

## Instructions
1. **TypeScript compliance:**
   - Never use `any` or bare `object`.
   - Mark type-only imports with `type` (`verbatimModuleSyntax`), following the repo style `import { type X } from "..."` (`frontend/src/App.tsx`, `frontend/src/lib/financial-utils.ts`).
   - Use union literal types instead of TypeScript `enum` (`erasableSyntaxOnly`).
2. **File & symbol naming:** Use `kebab-case` for file names (`date-range-filter.tsx`), `PascalCase` for React components/interfaces, `camelCase` for functions/variables, and the `@/` alias for `src/` imports.
3. **Timezone-safe `YYYY-MM-DD` date handling:** Never derive month/day keys from `new Date("YYYY-MM-DD")` with local `getFullYear()`/`getMonth()` (causes off-by-one-month shifts in negative-UTC timezones, as seen in `financial-utils.ts`). Parse ISO date strings directly (`slice(0, 7)` or explicit numeric splitting).
4. **Consistent UI copy & accurate empty states:**
   - Keep all user-facing text in **English** (the Spanish error banner in `App.tsx` was the example that motivated this rule; it was fixed during rule validation).
   - Check empty states via `data.length === 0`, not `value !== 0` (a `0%` profit period is valid data, not missing data).
5. **Styling & charts:** Use Tailwind v4 utility classes, shadcn/ui primitives under `frontend/src/components/ui/`, and theme CSS variables from `frontend/src/index.css` (`--chart-income`, `--chart-outcome`, `--chart-profit`) instead of hardcoded hex values.
6. **Consume backend analytics endpoints:** Prefer existing endpoints in `backend/app/routes.py` (`/api/metrics/facets`, `/summary`, `/categories/top`, `/alerts`, `/comparison`) instead of re-implementing aggregations client-side or reading unused `frontend/src/lib/mock-data.ts`.
