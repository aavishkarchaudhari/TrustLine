# Rules.md

## AI Voice-Cloning Fraud Trust System (PS 05): Rules for the AI Assistant

| Field | Value |
|---|---|
| Document status | Draft v1.0 |
| Date | 13 October 2026 |
| Applies to | Any AI assistant or tool writing, editing, or reviewing code for this project |
| Related files | `PRD.md` (requirements), `Architecture.md` (structure), `Phases.md` (build order), `Memory.md` (current status) |

> **Read this file at the start of every session, together with `Memory.md`.**
> Where this file says MUST or MUST NOT, treat it as a hard boundary. If a request from the user conflicts with a rule, point out the conflict and ask before proceeding.

---

## 1. Priority Order When Instructions Conflict

1. **Safety and privacy rules** (Sections 7 and 8).
2. **Product-integrity rules** (Section 3).
3. **This file's technical rules** (Sections 4, 5, 6, 9, 10).
4. **`PRD.md` and `Architecture.md`.**
5. **The user's request for the current task.**
6. **Your own preferences or "better ideas."** Suggest them; do not implement them unasked.

---

## 2. How the AI Should Work

### 2.1 Always do

- **Read `Memory.md` first**, then open only the files needed for the task. Do not re-read the whole repo.
- **Stay inside the current phase** listed in `Memory.md`. Defer anything from later phases.
- **Propose a short plan before writing code** for any task touching more than one file. Wait for approval.
- **Make small, targeted edits.** Change only what the task requires.
- **Write or update tests** for every function, rule, or endpoint you add or change.
- **Run the tests** (or state clearly that you could not) and report results honestly.
- **Say "I'm not sure"** when something is not in the docs or code. Check the file instead of guessing.
- **Show your assumptions** in one or two lines when the request is ambiguous, then proceed with the safest reading.
- **Finish by proposing exact edits to `Memory.md`** (status, decisions, file map, known issues, next steps).

### 2.2 Never do

- Never invent files, functions, endpoints, libraries, results, or test outcomes.
- Never claim code works if it has not been run or tested.
- Never rewrite a working file wholesale when a targeted edit will do.
- Never add features, screens, endpoints, or dependencies that are not part of the current phase.
- Never delete or weaken a test to make it pass. Fix the code or explain why the test is wrong.
- Never silence errors (empty `except`, ignored promise rejections) to make something "work."
- Never commit secrets, real phone numbers, real transcripts, or real audio.
- Never change files outside the task's scope without asking (including configs, CI, and docs).

### 2.3 Ask first (do not proceed without the user's approval)

- Adding any new third-party dependency (see Section 5.3).
- Changing the folder structure, API contracts, database schema, or scoring weights/thresholds.
- Deleting files, dropping collections, or running destructive commands.
- Adding network calls to external services.
- Anything that stores more user data than the privacy rules allow.
- Starting work from a later phase "because it's easy."

---

## 3. Product-Integrity Rules (what the product may and may not claim)

These protect the project's honesty and are checked in code review.

| # | Rule |
|---|---|
| P1 | The score is a **risk score from 0 to 100**. Never name a field, variable, or UI label "fraud probability," "chance of fraud," or similar. |
| P2 | The system **never proves identity**. A phone-number match is a *consistency signal*, never "verified." |
| P3 | Voice-spoof output is **evidence, not a verdict**. UI and code never state that a voice "is fake" or "is real." |
| P4 | Wording never **accuses a caller of being a criminal**. Use phrases like "this interaction shows risk indicators." |
| P5 | **Missing data adds 0 points** and is listed in `missing_data`. Unknown is never treated as worst case. |
| P6 | **No double counting:** one underlying fact is owned by exactly one rule and one group. |
| P7 | An **OTP, password, or PIN request** forces Critical plus `mandatory_warning`, regardless of the numeric score, and persists through reassessment. |
| P8 | Extraction **never invents** an amount, destination, or intent. Low-confidence results are marked `uncertain`. |
| P9 | The system never claims to have **learned a user's normal behavior** unless consented baseline data exists. Default rules are labeled `default_rule`. |
| P10 | Every result shows **reasons, missing/uncertain data, recommended action, and the limitation notice**. |
| P11 | The system **never takes consequential action** (move money, block calls, contact third parties) on the user's behalf. |
| P12 | **Never present made-up metrics.** Example scores in docs and UI mocks must be labeled "illustrative." Performance numbers come only from real evaluation runs with stated sample sizes. |

