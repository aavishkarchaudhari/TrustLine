# Architecture

## AI Voice-Cloning Fraud Trust System (PS 05)

| Field | Value |
|---|---|
| Document status | Draft v1.0 |
| Date | 13 October 2026 |
| Companion document | `PRD.md` (requirement IDs such as FR-RE-3 are referenced below) |
| Scope | Uploaded-audio MVP, with documented extension points for live integrations |

---

## 1. Purpose

This document describes **how** the system is built: the overall architecture, the end-to-end flow of an assessment, the folder and file structure, the technical stack, and the design rules that keep the system testable and honest about uncertainty.

---

## 2. Architectural Principles

1. **Risk engine is isolated.** It is a pure Python package with no dependency on FastAPI, MongoDB, Whisper, or any spoof model. Input: a structured `Signals` object. Output: a structured `Assessment` result. This makes it unit-testable and evaluable on its own (FR-RE-5).
2. **Signals, not verdicts.** Every module emits typed evidence with provenance and confidence. Only the risk engine combines them.
3. **Graceful degradation.** If ASR, the spoof detector, or the contact graph is unavailable, the pipeline still completes and records the signal as `unavailable`. Missing data is never scored as maximum risk (FR-RE-2).
4. **Provenance everywhere.** Each input field carries a source label (`user_entered`, `device_api`, `provider`, `system_generated`).
5. **Rules and weights are data.** Scoring weights, caps, thresholds, and keyword patterns live in configuration files, not scattered through code.
6. **Privacy by default.** Raw audio is deleted after processing unless the user opts in. Transcripts are stored only with consent.
7. **Human stays in control.** The system never moves money, blocks callers, or contacts third parties.

---

## 3. High-Level System Architecture

```mermaid
flowchart LR
    subgraph Client["Frontend (React + Vite + TypeScript)"]
        UI["Pages: Dashboard, New Assessment,\nResult, Contacts, History, Settings"]
    end

    subgraph API["Backend API (FastAPI)"]
        R["Routers / Auth / Validation"]
        S["Services (orchestration)"]
    end

    subgraph Core["Core Modules (pure Python)"]
        ASR["Audio: ASR adapter"]
        SPF["Audio: Spoof adapter (optional)"]
        TG["Trust Graph (NetworkX)"]
        RQ["Request Analyzer"]
        BH["Behavior Analyzer"]
        RE["Risk Engine"]
        VR["Verification & Reassessment"]
    end

    subgraph Data["Persistence"]
        DB[("MongoDB")]
        FS[("Temp audio storage\n(deleted after processing)")]
    end

    UI -->|HTTPS / JSON + multipart| R
    R --> S
    S --> ASR
    S --> SPF
    S --> TG
    S --> RQ
    S --> BH
    S --> RE
    S --> VR
    TG <--> DB
    S <--> DB
    S <--> FS
```

### Layer responsibilities

| Layer | Responsibility | Must NOT |
|---|---|---|
| Frontend | Collect input, show results, manage contacts and settings, display uncertainty and warnings | Contain scoring logic |
| API routers | AuthN/AuthZ, request validation, rate limiting, serialization | Contain business rules |
| Services | Orchestrate the pipeline, handle persistence, enforce consent and retention | Duplicate engine logic |
| Core modules | Domain logic: transcription, graph checks, extraction, behavior rules, scoring | Import FastAPI, Mongo drivers, or HTTP concerns |
| Persistence | Store users, contacts, assessments, verification events | Store raw audio by default |

---

## 4. End-to-End Assessment Flow

### 4.1 Sequence diagram

```mermaid
sequenceDiagram
    actor U as User
    participant FE as Frontend
    participant API as FastAPI
    participant SV as AssessmentService
    participant AU as Audio (ASR / Spoof)
    participant TG as Trust Graph
    participant AN as Request + Behavior Analyzers
    participant RE as Risk Engine
    participant DB as MongoDB

    U->>FE: Upload audio or paste transcript + metadata + consent
    FE->>API: POST /api/assessments (multipart)
    API->>API: Authenticate, validate type/size, rate-limit
    API->>SV: create_assessment(input)
    SV->>DB: Load user's trusted contacts
    par Audio branch
        SV->>AU: transcribe(audio)
        AU-->>SV: transcript + confidence
        SV->>AU: spoof_score(audio) [optional]
        AU-->>SV: spoof signal or "unavailable"
    and Identity branch
        SV->>TG: check(number, claimed_identity, channel)
        TG-->>SV: identity signals (separate flags)
    end
    SV->>AN: analyze(transcript, metadata, identity signals)
    AN-->>SV: request signals + behavior signals
    SV->>RE: assess(signals)
    RE-->>SV: score, level, reasons, overrides, missing_data
    SV->>SV: Build recommended action + verification steps
    SV->>DB: Save assessment (transcript only if consented)
    SV->>SV: Delete temp audio unless retention opted in
    SV-->>API: AssessmentResult
    API-->>FE: 201 + result JSON
    FE-->>U: Score, category, reasons, uncertainty, next steps
```

