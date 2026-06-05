# AGENTS.md

Guidance for AI agents working in the Resume Matcher monorepo.

## Project overview

Resume Matcher is a monorepo with two apps:

| App | Path | Stack |
|-----|------|-------|
| Backend API | `apps/backend` | Python 3.13+, FastAPI, TinyDB, LiteLLM, uv |
| Frontend UI | `apps/frontend` | Next.js 16, React 19, npm |

There is no root `package.json`. Install and run each app from its own directory.

## Cursor Cloud specific instructions

### Services to run (local dev)

| Service | Command | Port |
|---------|---------|------|
| Backend | `cd apps/backend && uv run uvicorn app.main:app --reload --port 8000` | 8000 |
| Frontend | `cd apps/frontend && npm run dev` | 3000 |

The frontend proxies `/api/*` to `http://127.0.0.1:8000` by default. Both processes must be running for full E2E flows (including PDF export).

### PATH for uv

`uv` installs to `~/.local/bin`. Ensure `export PATH="$HOME/.local/bin:$PATH"` in the shell before running backend commands if `uv` is not found.

### Backend setup notes

- Copy `apps/backend/.env.example` → `apps/backend/.env` on first run.
- Use `uv sync --extra dev` (not `--group dev`; dev deps are optional extras in `pyproject.toml`).
- `uv` downloads Python 3.13 automatically; system Python may be older.
- Health at `/api/v1/health` returns `degraded` without a valid LLM key — expected in dev.
- Data persists in `apps/backend/data/` (TinyDB JSON files; no separate DB server).

### Frontend setup notes

- Use `npm install` in `apps/frontend` (lockfile: `package-lock.json`).
- Optional: `apps/frontend/.env.sample` → `.env.local` only if backend is not on port 8000.

### Quality checks

```bash
# Backend tests (from apps/backend)
uv run pytest

# Frontend lint + tests (from apps/frontend)
npm run lint
npm run test
npm run build
```

### Optional dependencies

- **LLM provider or Ollama** — required only for AI features (tailoring, cover letters). Configure via Settings UI or `.env`.
- **Playwright Chromium** — required only for PDF export: `uv run python -m playwright install chromium` (after `uv sync`).

### API quick reference

- Health: `GET /api/v1/health`
- Status: `GET /api/v1/status`
- Job upload: `POST /api/v1/jobs/upload` with `{"job_descriptions": ["..."]}`

See `SETUP.md` and `docs/agent/quickstart.md` for full documentation.