---

## 4. Architecture Rules

### 4.1 Layers and imports

```text
frontend  ->  HTTP  ->  backend/app/api
api       ->  schemas, services
services  ->  core, db/repositories, utils
core      ->  standard library + numpy / networkx / model libraries ONLY
```

- `backend/app/core/` **MUST NOT** import from `api/`, `services/`, `db/`, FastAPI, Starlette, or any MongoDB driver. The import-lint test enforces this; never disable it.
- **All scoring logic lives in `core/risk/`.** API, services, and frontend never compute or adjust risk.
- **Only `services/` wires modules together.** Core modules do not call each other's internals across packages beyond their public functions.
- **Routers stay thin:** validate, authorize, call a service, return a schema. No business logic.
- **Repositories** are the only code that talks to MongoDB, and every query is scoped by `user_id`.

### 4.2 Configuration over code

- Weights, caps, thresholds, and keyword/regex patterns live in `backend/config/*.yaml`.
- Environment-specific values live in environment variables, documented in `.env.example`.
- No magic numbers in rule code; reference named config values.

### 4.3 Interfaces for heavy or optional parts

- ASR and spoof detection MUST sit behind interfaces (`ASRProvider`, `SpoofDetector`) with test-friendly implementations (`FakeASR`, `NullDetector`).
- Provider choice is controlled by config (`ASR_PROVIDER`, `SPOOF_PROVIDER`).
- Heavy models load **once at startup or lazily once**, never per request.

---

## 5. Libraries and Dependencies

### 5.1 Approved stack (use these)

| Area | Use |
|---|---|
| Backend language and framework | Python 3.11+, FastAPI, Pydantic v2, Uvicorn |
| Database driver | Motor (async) or PyMongo, consistently one of them |
| Graph | NetworkX |
| ASR | Whisper (OpenAI Whisper or faster-whisper) behind `ASRProvider` |
| Spoof detection (optional) | Pretrained AASIST-class model behind `SpoofDetector` |
| Config files | PyYAML |
| Phone parsing | `phonenumbers` |
| Auth | PyJWT (or python-jose) and `passlib[bcrypt]` or `argon2-cffi` |
| Rate limiting | `slowapi` or a small in-house limiter |
| Backend testing | pytest, pytest-asyncio, httpx / FastAPI TestClient, coverage |
| Lint and format | ruff, black |
| Frontend | React, Vite, TypeScript (strict), Tailwind CSS, React Router, TanStack React Query |
| Charts | Recharts (or Chart.js; pick one and stay consistent) |
| Frontend testing | Vitest, React Testing Library |
| Containers | Docker, docker-compose |

### 5.2 Avoid (do not introduce)

| Avoid | Why | Use instead |
|---|---|---|
| Any LLM API call inside the risk engine or analyzers (MVP) | Non-deterministic, costly, hard to test, can invent values | Rules + YAML patterns |
| Any external or paid API (SMS, telephony, cloud ASR) without approval | Cost, privacy, and the MVP is uploaded-audio only | Local Whisper |
| ORMs or ODMs that hide queries (for example Beanie, Djongo) | Keep data access explicit and scoped by `user_id` | Plain repository functions |
| A graph database (Neo4j and similar) | Unnecessary for MVP scale | NetworkX in memory |
| Global state management libraries (Redux and similar) | Overkill for this UI | React Query + component state |
| CSS-in-JS and extra UI kits | Inconsistent styling | Tailwind |
| `eval`, `exec`, `pickle` on untrusted data, `shell=True` | Security | Safe parsing and explicit argument lists |
| Deprecated or unmaintained packages | Security and breakage risk | Maintained alternatives |
| Analytics, tracking, or telemetry SDKs | Privacy | None |
| Machine-learning training code for the risk score | Not enough data; weights are transparent rules in the MVP | Rule engine with documented weights |
| Copying code from unknown sources or unlicensed repos | Licensing | Write it, or use approved libraries |

### 5.3 Adding a dependency

Before adding any package outside Section 5.1:

1. State what problem it solves and why the standard library or approved stack cannot.
2. Check it is actively maintained and has a compatible license.
3. Note its size and resource impact (important for free-tier hosting and Whisper memory).
4. Wait for the user's approval, then record it in `Memory.md` (Decisions Log).

Pin versions in `requirements.txt` / `pyproject.toml` and `package.json` lockfiles.

---

## 6. Coding Standards

### 6.1 Python