### 4.2 Verification and reassessment flow

```mermaid
flowchart TD
    A["Result shown: Medium / High / Critical"] --> B["User sees verification steps"]
    B --> C["User calls previously saved number\nor asks another trusted contact"]
    C --> D["POST /api/assessments/{id}/verification\n(method, outcome)"]
    D --> E["Verification service stores event"]
    E --> F["Risk Engine reassesses with verification signal"]
    F --> G{"Mandatory safety override present?"}
    G -->|Yes| H["Keep strong warning; show updated score"]
    G -->|No| I["Show updated category and reasons"]
    H --> J["Dashboard"]
    I --> J
```

### 4.3 Pipeline stages (what happens in order)

| # | Stage | Input | Output |
|---|---|---|---|
| 1 | Intake and validation | Multipart form: audio or transcript, number, claimed identity, channel, timestamp, consent flag | Validated `AssessmentInput` with provenance labels |
| 2 | Contact load | `user_id` | The user's trusted contacts |
| 3 | Transcription | Audio file | Transcript, per-segment confidence, noise flag |
| 4 | Spoof analysis (optional) | Audio file | `spoof_score` or `unavailable` |
| 5 | Identity and contact check | Number, claimed identity, channel, contacts | Separate identity signals |
| 6 | Request analysis | Transcript | Structured request signals (amount, OTP, PIN, urgency, secrecy, ...) with confidence |
| 7 | Behavior analysis | Transcript, metadata, identity signals, optional baseline | Behavior signals |
| 8 | Risk scoring | All signals | Score, level, reason codes, overrides, missing data |
| 9 | Recommendation | Risk result | Recommended action and verification steps |
| 10 | Persist and clean up | Result, consent settings | Stored record; temp audio deleted |

---

## 5. Component Design

### 5.1 Frontend (`frontend/`)

- **React + Vite + TypeScript + Tailwind CSS.**
- **State/data:** React Query (or SWR) for server state; local component state for forms.
- **Routing:** React Router.
- **Charts:** Recharts for the risk-distribution chart.
- **Key UI rules:**
  - Critical and mandatory-override results use unmistakable styling and are not conveyed by color alone (NFR-8).
  - The result page always shows: score, category, ordered reasons, missing/uncertain data, recommended action, limitation notice.
  - Wording never accuses the caller of being a criminal (FR-EX-4).

### 5.2 Backend API (`backend/app/api/`)

- **FastAPI** with Pydantic models for request/response validation.
- **Auth:** token-based (JWT) for the MVP; every route depends on `get_current_user`.
- **Authorization:** every contact and assessment lookup is scoped by `user_id` (FR-AC-2).
- **Upload safety:** content-type and extension allowlist, size cap, safe temp filenames, no execution of uploaded content.
- **Rate limiting:** per-user and per-IP limits on assessment creation.

### 5.3 Services (`backend/app/services/`)

| Service | Role |
|---|---|
| `AssessmentService` | Orchestrates the 10-stage pipeline; the only place that wires modules together |
| `ContactService` | CRUD for trusted contacts; keeps the Trust Graph in sync |
| `VerificationService` | Records verification events, triggers reassessment |
| `PrivacyService` | Retention settings, deletion, data export |
| `AuthService` | Registration, login, token issue/verify |

### 5.4 Core modules (`backend/app/core/`)

All framework-free and independently testable.

**Audio adapters (`core/audio/`)**
- `asr.py` defines an `ASRProvider` interface and a `WhisperASR` implementation plus a `FakeASR` for tests. Returns `Transcript(text, segments, avg_confidence, noisy)`.
- `spoof.py` defines a `SpoofDetector` interface with `AasistDetector` (optional) and a `NullDetector` returning `unavailable`. Output is a signal with a score and caveat text, never a verdict.

