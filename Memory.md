# Memory.md

> **Living project memory for AI assistants.** Read this file FIRST in every new chat or tool.
> Keep it short (target: under 200 lines). Update it at the end of every work session.
> If this file and the code disagree, trust the code, then fix this file.

**Last updated:** 2026-10-13 (Phase 10 complete: Colab voice-analysis API integration with Dhwani & AASIST evidence ingestion, health check, graceful degradation, 119 backend tests passing)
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

- **Current phase:** Phase 7: Verification and Reassessment / Enterprise UI
- **Phase state:** Ready to start (Phases 0, 1, 2, 3, 4, 5, 6, 9, 10 completed)
- **Last completed task:** Converted entire UI into a crisp, high-contrast Light Mode enterprise design inspired by Pindrop: refined light page canvas (#F8FAFC), crisp white cards with subtle slate borders, high-contrast typography, warm amber/orange accents (#F97316), embedded dark telemetry oscilloscope for the live spectral waveform monitor, light proof ribbon, clean light simulator, and light dashboard banner. All 123 backend pytest tests and 8 frontend vitest tests passing.
- **In progress:** Phase 7 (Verification + Reassessment)
- **Blocked on:** nothing
- **Working state:** Full stack functional and live on port 5173 in crisp Light Mode; Landing page with live acoustic visualizer, Auth, Contacts registry, Assessment input (transcript + audio upload), Dhwani Acoustic Model card, Laya NLP Model card, Emergency Cyber Police Transfer & SOS Bridge (1930/112), and Result report screens operational; 123 backend tests pass, frontend tests pass.

### Phase tracker

| Phase | Name | Status | Notes |
|---|---|---|---|
| 0 | Setup | Done (tests pass) | Full stack running, import-lint & health tests pass, Vite proxy works |
| 1 | Auth | Done (tests pass) | Auth routes mounted, JWT, repo, rate limit, React router, tests pass |
| 2 | Contacts + Trust Graph | Done (tests pass) | Contacts schema, CRUD, E.164 normalization, NetworkX graph, ContactsPage UI |
| 3 | Risk engine core | Done (tests pass) | Scoring rules, caps, clamping, overrides, YAML weights, recommendations, docs |
| 4 | Request + Behavior analyzers | Done (tests pass) | Amount parsing (INR/Hinglish), regex patterns, negations, baseline provenance |
| 5 | Assessment pipeline (transcript) | Done (tests pass) | End-to-end API: input in, scored result out, consent & authorization enforced |
| 6 | Assessment UI | Done (tests pass) | Landing, NewAssessment form, Result report, Gauge, Overrides, live on :5173 |
| 7 | Verification + Reassessment | Not started | |
| 8 | Dashboard, History, Privacy | Not started | |
| 9 | Audio + ASR | Done (tests pass) | Audio upload endpoint POST /api/assessments/audio with Whisper integration |
| 10 | Spoof detection (optional) | Done (tests pass) | Colab-hosted TrustLine voice API integration with Dhwani & AASIST evidence ingestion |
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
| 2026-10-13 | Use `bcrypt` directly for password hashing | Avoids passlib 1.7.4 wrap-bug check crash with bcrypt >= 4.0 |
| 2026-10-13 | Set `HTTPBearer(auto_error=False)` in `dependencies.py` | Returns 401 Unauthorized instead of default 403 on missing credentials per Rules.md |
| 2026-10-13 | AssessmentService purely orchestrates; all scoring remains strictly inside core/risk/ | Enforces Rule P10 & FR-RE-5 |
| 2026-10-13 | Transcripts persisted and exposed only when consent_to_store_transcript is True | Enforces Privacy by Default (Rule 10 & FR-PV-3) |
| 2026-10-13 | Assessment endpoints scoped strictly by user_id returning 404 for non-owned items | Enforces Object-Level Authorization (FR-AC-2) |
| 2026-10-13 | ASRProvider and FakeASR decoupled in core/audio/asr.py without heavy dependencies | Prepares Phase 9 audio pipeline without blocking test suites |
| 2026-10-13 | POST /api/assessments/audio implemented with OpenAI Whisper-1 integration and raw audio discarding | Enforces privacy by default (FR-PV-2); raw audio discarded immediately after transcription |
| 2026-10-13 | Integrate Colab-hosted voice API via VoiceAnalysisService without hardcoded secrets | Feeds Dhwani & AASIST evidence into RiskEngine (cap 10); strips Colab CSV paths; handles timeouts/outages gracefully (0 pts penalty) |
| 2026-10-13 | Ingest Colab Call Safety Report structure & respect Output 0 calibration constraint | Displays Dhwani/AASIST percentages & call duration in UI; avoids fabricating deepfake verdict when output classes are uncalibrated (Requirement 6, Rule P5) |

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

```text
backend/app/
  main.py                  FastAPI app factory mounting health, auth, contacts, assessments routers
  config.py                Pydantic Settings loaded from env (.env)
  dependencies.py          Shared auth dependency get_current_user (JWT decode & validation)
  api/
    routes_health.py       GET /api/health and /api/health/voice endpoints
    routes_auth.py         POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
    routes_contacts.py     POST/GET/PATCH/DELETE /api/contacts, POST /api/contacts/check-identity
    routes_assessments.py  POST/GET/DELETE /api/assessments and /api/assessments/audio
  schemas/
    user.py                UserRegister, UserLogin, TokenResponse, UserResponse
    contact.py             ContactCreate, ContactUpdate, ContactResponse, IdentityCheckRequest
    assessment.py          AssessmentCreateRequest, AssessmentResponse, AssessmentListItemResponse
  services/
    auth_service.py        register_user, authenticate_user orchestration
    contact_service.py     Contacts management and identity evaluation
    assessment_service.py  create_assessment orchestration connecting graph, analyzers, and engine
    voice_analysis_service.py Client communicating with Colab-hosted Dhwani/AASIST API
  core/
    trust_graph/           NetworkX graph, phone normalization, identity check
    risk/                  RiskEngine, rules, models, recommendations
    analysis/              amount_parser, request_analyzer, behavior_analyzer
    audio/                 ASRProvider protocol, FakeASR adapter, TranscriptResult
  config/
    risk_weights.yaml      Weights, caps, thresholds, rules, and safety overrides
    patterns.yaml          Regexes, keywords, negation words, and default behavior rules
  db/
    mongo.py               Async Motor connection lifecycle and get_database helper
    repositories/
      users.py             User persistence, queries, and index creation (user_id, email)
      contacts.py          Contacts CRUD repository scoped by user_id
      assessments.py       Assessments CRUD repository scoped by user_id with consent enforcement
  utils/
    security.py            Direct bcrypt password hashing/verification and PyJWT helpers
    rate_limit.py          InMemoryRateLimiter for login and registration
docs/
  scoring-rules.md         Complete catalog of scoring rules, caps, and overrides
  analysis-patterns.md     Patterns, negation handling, amounts, and limitations
backend/tests/
  conftest.py              TestClient fixture with mock_db (users, contacts, assessments)
  unit/
    test_health.py         Health route test cases
    test_import_rules.py   Import-lint test verifying core/ remains framework-free
    test_identity_check.py Identity check unit tests
    test_phone.py          Phone normalization tests
    test_trust_graph.py    NetworkX graph tests
    test_risk_rules.py     Unit tests for individual scoring rules
    test_risk_engine.py    Unit tests for caps, clamping, overrides, and honest scores
    test_risk_yaml.py      Tests verifying YAML configuration modifications alter scores
    test_recommendations.py Verification guidance tests
    test_amount_parser.py  Amount parsing tests (symbols, shorthand, words, Hinglish, uncertain)
    test_request_analyzer.py Request signals, negations, and benign conversations
    test_behavior_analyzer.py Unusual time/amount, baseline provenance, anomalies
  api/
    test_auth.py           API tests for register, login, auth protection, rate limiting
    test_authorization.py  Object-level isolation tests for contacts and assessments
    test_contacts.py       API tests for contact CRUD scoped by user_id
    test_assessments.py    End-to-end API tests for assessments, Scenarios 1-5, privacy consent
frontend/src/
  main.tsx                 Mounts RouterProvider with router from routes.tsx
  routes.tsx               Browser router configuring /login and protected / (DashboardPage)
  api/
    client.ts              Typed ApiClient with JWT management and fetch wrapper
  components/
    ProtectedRoute.tsx     Route guard checking apiClient.isAuthenticated()
  pages/
    LoginPage.tsx          Sign In and Create Account form with mode toggle
    LoginPage.test.tsx     Unit & integration tests for LoginPage and ProtectedRoute
    DashboardPage.tsx      Protected dashboard showing user profile, health, and actions
    ContactsPage.tsx       Contacts management page with inline add/edit/delete
  types/
    index.ts               TypeScript models matching backend schemas
```

---

## 7. How to Run

```text
Start backend + MongoDB:   uvicorn app.main:create_app --factory --reload --port 8000
Start frontend:            npm run dev (in frontend/, serves on port 5173)
Run backend tests:         pytest (in backend/)
Run frontend tests:        npm test (in frontend/)
Run typecheck & build:     npm run typecheck && npm run build (in frontend/)
Run import-lint test:      pytest tests/unit/test_import_rules.py (in backend/)
```

**Environment variables:** see `.env.example`. Never commit real secrets.

---

## 8. Known Issues, Stubs, and Technical Debt

| ID | Description | Where | Phase to fix |
|---|---|---|---|
| TD-1 | In-memory rate limiter is per-process only | `backend/app/utils/rate_limit.py` | Phase 12 (Redis if multi-worker) |

---

## 9. Next Steps (the AI should start here)

1. **Phase 7: Verification and Reassessment**
   - Backend endpoint `POST /api/assessments/{id}/verification` to record verification outcomes (`succeeded`, `failed`, `inconclusive`) with method (`callback_saved_number`, `second_contact`, `official_bank_channel`).
   - Reassessment scoring engine in `core/risk/` that recalculates risk score upon verification.
   - Verification event persistence and history tracking in MongoDB repository.
   - Enforcement of persistence rule: OTP / PIN mandatory warning banner persists unconditionally even if verification succeeded.
   - Connect frontend `AssessmentResultPage.tsx` verification flow to the real backend verification endpoint.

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