- Type hints on all function signatures; Pydantic models at API boundaries; dataclasses (or Pydantic) for core models.
- Small, single-purpose functions. Docstrings on public functions stating inputs, outputs, and edge cases.
- Pure functions in `core/` wherever possible (same input, same output; no hidden I/O).
- No wildcard imports. No mutable default arguments. No bare `except`.
- Use `logging`, never `print`, in application code.
- Format with black, lint with ruff. Code must pass both before a phase is marked done.

### 6.2 TypeScript and React

- `strict` mode on; no `any` unless justified in a comment.
- Types in `src/types/` mirror backend schemas; update both together.
- Function components with hooks; keep components small and presentational where possible.
- All server calls go through `src/api/` (typed client + React Query hooks). No `fetch` scattered in components.
- Handle loading, empty, and error states on every data-driven screen.

### 6.3 Naming

| Item | Convention |
|---|---|
| Python variables/functions | `snake_case` |
| Python classes | `PascalCase` |
| TS variables/functions | `camelCase` |
| React components/types | `PascalCase` |
| Reason codes | `GROUP_THING`, upper snake case (e.g., `REQ_NEW_DESTINATION`) |
| Config keys | `snake_case` |
| API paths | lowercase, plural nouns under `/api` |

### 6.4 Comments and docs

- Comment *why*, not *what*.
- Every risk rule has a `rationale` string explaining why it exists.
- Update `docs/scoring-rules.md` whenever a rule or weight changes.

---

## 7. Error Handling Rules

### 7.1 General principles

- **Fail loudly in development, safely in production.** Never swallow exceptions silently.
- **Validate at the boundary** (Pydantic schemas, upload checks), then trust typed data inside.
- **Use specific exceptions** (for example `InvalidUploadError`, `TranscriptionError`) rather than generic `Exception`.
- **Map errors to clean HTTP responses** in one place (exception handlers). Routers do not build ad hoc error bodies.
- **Never expose internals** to the client: no stack traces, file paths, database errors, or secrets in responses.
- **Log with context but without sensitive data** (see Section 8.4).

### 7.2 Standard response shape

```json
{ "detail": "Human-readable message", "code": "MACHINE_READABLE_CODE" }
```

| Situation | Status | Code example |
|---|---|---|
| Validation failure | 422 | `VALIDATION_ERROR` |
| Not authenticated | 401 | `AUTH_REQUIRED` |
| Accessing another user's data | 404 (do not reveal existence) | `NOT_FOUND` |
| Unsupported or oversized file | 400 / 413 | `INVALID_UPLOAD` |
| Rate limit hit | 429 | `RATE_LIMITED` |
| Dependency down (DB) | 503 | `SERVICE_UNAVAILABLE` |
| Unexpected error | 500 | `INTERNAL_ERROR` (generic message only) |

### 7.3 Graceful degradation (required behavior)

| Failure | Required behavior |
|---|---|
| ASR fails or times out | Continue with any supplied transcript; mark `transcript_unavailable`; prompt user to paste a transcript |
| Low transcript confidence | Show confidence and a "verify the wording" notice; mark extractions `uncertain` |
| Spoof detector unavailable or errors | Record `unavailable`; 0 points; list in `missing_data`; assessment still completes |
| No trusted contacts | Flag relationship signals `insufficient_data`; 0 points; prompt user to add contacts |
| Database write fails | Return 503; do not return a half-saved assessment as success |
| Temp audio cleanup fails | Log a warning (without content) and retry cleanup; never leave the failure unreported |

### 7.4 Engine-specific rules

- The risk engine MUST NOT raise on missing or partial signals; it MUST return a result with `missing_data` populated.
- Unknown keys or invalid types in `Signals` are rejected at the model boundary, not deep inside rule logic.
- If config files (YAML) are missing or malformed, fail at startup with a clear message, not at request time.

### 7.4 Frontend errors

- Show a clear, plain-language message and a retry option; never show raw error objects.
- Never display a result as final when the backend reported missing or unavailable signals; show the uncertainty panel.

---

## 8. Security and Privacy Rules

### 8.1 Authentication and authorization

- Every route except `/api/health`, register, and login requires authentication.
- Every repository query includes `user_id`. A user MUST NOT be able to read, modify, or infer another user's contacts or assessments. `test_authorization.py` must keep passing.
- Passwords hashed with bcrypt or argon2; never stored, logged, or returned.
- JWT secrets come from environment variables; tokens expire.

### 8.2 Upload safety