**Trust Graph (`core/trust_graph/`)**
- Builds a NetworkX graph: `User -> trusts -> Contact -> has_saved_number -> Number`, `Contact -> preferred_channel -> Channel`, `Contact -> verified_by -> VerificationEvent`.
- `check_identity()` returns the separate signals from FR-TG-3: `number_matches_saved_contact`, `claimed_identity_matches_contact`, `channel_is_known`, `identity_independently_verified`, `metadata_source`, `verification_age`, plus `number_matches_other_contact` (FR-TG-6).
- Number normalization (E.164) is applied before comparison.

**Request Analyzer (`core/analysis/request_analyzer.py`)**
- Loads patterns from `config/patterns.yaml`.
- Extracts: money transfer, amount in INR, new destination, OTP request, password/PIN request, confidential info request, urgency, secrecy, threatening language.
- Supports numeric variants (`₹25,000`, `25k`, `twenty five thousand`) and common Hinglish phrasings.
- Each field returns `{value, confidence, evidence_span}`; low-confidence values are labeled `uncertain` and never silently invented (FR-RQ-2).

**Behavior Analyzer (`core/analysis/behavior_analyzer.py`)**
- Produces: unrecognized number, relationship inconsistency, unusual time, unusual amount, channel change.
- Uses a personal baseline only if consented and sufficient data exists; otherwise uses documented default rules labeled `default_rule` (FR-BH-2, FR-BH-3).

**Risk Engine (`core/risk/`)**
- `models.py`: `Signals`, `Contribution`, `AssessmentResult` dataclasses.
- `rules.py`: rule objects, each with `id`, `group`, `points`, `condition`, `reason_code`, `reason_text`, `rationale`.
- `engine.py`: applies rules, enforces per-group caps and the final 0-100 clamp, applies safety overrides, lists `missing_data`.
- `config/risk_weights.yaml` supplies weights, caps, and thresholds.

Group caps (illustrative starting values, uncalibrated):

| Group | Cap |
|---|---|
| Relationship / contact consistency | 25 |
| Request sensitivity | 30 |
| Behavioral anomalies | 25 |
| Communication-channel consistency | 10 |
| Optional voice-authenticity | 10 |

Thresholds: Low 0-24, Medium 25-49, High 50-74, Critical 75-100.

Engine guarantees:
- **No double counting:** each underlying fact is owned by exactly one rule/group (for example, "new payment destination" is scored under Request only) (FR-RE-3).
- **Overrides:** OTP, password, or PIN request forces `level = Critical` and `mandatory_warning = true`, displayed as an override alongside the honest numeric score (FR-SO-1, FR-SO-3).
- **Override persistence:** reassessment after verification never clears a mandatory warning (FR-SO-2).
- **Missing data:** reported in `missing_data`; contributes 0 points.
- **No probability claims:** the result type has `risk_score`, never `fraud_probability`.

**Recommendation builder (`core/risk/recommendations.py`)**
- Maps level + reason codes to specific actions and verification steps (callback on previously saved number, ask another trusted contact via an independent channel, official bank number/app). Never suggests using details supplied by the caller (FR-XV-3).

**Verification and reassessment (`core/verification/`)**
- Adds a `verification` signal (`succeeded | failed | not_attempted`) and re-runs the engine.

---

## 6. Data Architecture

### 6.1 MongoDB collections

| Collection | Key fields | Indexes |
|---|---|---|
| `users` | `user_id`, `display_name`, `email_hash`, `password_hash`, `settings` (retention, consent flags), `created_at` | unique `user_id`, unique `email_hash` |
| `contacts` | `contact_id`, `user_id`, `display_name`, `relationship`, `verified_numbers[]`, `preferred_channels[]`, `last_verified_at`, `verification_method` | `user_id`, `(user_id, verified_numbers)` |
| `assessments` | `assessment_id`, `user_id`, `reported_caller_number`, `claimed_identity`, `channel`, `metadata_source`, `transcript` (optional), `signals`, `risk_score`, `risk_level`, `reason_codes[]`, `missing_data[]`, `mandatory_warning`, `recommended_action`, `created_at` | `user_id`, `(user_id, created_at desc)` |
| `verification_events` | `verification_id`, `assessment_id`, `user_id`, `method`, `outcome`, `verified_at` | `assessment_id`, `user_id` |

### 6.2 Retention rules

