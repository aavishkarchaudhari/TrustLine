# TrustLine

AI Voice-Cloning Fraud Trust System (PS 05). Assesses suspicious voice interactions and returns an explainable 0-100 risk score, a category (Low / Medium / High / Critical), reasons, and a recommended verification action.

This repository is currently in **Phase 0** (project setup). The project structure follows the architecture defined in `Architecture.md`. See `Memory.md`, `Phases.md`, and `Rules.md` for the project rules and current status.

## Repository structure

- `backend/app/` — FastAPI application, core modules, schemas, services, and persistence
- `backend/config/` — YAML configuration files for risk weights, thresholds, and patterns
- `backend/tests/` — unit, API, and scenario tests
- `frontend/` — React + Vite + TypeScript + Tailwind CSS frontend
- `docs/` — operational documentation and generated reports

## Prerequisites

- **Python 3.11+** (tested with 3.13)
- **Node.js 18+** and npm
- **MongoDB 7** — via Docker (`docker-compose up mongodb`) or a local/cloud installation
- **Docker & docker-compose** (optional, for containerized setup)

## Getting Started

### 1. Clone the repo

```bash
git clone <repo-url>
cd TrustLine
```

### 2. Backend setup

```bash
cd backend

# Create and activate a virtual environment
python -m venv .venv
# Windows
.venv\Scripts\activate
# macOS / Linux
source .venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# Copy environment template and edit as needed
cp ../.env.example ../.env
```

### 3. Frontend setup

```bash
cd frontend
npm install
```

### 4. Start MongoDB

**Option A — Docker (recommended):**
```bash
docker-compose up mongodb
```

**Option B — Local MongoDB:**
Ensure MongoDB is running on `localhost:27017`. Update `MONGODB_URI` in `.env` if needed.

### 5. Run the backend

```bash
cd backend
.venv\Scripts\activate          # Windows
uvicorn app.main:create_app --factory --reload --port 8000
```

### 6. Run the frontend

```bash
cd frontend
npm run dev
```

The frontend opens at `http://localhost:5173` and proxies `/api` requests to the backend.

## Commands Reference

```text
Start backend + MongoDB:   docker-compose up
Start backend (dev):       cd backend && uvicorn app.main:create_app --factory --reload
Start frontend:            cd frontend && npm run dev
Backend tests:             cd backend && pytest
Import-lint test:          cd backend && pytest tests/unit/test_import_rules.py
Lint / format (backend):   cd backend && ruff check . && black --check .
Frontend tests:            cd frontend && npm test
Frontend type check:       cd frontend && npx tsc --noEmit
```

## Notes

- Do not add business logic before the relevant phase is started.
- See `Memory.md`, `Phases.md`, and `Rules.md` for the project rules and current status.
- Never commit secrets, real phone numbers, real audio, or real transcripts.
