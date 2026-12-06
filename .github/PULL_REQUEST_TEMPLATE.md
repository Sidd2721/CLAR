## Summary
Describe what this PR changes and why.

## Area
- [ ] Backend (`backend/`)
- [ ] Frontend (`frontend/`)
- [ ] Database / Migrations (`alembic/`)
- [ ] Deployment / Docs (`docker-compose.yml`, `docs/`, `README.md`)

## Verification
- [ ] `pytest` passes (`.\.venv\Scripts\python.exe -m pytest` or `pytest`)
- [ ] `npm run build` passes inside `frontend/`
- [ ] No secrets, `.env` files, or `*.db` files are included in the diff
- [ ] Money values use integer paise or `Decimal` (never `float`)
