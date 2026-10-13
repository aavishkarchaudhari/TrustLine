# CLAUDE.md

Project instructions for Claude Code. This file is loaded automatically at the start of every session, so it is deliberately short. Details live in the linked files.

## Project

**AI Voice-Cloning Fraud Trust System (PS 05).** A web app that assesses a suspicious voice interaction as a whole (contact consistency, request content, behavior, channel, optional voice-authenticity evidence) and returns an explainable 0-100 **risk score**, a category (Low / Medium / High / Critical), reasons, and a recommended verification action.

It assesses risk and guides verification. It does **not** prove identity, guarantee deepfake detection, block calls, or estimate fraud probability.

**Stage:** uploaded-audio / transcript MVP. Live cellular-call interception is out of scope.

## Read These First (in order)

1. `Memory.md`: current status, current phase, file map, known issues, next steps. **Source of truth for progress.**
2. `Rules.md`: hard boundaries (libraries, error handling, security, what you may and may not do).
3. `Phases.md`: only the section for the current phase.
4. `Architecture.md` and `PRD.md`: open only the sections relevant to the task. Do not read them end to end every session.

Do not re-read the whole codebase. Use the File Map in `Memory.md`, then open only the files the task needs.

## Stack

- Backend: Python 3.11+, FastAPI, Pydantic v2, MongoDB, NetworkX, Whisper (behind an interface), pytest
- Frontend: React + Vite + TypeScript (strict) + Tailwind CSS, React Query, React Router
- Config: YAML files in `backend/config/` (risk weights, patterns)
- Containers: Docker, docker-compose

## Commands

> Fill these in during Phase 0 and keep them accurate. Mirror them in `Memory.md` Section 7.

```text
Start backend + MongoDB:   docker-compose up
Start frontend:            cd frontend && npm run dev
Backend tests:             cd backend && pytest
Import-lint test:          cd backend && pytest tests/unit/test_import_rules.py
Lint / format (backend):   cd backend && ruff check . && black --check .
Frontend tests:            cd frontend && npm test
Frontend type check:       cd frontend && npx tsc --noEmit
```

## Architecture Rules (never break)

1. `backend/app/core/` is framework-free. It must **not** import from `api/`, `services/`, or `db/`. The import-lint test enforces this; never disable it.
2. **All scoring logic lives in `core/risk/`.** API, services, and frontend never compute risk.
3. Weights, caps, thresholds, and patterns live in `backend/config/*.yaml`, not in code.
4. ASR and spoof detection sit behind interfaces (`ASRProvider`, `SpoofDetector`) with `FakeASR` / `NullDetector` for tests and low-resource deploys.
5. Routers stay thin; only `services/` wires modules together; only repositories touch MongoDB, and every query is scoped by `user_id`.

## Product-Integrity Rules (never break)

- The score is **risk**, never "probability of fraud."
- A phone-number match is a consistency signal, **never** "verified identity."
- Voice-spoof output is evidence, not a verdict. Never say a voice "is fake" or "is real."
- Never accuse a caller of being a criminal.
- **Missing data adds 0 points** and appears in `missing_data`. Never invent extracted values; mark uncertain.
- No double counting of one underlying fact across rule groups.
- OTP / password / PIN request forces Critical + `mandatory_warning`, and it persists after reassessment.
- Every result shows reasons, missing/uncertain data, a recommended action, and the limitation notice.

## Privacy and Security (never break)

- Raw audio is deleted after processing unless the user opted in. Transcripts are stored only with consent.
- Never log phone numbers, transcripts, passwords, or tokens.
- Never commit secrets, real phone numbers, real audio, or real transcripts. Use synthetic or consented data only.
- Every route except health, register, and login requires authentication.

## How to Work

- Stay inside the **current phase** (see `Memory.md`). Do not build later-phase features.
- For any task touching more than one file: **propose a short plan first and wait for approval.**
- Make small, targeted edits. Do not rewrite working files wholesale.
- Write or update tests for everything you add. Run them and report results honestly, including failures and anything not run.
- Never delete or weaken a test to make it pass.
- **Ask before:** adding a dependency, changing the folder structure, API contracts, database schema, or scoring weights, deleting files, or making external network calls.
- If something is not in the docs or code, say you are unsure and check; do not guess or invent.

## Definition of Done (for any task)

- [ ] Stayed in scope and in the current phase
- [ ] Tests added or updated, and passing (or failures reported)
- [ ] Import-lint, ruff, black, and type checks pass
- [ ] No scoring logic outside `core/risk/`; no hard-coded weights or patterns
- [ ] No forbidden wording (probability, verified identity, fake voice, accusations)
- [ ] No sensitive data in logs, fixtures, or commits
- [ ] End with: list of files changed (one line each) and the **exact edits to propose for `Memory.md`**

## Git

- One branch per phase (`phase-N-name`); tag `phase-N-complete` when the phase's Definition of Done in `Phases.md` is met.
- Commit messages: `phase N: short description`.
- Commit `Memory.md` updates together with the code they describe.
- Do not force-push or rewrite shared history.
