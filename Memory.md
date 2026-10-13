# Memory.md

> **Living project memory for AI assistants.** Read this file FIRST in every new chat or tool.
> Keep it short (target: under 200 lines). Update it at the end of every work session.
> If this file and the code disagree, trust the code, then fix this file.

**Last updated:** 2026-10-13 (project structure scaffolded; no implementation code yet)
**Updated by:** Copilot SDK / VS Code

---

## 0. How to Use This File

**For the human**
1. Start every new AI chat with: *"Read Memory.md first. Then read only the files it points to for the task below."*
2. Before ending a session, ask the AI: *"Update Memory.md: status, decisions, known issues, next steps."* Review the diff and commit it.
3. Never paste the whole codebase. Use Section 6 (File Map) to attach only what the task needs.

**For the AI**
- Do not re-read the whole repo. Use the File Map, then open only the files needed.
- Do not invent files, functions, endpoints, or results. If it is not listed here or in the code, say you are unsure and check.
- Stay inside the current phase (Section 2). Do not add features from later phases.
- At the end of your work, propose exact edits to Sections 1, 2, 4, 7, 8, and 9.

---

## 1. Project Snapshot (stable; edit rarely)

- **Project:** AI Voice-Cloning Fraud Trust System (PS 05).
- **One line:** Assesses a suspicious voice interaction as a whole (contact consistency, request content, behavior, channel, optional voice-authenticity) and returns an explainable 0-100 risk score, category, reasons, and a recommended verification action.
- **It is NOT:** an identity-proof tool, a guaranteed deepfake detector, a call blocker, or a fraud-probability estimator.
- **Stage:** Uploaded-audio / transcript MVP. Live cellular-call interception is out of scope.
- **Source docs:** `PRD.md` (requirements, IDs like FR-RE-3), `Architecture.md` (structure and flow), `Phases.md` (build order).
- **Stack:** React + Vite + TypeScript + Tailwind | FastAPI (Python 3.11+) | MongoDB | NetworkX | Whisper (ASR) | optional AASIST-class spoof model | pytest | Docker | Render.

---

## 2. Current Status (update every session)

- **Current phase:** Phase 0: Project setup
- **Phase state:** In progress
- **Last completed task:** Repo skeleton created to match the architecture plan
- **In progress:** Directory scaffolding for backend, frontend, config, docs, and tests
- **Blocked on:** nothing
- **Working state:** Project structure matches the architecture plan; no app logic or business code has been added yet.

### Phase tracker

| Phase | Name | Status | Notes |
|---|---|---|---|
| 0 | Setup | In progress | Directory scaffold created; no implementation code yet |
| 1 | Auth | Not started | |
| 2 | Contacts + Trust Graph | Not started | |
| 3 | Risk engine core | Not started | |
| 4 | Request + Behavior analyzers | Not started | |
| 5 | Assessment pipeline (transcript) | Not started | |
| 6 | Assessment UI | Not started | |
| 7 | Verification + Reassessment | Not started | |
| 8 | Dashboard, History, Privacy | Not started | |
| 9 | Audio + ASR | Not started | |
| 10 | Spoof detection (optional) | Not started | |
| 11 | Evaluation | Not started | |
| 12 | Deployment + Demo | Not started | |

Status values: `Not started` | `In progress` | `Done (tests pass)` | `Skipped`.

---

## 3. Non-Negotiable Rules (do not break these)

1. **`core/` is framework-free.** Nothing under `backend/app/core/` may import from `api/`, `services/`, or `db/`. An import-lint test enforces this.
2. **All scoring lives in `core/risk/`.** UI, API, and services never compute risk.
3. **Weights, caps, thresholds, and patterns live in YAML** (`backend/config/`), not hard-coded.
4. **Score = risk (0-100), never "probability of fraud."** No field or UI text implies calibrated probability.
5. **A number match is not verification.** Identity checks return separate signals, never one "verified" flag.
6. **Missing data adds 0 points** and appears in `missing_data`. Never treat unknown as worst case.
7. **No double counting** of the same underlying fact across rule groups.
8. **OTP / password / PIN request** forces Critical + `mandatory_warning`, and persists through reassessment.
9. **Never invent extracted values** (amount, destination, intent). Mark uncertain.
10. **Privacy defaults:** raw audio deleted after processing; transcripts stored only with consent; no phone numbers or transcripts in logs.
11. **Every data query is scoped by `user_id`.**
12. **Wording never accuses a caller of being a criminal** and never states a voice "is fake" or "is real."

---

## 4. Decisions Log (append only; newest last)

Record decisions that would be costly to rediscover. Format: `date | decision | reason`.

| Date | Decision | Reason |
|---|---|---|
| 2026-10-13 | Score is a 0-100 **risk** score with categories Low 0-24, Medium 25-49, High 50-74, Critical 75-100 | Avoids confusing trust with risk; thresholds are product choices, not validated probabilities |
| 2026-10-13 | Group caps: Relationship 25, Request 30, Behavior 25, Channel 10, Voice 10 | Starting allocation from the spec; uncalibrated |
| 2026-10-13 | Risk engine isolated from web, DB, and models | Testable alone; supports ablation and baseline comparison |
| 2026-10-13 | ASR and spoof detector sit behind interfaces with `FakeASR` / `NullDetector` | Tests and low-resource deploys run without heavy models |
| 2026-10-13 | Build order: transcript pipeline first, audio at Phase 9 | Core works without models; audio added on solid base |
| | | |