| Data | Default | Optional |
|---|---|---|
| Raw audio | Deleted immediately after processing | Retained only with explicit opt-in, with a time limit |
| Transcript | Not stored | Stored only with consent |
| Assessment metadata (score, reason codes) | Stored per user retention setting | User can delete per record or all |
| Contacts | Stored (user-managed) | Export and delete supported |

Phone numbers and transcripts are treated as sensitive: access-controlled by `user_id`, never logged in plaintext, and encrypted in transit (and at rest where the host supports it).

---

## 7. API Surface

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/auth/register` | Create account |
| POST | `/api/auth/login` | Obtain token |
| POST | `/api/assessments` | Create assessment from audio/transcript + metadata |
| GET | `/api/assessments` | List the user's assessments |
| GET | `/api/assessments/{id}` | Retrieve a result |
| DELETE | `/api/assessments/{id}` | Delete a record |
| POST | `/api/assessments/{id}/verification` | Record verification outcome and reassess |
| POST | `/api/contacts` | Add trusted contact |
| GET | `/api/contacts` | List contacts |
| PATCH | `/api/contacts/{id}` | Update contact |
| DELETE | `/api/contacts/{id}` | Delete contact |
| GET | `/api/settings` / PATCH `/api/settings` | Read and update privacy settings |
| POST | `/api/data/export` / DELETE `/api/data` | Export or delete all user data |
| GET | `/api/health` | Service health |

Optional later: a WebSocket endpoint for chunked live audio, only after an audio source and platform permissions exist.

### Example result payload

```json
{
  "assessment_id": "a_123",
  "risk_score": 90,
  "risk_level": "Critical",
  "mandatory_warning": false,
  "reasons": [
    {"code": "REL_UNKNOWN_NUMBER_CLAIMS_CONTACT", "points": 20, "text": "Number is not in your trusted contacts."},
    {"code": "REQ_NEW_DESTINATION", "points": 10, "text": "Caller asked for a transfer to a new destination."},
    {"code": "BEH_URGENCY", "points": 8, "text": "Urgent language was detected."}
  ],
  "missing_data": ["spoof_analysis_not_run", "no_behavior_baseline"],
  "uncertainty": {"transcript_confidence": 0.82, "extraction_confidence": 0.91},
  "recommended_action": "Do not transfer money yet. End the call and contact the person on a previously saved number.",
  "limitations": "Caller ID can be spoofed and voice detection is not proof of identity."
}
```

(Values are illustrative, not outputs of a tested model.)

---

## 8. Folder and File Structure

```text
voice-fraud-trust-system/
├── README.md
├── PRD.md
├── Architecture.md
├── docker-compose.yml                 # backend + mongo (+ frontend dev)
├── .env.example
├── .gitignore
│
├── backend/
│   ├── pyproject.toml                 # or requirements.txt
│   ├── Dockerfile
│   ├── app/
│   │   ├── main.py                    # FastAPI app factory, middleware, router mounting
│   │   ├── config.py                  # settings loaded from env
│   │   ├── dependencies.py            # get_current_user, db session, rate limiter
│   │   │
│   │   ├── api/                       # HTTP layer only
│   │   │   ├── routes_auth.py
│   │   │   ├── routes_assessments.py
│   │   │   ├── routes_contacts.py
│   │   │   ├── routes_verification.py
│   │   │   ├── routes_settings.py
│   │   │   └── routes_health.py
│   │   │
│   │   ├── schemas/                   # Pydantic request/response models
│   │   │   ├── assessment.py
│   │   │   ├── contact.py
│   │   │   ├── verification.py
│   │   │   ├── user.py
│   │   │   └── common.py              # Provenance enum, Channel enum, etc.
│   │   │
│   │   ├── services/                  # orchestration + persistence
│   │   │   ├── assessment_service.py
│   │   │   ├── contact_service.py
│   │   │   ├── verification_service.py
│   │   │   ├── privacy_service.py
│   │   │   └── auth_service.py
│   │   │
│   │   ├── core/                      # framework-free domain logic
│   │   │   ├── audio/
│   │   │   │   ├── asr.py             # ASRProvider, WhisperASR, FakeASR
│   │   │   │   ├── spoof.py           # SpoofDetector, AasistDetector, NullDetector
│   │   │   │   └── preprocessing.py   # format conversion, resampling, duration checks
│   │   │   ├── trust_graph/
│   │   │   │   ├── graph.py           # NetworkX graph construction
│   │   │   │   ├── identity_check.py  # separate identity signals
│   │   │   │   └── phone.py           # E.164 normalization
│   │   │   ├── analysis/
│   │   │   │   ├── request_analyzer.py
│   │   │   │   ├── behavior_analyzer.py
│   │   │   │   ├── amount_parser.py   # ₹25,000 / 25k / words to INR
│   │   │   │   └── patterns.py        # loads patterns.yaml
│   │   │   ├── risk/
│   │   │   │   ├── models.py          # Signals, Contribution, AssessmentResult
│   │   │   │   ├── rules.py
│   │   │   │   ├── engine.py
│   │   │   │   └── recommendations.py
│   │   │   └── verification/
│   │   │       └── reassess.py
│   │   │
│   │   ├── db/
│   │   │   ├── mongo.py               # client + indexes
│   │   │   └── repositories/          # data access, always scoped by user_id
│   │   │       ├── users.py
│   │   │       ├── contacts.py
│   │   │       ├── assessments.py
│   │   │       └── verification_events.py
│   │   │
│   │   └── utils/
│   │       ├── logging.py             # redacts phone numbers and transcripts
│   │       ├── security.py            # hashing, JWT
│   │       └── files.py               # safe temp files, upload validation, cleanup
│   │
│   ├── config/
│   │   ├── risk_weights.yaml          # group caps, rule points, thresholds
│   │   └── patterns.yaml              # request/behavior keyword and regex patterns
│   │
│   ├── tests/
│   │   ├── unit/
│   │   │   ├── test_amount_parser.py
│   │   │   ├── test_request_analyzer.py
│   │   │   ├── test_behavior_analyzer.py
│   │   │   ├── test_identity_check.py
│   │   │   ├── test_risk_rules.py     # at least one test per rule
│   │   │   ├── test_risk_engine.py    # caps, clamp, no double counting, overrides
│   │   │   └── test_reassess.py
│   │   ├── api/
│   │   │   ├── test_auth.py
│   │   │   ├── test_assessments.py
│   │   │   ├── test_authorization.py  # user A cannot read user B's data
│   │   │   └── test_upload_validation.py
│   │   └── scenarios/
│   │       ├── test_scenarios.py      # runs the 10 PRD scenarios end to end
│   │       └── fixtures/              # synthetic/consented transcripts and metadata
│   │
│   └── evaluation/
│       ├── run_eval.py                # computes precision, recall, F1, FPR, FNR, confusion matrix
│       ├── baseline_voice_only.py     # detector-only baseline for comparison
│       ├── ablation.py                # per-module contribution
│       ├── latency_benchmark.py
│       └── results/                   # generated reports and figures
│
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tsconfig.json
│   ├── tailwind.config.ts
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── routes.tsx
│       ├── api/                       # typed API client + React Query hooks
│       │   ├── client.ts
│       │   ├── assessments.ts
│       │   ├── contacts.ts
│       │   └── settings.ts
│       ├── pages/
│       │   ├── DashboardPage.tsx
│       │   ├── NewAssessmentPage.tsx
│       │   ├── AssessmentResultPage.tsx
│       │   ├── ContactsPage.tsx
│       │   ├── VerificationHistoryPage.tsx
│       │   ├── SettingsPage.tsx
│       │   └── LoginPage.tsx
│       ├── components/
│       │   ├── RiskBadge.tsx
│       │   ├── RiskScoreGauge.tsx
│       │   ├── ReasonList.tsx
│       │   ├── UncertaintyPanel.tsx   # missing data + transcript confidence
│       │   ├── RecommendedAction.tsx
│       │   ├── VerificationSteps.tsx
│       │   ├── MandatoryWarningBanner.tsx
│       │   ├── LimitationNotice.tsx
│       │   ├── ContactForm.tsx
│       │   ├── TrustGraphView.tsx     # optional graph visualization
│       │   ├── ConsentCheckbox.tsx
│       │   └── charts/RiskDistributionChart.tsx
│       ├── types/                     # TS types mirroring backend schemas
│       ├── hooks/
│       └── styles/
│
├── docs/
│   ├── api.md                         # endpoint docs (also served via FastAPI /docs)
│   ├── scoring-rules.md               # every rule, weight, rationale
│   ├── evaluation-report.md           # metrics, baselines, limitations
│   ├── deployment-note.md             # simulated vs real capabilities
│   └── diagrams/                      # exported architecture diagrams
│
└── scripts/
    ├── seed_demo_data.py              # demo user + trusted contacts
    └── generate_synthetic_scenarios.py
