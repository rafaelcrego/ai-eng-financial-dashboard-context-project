---
description: "Always-active verification and scope discipline rule for the Financial Dashboard repo; prevents fabricated API contracts and unsolicited Python/React edits."
alwaysApply: true
---
# Rule · Scope Control & Evidence-First Verification

**Scope:** Always active across the repository.

## Rationale
Root `AGENTS.md` establishes a context-first workflow, while `backend/app/routes.py` contains deterministic `seed=42` financial calculations and 9 endpoints, of which `frontend/src/App.tsx` only calls `GET /api/metrics`. Without explicit scope guardrails, agents invent endpoint shapes or modify backend calculations during documentation/spec phases.

## Instructions
1. **Verify before asserting:** Never invent ports, endpoints, response properties, or dependencies. Always cite concrete files (`backend/app/routes.py`, `frontend/package.json`, `docker-compose.yml`, or live `http://localhost:8000/docs`).
2. **Respect task boundaries strictly:** During documentation, context, or specification tasks (e.g., editing `memory-bank/`, `.agents/`, `verification.md`, or spec documents), **never** modify Python business logic in `backend/app/` or React code in `frontend/src/` unless explicitly instructed. In code tasks, change only what the task asks for and list any other bug you notice instead of fixing it.
3. **Environment clarity:** Document startup via `docker compose up --build` (Frontend `5173`, Backend `8000`, `debugpy` `5678`). `frontend/vite.config.ts` proxies `/api` to `http://backend:8000` (the Docker Compose service), which `README.md` documents for local development and Codespaces; `VITE_API_BASE_URL` (`frontend/.env.example`) is only an override for a different backend origin.
4. **Preserve verification trail:** Whenever an assumption conflicts with the actual repo (e.g., PM wording vs. `backend/app/routes.py`), document the mismatch explicitly rather than silently guessing.
