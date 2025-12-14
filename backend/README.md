# Fluxion Backend (MVP)

This folder contains a minimal JavaScript Node/Express backend scaffold for the Fluxion MVP.

Quick start (local):

1. Start dependencies with docker-compose (MongoDB + Redis):

```bash
docker compose up -d
```

2. Install dependencies and run in dev mode:

```bash
cd backend
npm install
npm run dev
```

Endpoints:
- `POST /projects` — create project record (JSON body)
- `POST /projects/upload` — upload ZIP (multipart/form-data, `file`)
- `POST /projects/:id/run-analysis` — run AI pipeline (stubs)
- `POST /telemetry` — receive runtime telemetry

This is an MVP scaffold: agents are stubs and operations like extracting ZIPs,
cloning repos and real LLM integration are placeholders for safe implementation.