---

## 5. Conventions

- **Python:** 3.11+, type hints, Pydantic v2 schemas, `ruff` + `black`, docstrings on public functions.
- **Naming:** snake_case (Python), camelCase (TS variables), PascalCase (React components and types). Reason codes are `GROUP_THING` in upper snake case, e.g. `REQ_NEW_DESTINATION`.
- **Phone numbers:** normalize to E.164 before any comparison (`core/trust_graph/phone.py`).
- **Provenance labels:** `user_entered`, `device_api`, `provider`, `system_generated` on input fields.
- **API:** JSON, prefix `/api`, JWT auth, consistent error shape `{ "detail": "..." }`.
- **Tests:** `backend/tests/{unit,api,scenarios}`; every new function gets a test; every risk rule gets at least one test.
- **Git:** one branch per phase, tag `phase-N-complete` when the Definition of Done in `Phases.md` is met.
- **Commit messages:** `phase N: short description`.

---

## 6. File Map (what exists and what it does)

> Update as files are created. List only real files. Mark stubs with `(stub)`.

```text
backend/app/
  main.py                  (placeholder file created)  FastAPI app factory stub
  config.py                (placeholder file created)  env settings stub
  api/                     (created)  HTTP routes package
  schemas/                 (created)  Pydantic model package
  services/                (created)  orchestration + persistence package
  core/
    audio/                 (created)  ASR and spoof adapters
    trust_graph/           (created)  graph and identity logic
    analysis/              (created)  request and behavior analyzers
    risk/                  (created)  scoring package
    verification/          (created)  reassessment package
  db/                      (created)  Mongo and repository package
backend/config/            (created)  YAML config directory
backend/tests/             (created)  test suite placeholder
backend/evaluation/        (created)  evaluation placeholder
frontend/src/              (created)  pages/, components/, api/, types/
docs/                      (created)  project documentation folder
```

**Which files to attach for common tasks**

| Task | Attach |
|---|---|
| Change a scoring rule | `core/risk/rules.py`, `engine.py`, `config/risk_weights.yaml`, matching test |
| Add a phrase pattern | `config/patterns.yaml`, `core/analysis/request_analyzer.py`, its test |
| Change contact matching | `core/trust_graph/identity_check.py`, `phone.py`, its test |
| Add an endpoint | the route file, matching schema, service, and `Architecture.md` section 7 |
| Change a result screen | the page, relevant components, `types/`, `api/assessments.ts` |

---

## 7. How to Run (fill in once it works)

```text
Start backend + MongoDB:   (not set up yet)
Start frontend:            (not set up yet)
Run all tests:             (not set up yet)
Run import-lint test:      (not set up yet)
Run evaluation:            (not set up yet)
```

**Environment variables:** see `.env.example` (once created). Never commit real secrets.

---

## 8. Known Issues, Stubs, and Technical Debt

| ID | Description | Where | Phase to fix |
|---|---|---|---|
| | (none yet) | | |

Examples of what to record: functions returning placeholder values, rules without tests, patterns that miss Hinglish phrasing, Whisper model too heavy for the free tier.

---

## 9. Next Steps (the AI should start here)

1. Phase 0: create the repo structure from `Architecture.md`, FastAPI health endpoint, Vite frontend that calls it, docker-compose with MongoDB, pytest, and the import-lint test.
2. Then follow `Phases.md` in order. Do not skip ahead.

**Open questions for the team**

- Languages beyond English (Hindi, Marathi, Hinglish) for the MVP?
- Real ASR in the demo, or transcript fallback?
- Include the spoof detector, and do we have data to evaluate it honestly?
- How will consented or synthetic test audio be produced?

---

## 10. Handoff Prompt (copy into a new chat or tool)

```text
You are helping build the AI Voice-Cloning Fraud Trust System (PS 05).

1. Read Memory.md first. It is the source of truth for status, rules, and file locations.
2. Do not re-read the whole codebase. Open only the files needed for this task,
   using the File Map in Memory.md.
3. Follow the Non-Negotiable Rules in Section 3.
4. Stay inside the current phase. Do not add later-phase features.
5. If something is not documented or visible in the code, say so instead of guessing.

Task for this session: <describe one specific task>

Before writing code, give a short plan and wait for my approval.
At the end, give me the exact edits to make to Memory.md
(status, decisions, file map, known issues, next steps).
```

---

## 11. End-of-Session Checklist

- [ ] Tests pass (or failures are listed in Section 8).
- [ ] Section 2 status and phase tracker updated.
- [ ] New files added to the File Map (Section 6); stubs marked.
- [ ] New decisions appended to Section 4 with reasons.
- [ ] Run commands in Section 7 still accurate.
- [ ] Known issues updated; Next Steps (Section 9) rewritten for the next session.
- [ ] "Last updated" line at the top changed.
- [ ] Memory.md committed together with the code.

---

## 12. Size Discipline (keeps token cost low)

- Keep this file under about 200 lines. When a section grows, compress it.
- Decisions Log: merge or delete entries that no longer affect the code.
- File Map: one line per file; drop details the code already makes obvious.
- Move long explanations into `docs/` and link to them here.
- Never store secrets, real phone numbers, transcripts, or user data in this file.
