# CLAR — Think Before You Spend

CLAR is a **pre-spend decision intelligence** web app. Before buying something, you enter the amount and category, and CLAR returns a deterministic verdict — **ALLOW**, **WARN**, or **REFLECT** — along with plain-English reasons, work-hours cost, active goal impact, and real benchmark numbers (FD, gold, mutual fund NAV, and public holidays).

## Privacy Promises

1. **No Bank Access:** CLAR never connects to bank accounts, cards, UPI handles, or account aggregators.
2. **No Payments:** CLAR never initiates, processes, holds, or blocks any payment.
3. **No Transaction Tracking:** CLAR never scrapes SMS/emails or tracks background transactions.
4. **Deterministic & Transparent:** Identical inputs always produce the identical verdict, and money is stored as integer paise (`amount_paise`) or `Decimal` — never `float`.

---

## Architecture Overview

```
Browser (Next.js 16 + TypeScript + Tailwind)
   │  same-origin /api/*
   ▼
Next.js Rewrite Proxy (BACKEND_URL)
   │  HTTPS + Bearer JWT (HS256)
   ▼
FastAPI Backend (backend/main.py)
   ├── Deterministic Engine (5 rules -> ALLOW / WARN / REFLECT)
   ├── Benchmark Providers (Gold, FD, MFAPI, Frankfurter, Calendarific)
   └── SQLAlchemy + Alembic ──▶ PostgreSQL (Neon in prod / Postgres 16 in Docker)
```

See [docs/architecture.md](docs/architecture.md) for the full layered diagram.

---

## Quickstart

### Option A: One-Command Docker Compose (Recommended)

**Prerequisites:** [Docker Desktop](https://www.docker.com/products/docker-desktop/) (with Compose v2).

```bash
cp .env.example .env
cp frontend/.env.example frontend/.env.local
docker compose up --build -d
```

- Frontend: http://localhost:3000
- Backend API & Swagger UI: http://localhost:8000/docs
- Health check: http://localhost:8000/healthz

### Option B: Manual Local Setup (Python venv + Node.js)

**Prerequisites:** Python 3.11+, Node.js 20+, PostgreSQL 16 (or a Neon PostgreSQL URL).

1. **Backend:**
   ```bash
   python -m venv .venv
   # Windows: .\.venv\Scripts\Activate.ps1
   # macOS/Linux: source .venv/bin/activate
   pip install -r requirements.txt
   cp .env.example .env
   # Edit .env with your DATABASE_URL and a 32+ byte JWT_SECRET_KEY
   alembic upgrade head
   uvicorn backend.main:app --reload --port 8000
   ```

2. **Frontend (new terminal):**
   ```bash
   cd frontend
   npm install
   cp .env.example .env.local
   npm run dev
   ```

---

## Running Tests & Builds

```bash
# Backend unit & API tests
pytest

# Frontend production build
cd frontend && npm run build

# Frontend E2E tests (Playwright)
cd frontend && npx playwright test
```

---

## Documentation

- [Architecture](docs/architecture.md)
- [API Contract (from OpenAPI)](docs/api-contract.md)
- [Decision Engine Rules](docs/decision-engine.md)
- [Benchmark Sources & Cache](docs/benchmark-sources.md)
- [Security & Threat Model](docs/security.md)
- [Production Deployment Guide (Neon + Render + Vercel)](docs/deployment.md)

---

## Team & Contributing

Built by **Team CtrlFuture**:
- Shubham Maurya — `https://github.com/Shubham-M11`
- Avadut Sakpal — `https://github.com/Sidd2721`
- Ranjit Bhardwaj — `https://github.com/Ranjit1406`
- Husamuddin Choudhary — `https://github.com/HusamuddinChoudhary`

Contributions are welcome! Please open an issue or pull request using the templates in `.github/`.

## License

This project is licensed under the [MIT License](LICENSE) (assumed standard open-source license for the repository).