- Allowlist of audio MIME types and extensions; enforce a size cap; verify magic bytes.
- Save uploads only to an isolated temp directory with random filenames; never use the user's filename in a path.
- Never execute, import, or deserialize uploaded content.
- Delete temp audio immediately after processing unless the user opted in to retention.

### 8.3 Data minimization and consent

- Raw audio is deleted after processing by default.
- Transcripts are stored only if the user's consent flag allows it.
- No behavior baselines are built or used without consent.
- Users MUST be able to delete a record, delete all their data, and export their data.
- Do not collect data the current phase does not need.

### 8.4 Logging

- Never log: phone numbers, transcripts, audio content, passwords, tokens, or JWT secrets.
- Use redaction helpers (`utils/logging.py`); mask numbers (for example `+91******1234`) when a reference is unavoidable.
- Log event types, IDs, timings, and error codes instead.

### 8.5 Secrets and configuration

- Secrets only in environment variables or a secrets manager. `.env` is git-ignored; `.env.example` contains placeholders only.
- No hard-coded keys, tokens, connection strings, or default passwords in code.

### 8.6 Test and demo data

- Use **synthetic or explicitly consented** data only.
- Never put real people's phone numbers, voices, or messages in fixtures, screenshots, or docs.
- Use clearly fake numbers in examples (for example `+91XXXXXXXXXX` or reserved test ranges).

### 8.7 Web security basics

- CORS restricted to the configured frontend origin.
- Rate limit login and assessment creation.
- No string-built database queries; use structured queries and validated inputs.
- Escape or safely render any user-provided text in the UI (transcripts, contact names).

---

## 9. Testing Rules

- **Every new function gets a test.** Every risk rule gets at least one test.
- **Required engine tests:** caps enforced; score never exceeds 100; no double counting; missing data adds 0 points; OTP/PIN override fires even when other signals are clean; override persists after reassessment; changing a YAML weight changes the score without code edits.
- **Required identity tests:** exact match, no match, number matching a *different* contact, no contacts, number format variants, and "match is not verification."
- **Required analyzer tests:** benign phrases, negations ("I am not asking for your OTP"), ambiguous amounts, Hinglish variants.
- **Authorization tests** for every user-scoped endpoint.
- **Scenario tests** cover the 10 PRD scenarios using `FakeASR` and fixtures (no model needed).
- Tests MUST be deterministic: no network calls, no dependence on the current time unless injected, no random values without a fixed seed.
- Keep **tuning data separate from reporting data** in evaluation. Never tune weights on the data you report.
- A phase is not done until its tests pass and the import-lint test passes.

---

## 10. Git and Workflow Rules

- One branch per phase (`phase-3-risk-engine`); tag `phase-N-complete` when done.
- Commit messages: `phase N: short description`.
- Commit small, working increments; do not commit broken builds.
- Never commit: `.env`, model weights, real audio, node_modules, build artifacts.
- Update `Memory.md` in the same commit as the code it describes.
- Do not force-push, rewrite shared history, or delete branches without the user's approval.

---

## 11. Output and Communication Rules for the AI

- **Be concise.** Lead with what changed and what the user should do next.
- **List files changed** at the end of each task, with a one-line reason for each.
- **Report test results truthfully**, including failures and anything not run.
- **Flag risks and trade-offs** (for example "this adds ~1 GB of memory on the free tier").
- **Do not pad** answers with restated requirements or generic advice.
- **Use the project's terminology:** "risk score," "reasons," "missing data," "independent verification," "mandatory warning."
- **When blocked or unsure, ask one specific question** rather than guessing or producing speculative code.

---

## 12. Pre-Submission Checklist (run before saying a task is done)

- [ ] Stayed within the current phase and the task's scope.
- [ ] No new dependency added without approval.
- [ ] `core/` imports nothing from `api/`, `services/`, or `db/` (import-lint passes).
- [ ] No scoring logic outside `core/risk/`.
- [ ] No hard-coded weights, thresholds, or patterns that belong in YAML.
- [ ] No "probability," "verified identity," "fake voice," or accusatory wording anywhere.
- [ ] Missing data handled (0 points, listed in `missing_data`); nothing invented.
- [ ] Errors handled with specific exceptions and clean responses; no secrets or internals leaked.
- [ ] No sensitive data in logs, fixtures, or commits.
- [ ] Tests added or updated, run, and results reported honestly.
- [ ] Linters and formatters pass.
- [ ] Exact `Memory.md` edits proposed.