```

### Dependency rules between folders

```text
frontend  ──HTTP──>  backend/app/api
api       ──>  schemas, services
services  ──>  core, db/repositories, utils
core      ──>  (standard library + numpy/networkx/model libs only)   # never imports api, services, or db
```

A CI check (simple import-lint test) should fail the build if anything under `core/` imports from `api/`, `services/`, or `db/`.

---

## 9. Technology Stack

| Area | Choice | Why |
|---|---|---|
| Frontend | React + Vite + TypeScript + Tailwind CSS | Fast dev loop, typed UI, quick styling |
| Frontend data | React Query, React Router | Simple server-state and routing |
| Charts | Recharts (or Chart.js) | Easy dashboard charts |
| Backend | Python 3.11+, FastAPI, Pydantic v2, Uvicorn | Typed validation, auto-generated API docs, async uploads |
| Database | MongoDB (via Motor or PyMongo) | Flexible schema for assessments and signals |
| Trust Graph | NetworkX (in-memory) | No graph DB needed for MVP scale |
| ASR | Whisper (smallest model that meets accuracy needs; faster-whisper if CPU-bound) | Strong multilingual baseline |
| Spoof detection | Optional pretrained AASIST-class model behind an interface | Kept optional and swappable; capped at 10 points |
| Rules config | YAML (PyYAML) | Weights and patterns editable without code changes |
| Auth | JWT + password hashing (bcrypt/argon2) | Simple, standard |
| Testing | pytest, httpx/TestClient, coverage | Unit, API, and scenario tests |
| Containers | Docker, docker-compose | Reproducible local and deploy setup |
| Deployment | Render (or equivalent) | Free/low-cost tier; see constraints below |
| CI | GitHub Actions | Run tests and import-lint on push |

### Deployment constraint to plan for

Whisper and a spoof model may exceed free-tier memory/CPU. Mitigations: use a small Whisper variant, make the spoof detector optional via config, keep a transcript-input path that needs no model, and keep a few pre-processed demo assessments so the demo works even if inference is slow.

---

## 10. Configuration and Environment

`.env.example` (illustrative):

```text
MONGO_URI=mongodb://mongo:27017/voicefraud
JWT_SECRET=change-me
JWT_EXPIRE_MINUTES=60
MAX_UPLOAD_MB=15
ALLOWED_AUDIO_TYPES=audio/wav,audio/mpeg,audio/mp4,audio/x-m4a
ASR_PROVIDER=whisper          # whisper | fake
ASR_MODEL_SIZE=small
SPOOF_PROVIDER=null           # null | aasist
RETAIN_AUDIO_DEFAULT=false
RATE_LIMIT_ASSESSMENTS_PER_HOUR=30
CORS_ORIGINS=http://localhost:5173
```

Provider switches (`ASR_PROVIDER`, `SPOOF_PROVIDER`) let tests and low-resource deployments run without heavy models.

---

## 11. Security Architecture

| Concern | Control |
|---|---|
| Authentication | JWT with expiry; passwords hashed with a strong algorithm |
| Authorization | Repositories require `user_id`; no query returns another user's data; covered by `test_authorization.py` |
| Upload safety | Type and size allowlist, magic-byte check, random temp filenames, isolated temp dir, auto-cleanup |
| Rate limiting | Per-user and per-IP on assessment creation and login |
| Data in transit | HTTPS in deployment; CORS restricted to the frontend origin |
| Data at rest | Encrypted storage where the host supports it; sensitive fields not logged |
| Logging | Redact phone numbers and transcript text |
| Injection | Pydantic validation; no string-built database queries |
| Secrets | Environment variables only; never committed |
| Consent | Consent flag required on assessment creation; stored with the record |

---

## 12. Error Handling and Degradation

| Failure | Behavior |
|---|---|
| ASR fails or times out | Assessment continues on any supplied transcript/metadata; result marks `transcript_unavailable`; UI prompts user to paste a transcript |
| Low transcript confidence | Result shows transcript confidence and a "verify wording" notice; extraction marked uncertain |
| Spoof detector unavailable | Signal recorded as `unavailable`; 0 points; shown in missing data |
| No trusted contacts | Relationship signals flagged `insufficient_data`; 0 points; UI prompts user to add contacts |
| Unsupported or oversized file | 4xx with a clear message; nothing stored |
| Database unavailable | 503 with retry guidance; no partial writes to assessments |

---

## 13. Testing and Evaluation Architecture

| Layer | What is tested | Tooling |
|---|---|---|
| Unit | Each rule, amount parser, identity check, caps, clamp, no double counting, overrides | pytest |
| API | Auth, validation, authorization isolation, upload limits | pytest + TestClient |
| Scenario | The 10 PRD scenarios end to end using `FakeASR` and fixtures | pytest |
| Evaluation | Precision, recall, F1, FPR, FNR, confusion matrix, latency, baseline comparison, ablation | `backend/evaluation/` scripts |
| Frontend | Component tests for result and warning rendering | Vitest + React Testing Library |

Evaluation discipline: keep scenarios used to tune rule weights separate from scenarios used to report results; split by speaker or recording source where possible; report sample sizes and limitations; compare the full engine against the voice-detector-only baseline.

---

## 14. Extension Points for Live Integration (Not Built in MVP)

| Extension | Where it plugs in | Notes |
|---|---|---|
| Chunked/streaming ASR | New `StreamingASRProvider` behind the same `ASRProvider` interface; WebSocket route | Only after an audio source and permissions exist |
| Provider call metadata | New metadata source with `source = provider` provenance | Must not be presented as cryptographic identity proof |
| Incremental re-scoring | `AssessmentService` re-runs analyzers on transcript chunks and calls the engine again | Engine is already stateless, so this is straightforward |
| Learned anomaly detection | Replace default-rule behavior with a baseline model | Only with consented history and enough data |
| NLP/LLM extraction | Swap `request_analyzer` implementation behind the same structured output | Must keep uncertainty marking and no invented values |

If live audio is not available, the product stays on uploaded or user-triggered recordings and does not claim background call monitoring.

---

## 15. Deployment Topology

```mermaid
flowchart LR
    B["Browser"] -->|HTTPS| FE["Static frontend host"]
    B -->|HTTPS /api| BE["FastAPI container\n(Render web service)"]
    BE --> M[("MongoDB\n(Atlas free tier or container)")]
    BE --> T["Ephemeral temp storage\n(audio deleted after processing)"]
