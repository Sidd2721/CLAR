# Unified CLAR Container (Next.js 16 Pro UI + FastAPI Backend)

FROM node:20-slim AS frontend-builder
WORKDIR /app/frontend

COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci --no-audit --no-fund

COPY frontend ./
COPY scripts/contrast.mjs /app/scripts/contrast.mjs

ARG NEXT_PUBLIC_GOOGLE_CLIENT_ID=
ENV BACKEND_URL=http://127.0.0.1:8081 \
    NEXT_PUBLIC_API_BASE_URL=/api \
    NEXT_PUBLIC_APP_ENV=production \
    NEXT_PUBLIC_GOOGLE_CLIENT_ID=${NEXT_PUBLIC_GOOGLE_CLIENT_ID} \
    NEXT_TELEMETRY_DISABLED=1

RUN npm run build

FROM python:3.11-slim AS runner
WORKDIR /app

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    NODE_ENV=production \
    APP_ENV=production \
    CLAR_HOST=0.0.0.0 \
    CLAR_API_PORT=8081 \
    BACKEND_URL=http://127.0.0.1:8081 \
    NEXT_PUBLIC_API_BASE_URL=/api \
    NEXT_PUBLIC_APP_ENV=production \
    NEXT_TELEMETRY_DISABLED=1

RUN apt-get update && apt-get install -y --no-install-recommends \
    libpq5 \
    && rm -rf /var/lib/apt/lists/*

# Node runtime for Next.js production server (zero extra apt repos needed)
COPY --from=frontend-builder /usr/local/bin/node /usr/local/bin/node

COPY requirements.txt ./
RUN pip install --no-cache-dir -r requirements.txt

COPY alembic.ini ./
COPY alembic ./alembic
COPY backend ./backend
COPY scripts ./scripts

COPY --from=frontend-builder /app/frontend/package.json ./frontend/package.json
COPY --from=frontend-builder /app/frontend/next.config.mjs ./frontend/next.config.mjs
COPY --from=frontend-builder /app/frontend/public ./frontend/public
COPY --from=frontend-builder /app/frontend/.next ./frontend/.next
COPY --from=frontend-builder /app/frontend/node_modules ./frontend/node_modules
COPY --from=frontend-builder /app/frontend/index.html ./frontend/index.html

EXPOSE 8000

CMD ["python", "scripts/start_clar.py"]