```

- **Local dev:** `docker-compose up` starts MongoDB and the backend; `npm run dev` serves the frontend on port 5173.
- **Demo deployment:** static frontend plus one backend service plus managed MongoDB.
- **Deployment note (deliverable):** `docs/deployment-note.md` states clearly which capabilities are simulated (for example, caller number, claimed identity, and channel are user-entered) and which run for real (ASR, scoring, contact checks).

---

## 16. Traceability to PRD

| PRD area | Architecture location |
|---|---|
| FR-IN (input collection) | `api/routes_assessments.py`, `schemas/`, `utils/files.py` |
| FR-TG (trust graph) | `core/trust_graph/`, `services/contact_service.py` |
| FR-AU (audio) | `core/audio/` |
| FR-RQ (request analysis) | `core/analysis/request_analyzer.py`, `config/patterns.yaml` |
| FR-BH (behavior) | `core/analysis/behavior_analyzer.py` |
| FR-RE / FR-SO (risk engine, overrides) | `core/risk/`, `config/risk_weights.yaml` |
| FR-EX (explanation) | `core/risk/recommendations.py`, frontend result components |
| FR-XV (cross-channel verification) | `core/verification/`, `services/verification_service.py`, `VerificationSteps.tsx` |
| FR-DB (dashboard/history) | `DashboardPage.tsx`, `VerificationHistoryPage.tsx` |
| FR-PV (privacy) | `services/privacy_service.py`, `SettingsPage.tsx` |
| FR-AC (auth/access) | `dependencies.py`, `db/repositories/`, `test_authorization.py` |
| NFR (performance, testability, etc.) | `evaluation/`, `tests/`, config-driven rules |

---

## 17. Summary

The system is a layered web application whose center is a framework-free, rule-based risk engine fed by typed, provenance-labeled signals from the Trust Graph, audio adapters, and request and behavior analyzers. The API and services layers orchestrate and protect data; the frontend presents the score together with its reasons, uncertainty, and verification steps. Optional components (spoof detection, live audio) sit behind interfaces so the MVP stays demonstrable, testable, and honest about what it cannot prove.
