# Phases

## AI Voice-Cloning Fraud Trust System (PS 05): Build Plan

| Field | Value |
|---|---|
| Document status | Draft v1.0 |
| Date | 13 October 2026 |
| Companion documents | `PRD.md` (what we build), `Architecture.md` (how it is structured) |

---

## 1. Why Phases

An AI coding assistant cannot reliably build a whole project in one go. Large requests lead to half-working code, inconsistent naming, and bugs that are hard to trace. This plan breaks the project into **small, ordered phases**. Each phase:

- has **one clear goal**,
- touches a **limited set of files**,
- ends with a **checklist you can verify** (tests pass, the feature works in the browser),
- leaves the project in a **working state** so the next phase builds on solid ground.

**Rule: do not start Phase N+1 until Phase N's "Definition of Done" is fully met.**

---

## 2. Phase Overview

| Phase | Name | Main outcome | Depends on | Priority |
|---|---|---|---|---|
| 0 | Project setup | Repo, folders, tooling, "hello world" frontend and backend | None | MUST |
| 1 | Authentication (login) | Register, login, protected routes | 0 | MUST |
| 2 | Trusted contacts and Trust Graph | Manage contacts; identity-check signals | 1 | MUST |
| 3 | Risk engine core | Scoring, caps, thresholds, safety overrides (no UI needed) | 0 | MUST |
| 4 | Request and behavior analyzers | Transcript text turned into structured signals | 3 | MUST |
| 5 | Assessment pipeline (transcript input) | End-to-end API: input in, scored result out | 2, 3, 4 | MUST |
| 6 | Assessment UI | New assessment form and result screen | 5 | MUST |
| 7 | Verification and reassessment | Record outcomes; rescore | 5, 6 | MUST |
| 8 | Dashboard, history, and privacy | Dashboard, history, consent, retention, delete/export | 6, 7 | MUST |
| 9 | Audio upload and speech-to-text | Upload recordings; Whisper transcription with uncertainty | 5, 6 | SHOULD |
| 10 | Optional spoof detection | Voice-authenticity signal (capped, labeled as evidence) | 9 | MAY |
| 11 | Evaluation and testing | Scenario suite, metrics, baseline comparison | 5 (best after 9) | MUST |
| 12 | Deployment and demo polish | Deployed MVP, docs, demo script, limitations note | All above | MUST |

### Dependency flow

```mermaid
flowchart TD
    P0["Phase 0: Setup"] --> P1["Phase 1: Auth"]
    P0 --> P3["Phase 3: Risk engine core"]
    P1 --> P2["Phase 2: Contacts + Trust Graph"]
    P3 --> P4["Phase 4: Request + Behavior analyzers"]
    P2 --> P5["Phase 5: Assessment pipeline"]
    P3 --> P5
    P4 --> P5
    P5 --> P6["Phase 6: Assessment UI"]
    P6 --> P7["Phase 7: Verification + Reassessment"]
    P7 --> P8["Phase 8: Dashboard, History, Privacy"]
    P6 --> P9["Phase 9: Audio + ASR"]
    P9 --> P10["Phase 10: Spoof detection (optional)"]
    P5 --> P11["Phase 11: Evaluation"]
    P8 --> P12["Phase 12: Deploy + Demo"]
    P9 --> P12
    P11 --> P12
```

Phases 1 and 3 are independent, so they can be built in parallel by different teammates.

### If time runs short: the cut line

| Tier | Phases | What you can demo |
|---|---|---|
| Minimum demo | 0, 1, 2, 3, 4, 5, 6 | Login, contacts, paste a transcript, get an explainable risk result |
| Strong demo | + 7, 8, 11 | Verification flow, dashboard, privacy controls, evaluation numbers |
| Full MVP | + 9, 12 | Real audio upload and transcription, deployed |
| Stretch | + 10 | Optional voice-authenticity signal |

---

## 3. How to Work Through Each Phase with an AI Assistant

### 3.1 Session routine

1. **Start a fresh session per phase** (or at least per sub-task).
2. **Give context:** paste or attach `PRD.md`, `Architecture.md`, and this phase's section. Add the current folder tree and any files the phase modifies.
3. **Ask for a plan first**, then approve it, then ask for code in small pieces (one file or one module at a time).
4. **Run tests after every piece.** Paste failures back with the full error message.
5. **Commit when the phase's Definition of Done is met.** Use a tag such as `phase-3-complete`.
6. **Write a short handoff note** (3 to 5 lines: what was built, what is stubbed, known issues). Paste it at the start of the next phase.

### 3.2 Prompt template

```text
Context: We are building the AI Voice-Cloning Fraud Trust System. I have attached
PRD.md and Architecture.md.

Current phase: Phase <N> - <name>.
Goal: <one sentence>.
Already built: <handoff note from previous phase>.

Task: <specific sub-task>.
Files to create or modify: <list>.
Rules:
- Follow the folder structure and layer rules in Architecture.md
  (core/ must not import api/, services/, or db/).
- Do not add features outside this phase.
- Write pytest tests for every function you add.
- Mark uncertain or missing data explicitly; never invent values.

First, propose a short plan. Wait for my approval before writing code.
```

### 3.3 Rules that prevent AI-generated mess

- **One phase, one goal.** If the assistant suggests extra features, defer them to the right phase.
- **Keep scoring logic only in `core/risk/`.** Never let UI or API code compute risk.
- **Never accept probability language.** The score is a risk score, not "% chance of fraud."
- **Config over code.** Weights and patterns go in YAML files.
- **Test before moving on.** A phase with failing tests is not done.
- **Do not let the assistant rewrite working files wholesale.** Ask for targeted edits.

---

## 4. Phase Details

---

### Phase 0: Project Setup

**Goal:** A working skeleton where the frontend and backend both run and talk to each other.

**Tasks**
1. Create the repo and the folder structure from `Architecture.md` (empty modules are fine).
2. Backend: FastAPI app factory, `config.py` reading `.env`, `GET /api/health`.
3. Frontend: Vite + React + TypeScript + Tailwind, a placeholder home page that calls `/api/health`.
4. MongoDB connection (docker-compose), with a startup connectivity check.
5. Tooling: `pytest`, a linter/formatter (ruff/black), `.gitignore`, `.env.example`.
6. Add the import-lint test that fails if `core/` imports from `api/`, `services/`, or `db/`.

**Files touched:** `backend/app/main.py`, `config.py`, `api/routes_health.py`, `db/mongo.py`, `frontend/` scaffold, `docker-compose.yml`, `.env.example`, `README.md`.

**Definition of Done**
- [ ] `docker-compose up` starts MongoDB and the backend.
- [ ] Frontend dev server loads and shows the health status from the backend.
- [ ] `pytest` runs (even with one trivial test) and the import-lint test passes.
- [ ] README explains how to run everything.

**Common pitfalls:** CORS not configured for the frontend origin; secrets committed by accident.

---

### Phase 1: Authentication (Login)

**Goal:** Users can register, log in, and access protected routes. Every later feature is scoped to a user, so this comes first.

**Tasks**
1. Backend: `POST /api/auth/register`, `POST /api/auth/login`, password hashing, JWT issue and verify.
2. `get_current_user` dependency; protect a sample route.
3. User repository in MongoDB (unique email), default privacy settings stored on the user.
4. Frontend: Login and Register page, token storage, an auth-aware API client, protected route wrapper, logout.
5. Basic rate limiting on login.

**Files touched:** `api/routes_auth.py`, `services/auth_service.py`, `utils/security.py`, `db/repositories/users.py`, `schemas/user.py`, `dependencies.py`, `frontend/src/pages/LoginPage.tsx`, `frontend/src/api/client.ts`, `routes.tsx`.

**Definition of Done**
- [ ] Register and login work from the browser.
- [ ] A protected route returns 401 without a token and 200 with one.
- [ ] Passwords are never stored or logged in plaintext.
- [ ] Tests: register, duplicate email, wrong password, expired or invalid token.

**Common pitfalls:** storing the JWT insecurely without thought; skipping rate limits; returning password hashes in responses.

---

### Phase 2: Trusted Contacts and Trust Graph

**Goal:** Users manage trusted contacts, and the system can compare a reported caller against them, returning **separate signals** rather than a single "verified" flag.

**Tasks**
1. Contact schema and repository (always filtered by `user_id`).
2. CRUD endpoints: `POST/GET/PATCH/DELETE /api/contacts`.
3. Phone number normalization to E.164 (`core/trust_graph/phone.py`).
4. Build the NetworkX graph from contacts (`core/trust_graph/graph.py`).
5. Implement `check_identity()` returning: `number_matches_saved_contact`, `claimed_identity_matches_contact`, `number_matches_other_contact`, `channel_is_known`, `identity_independently_verified`, `metadata_source`, `verification_age`.
6. Frontend Contacts page: list, add, edit, delete.

**Files touched:** `core/trust_graph/*`, `db/repositories/contacts.py`, `services/contact_service.py`, `api/routes_contacts.py`, `schemas/contact.py`, `frontend/src/pages/ContactsPage.tsx`, `ContactForm.tsx`.

**Definition of Done**
- [ ] Contacts can be created, edited, and deleted in the UI.
- [ ] User A cannot read or modify user B's contacts (tested).
- [ ] `check_identity()` unit tests cover: exact match, no match, number matches a different contact, no contacts at all (returns `insufficient_data`), differently formatted numbers (`+91 98xxx` vs `098xxx`).
- [ ] A number match is **never** reported as independent verification.

**Common pitfalls:** comparing raw strings instead of normalized numbers; forgetting the "matches a different contact" case.

---

### Phase 3: Risk Engine Core

**Goal:** A standalone, fully tested scoring module that takes a `Signals` object and returns a score, category, reasons, overrides, and missing-data list. No database, API, or UI involved.

**Tasks**
1. Define `Signals`, `Contribution`, and `AssessmentResult` models (`core/risk/models.py`).
2. Define rules with `id`, `group`, `points`, `condition`, `reason_code`, `reason_text`, `rationale` (`core/risk/rules.py`).
3. Load weights, caps, and thresholds from `config/risk_weights.yaml`.
4. Implement `engine.assess()`: apply rules, per-group caps, final clamp 0-100, thresholds (Low 0-24, Medium 25-49, High 50-74, Critical 75-100).
5. Implement safety overrides: OTP, password, or PIN request forces Critical and `mandatory_warning = true`, while still showing the honest numeric score.
6. Handle missing data: contributes 0 points and appears in `missing_data`.
7. Implement `recommendations.py` mapping level and reason codes to a recommended action and verification steps (callback on previously saved number, ask another trusted contact, official bank channel; never use details supplied by the caller).

**Files touched:** `core/risk/models.py`, `rules.py`, `engine.py`, `recommendations.py`, `config/risk_weights.yaml`, `tests/unit/test_risk_*.py`, `docs/scoring-rules.md`.

**Definition of Done**
- [ ] At least one unit test per rule.
- [ ] Tests prove: caps are enforced, score never exceeds 100, no double counting of one underlying fact, missing data never adds points, override fires on OTP/PIN even when all other signals are clean.
- [ ] Changing a weight in YAML changes the score without code changes.
- [ ] `docs/scoring-rules.md` lists every rule with its rationale.
- [ ] The result type has no field named like "fraud probability."

**Common pitfalls:** letting the same event score under two groups; hard-coding weights in Python; treating "unknown" as "worst case."

---

### Phase 4: Request and Behavior Analyzers

**Goal:** Turn a transcript (plain text) into structured signals, with confidence and without inventing values.

**Tasks**
1. Amount parser: `₹25,000`, `25k`, `25000 rupees`, `twenty five thousand`, and common Hinglish forms (`core/analysis/amount_parser.py`).
2. Pattern config for: money transfer, new destination, OTP request, password/PIN request, confidential information, urgency, secrecy, threatening language (`config/patterns.yaml`).
3. Request analyzer returns, per field, `{value, confidence, evidence_span}`; low confidence is labeled `uncertain`.
4. Behavior analyzer: unrecognized number, relationship inconsistency, unusual time (default window, labeled `default_rule` unless a consented baseline exists), unusual amount (same rule), channel change.
5. Build a small labeled phrase set for testing (include benign phrases such as "call me back this evening" and negations such as "I am NOT asking for your OTP").

**Files touched:** `core/analysis/*`, `config/patterns.yaml`, `tests/unit/test_amount_parser.py`, `test_request_analyzer.py`, `test_behavior_analyzer.py`.

**Definition of Done**
- [ ] Phrase tests pass for every signal type, including benign and negated cases.
- [ ] Unparseable or ambiguous amounts return `uncertain`, not a guessed number.
- [ ] Behavior analyzer never claims a learned baseline when none exists.
- [ ] Known limitations (languages, phrasing coverage) are documented in code comments or `docs/`.

**Common pitfalls:** keyword matching that fires on negations; over-trusting regex confidence.

---

### Phase 5: Assessment Pipeline (Transcript Input)

**Goal:** One API call takes a transcript plus metadata and returns a complete, explainable result. This is the first fully working end-to-end slice.

**Tasks**
1. Schemas for assessment input and result, including provenance labels on each field.
2. `AssessmentService.create_assessment()`: load contacts, run `check_identity`, run analyzers, build `Signals`, call the engine, build recommendations, persist the result.
3. Consent handling: transcript stored only if the consent flag allows.
4. Endpoints: `POST /api/assessments` (JSON transcript mode for now), `GET /api/assessments`, `GET /api/assessments/{id}`, `DELETE /api/assessments/{id}`.
5. Add `FakeASR` and fixtures so tests need no models.

**Files touched:** `services/assessment_service.py`, `api/routes_assessments.py`, `schemas/assessment.py`, `db/repositories/assessments.py`, `core/audio/asr.py` (interface and `FakeASR` only), `tests/api/test_assessments.py`, `tests/api/test_authorization.py`.

**Definition of Done**
- [ ] Posting a transcript returns score, level, reasons, `missing_data`, recommended action, and limitation text.
- [ ] Scenarios 1 to 5 from the PRD (known/unknown number, routine/urgent, OTP/PIN) produce sensible results.
- [ ] Users cannot read each other's assessments (tested).
- [ ] Transcript is not saved when consent is off.

**Common pitfalls:** putting scoring logic in the service instead of the engine; saving transcripts by default.

---

### Phase 6: Assessment UI

**Goal:** A person can use the product in the browser: submit an interaction and understand the result.

**Tasks**
1. New Assessment page: transcript paste, reported number, claimed identity (select from contacts or free text), channel, timestamp, consent checkbox.
2. Result page components: `RiskBadge`, `RiskScoreGauge`, `ReasonList`, `UncertaintyPanel` (missing data and confidence), `RecommendedAction`, `MandatoryWarningBanner`, `LimitationNotice`.
3. Loading and error states.
4. Accessibility pass: do not rely on color alone for risk level; keyboard navigation.

**Files touched:** `frontend/src/pages/NewAssessmentPage.tsx`, `AssessmentResultPage.tsx`, `components/*`, `api/assessments.ts`, `types/`.

**Definition of Done**
- [ ] Full flow works in the browser: submit, then see a result.
- [ ] Critical and override states are visually unmistakable.
- [ ] The limitation notice is always visible on results.
- [ ] Wording never accuses the caller of being a criminal.

**Common pitfalls:** displaying the score without reasons; hiding missing-data warnings.

---

### Phase 7: Verification and Reassessment

**Goal:** Close the loop: after a suspicious result, the user verifies independently, records the outcome, and the system reassesses.

**Tasks**
1. `POST /api/assessments/{id}/verification` storing method and outcome (`succeeded | failed | not_attempted`).
2. `core/verification/reassess.py`: add a verification signal and rerun the engine.
3. Ensure mandatory warnings persist after reassessment.
4. UI: `VerificationSteps` component with a clear checklist and outcome buttons; updated result view with the reason for the change.
5. Optionally update the contact's `last_verified_at` when the user confirms.

**Files touched:** `services/verification_service.py`, `api/routes_verification.py`, `core/verification/reassess.py`, `db/repositories/verification_events.py`, `VerificationSteps.tsx`.

**Definition of Done**
- [ ] Recording success lowers the score only through documented rules; recording failure raises it.
- [ ] An OTP/PIN override remains after a successful verification.
- [ ] The UI never treats a number match as verification.
- [ ] Tests cover all three outcomes.

**Common pitfalls:** letting "verified" erase safety warnings.

---

### Phase 8: Dashboard, History, and Privacy

**Goal:** Give users an overview and control over their data.

**Tasks**
1. Dashboard: recent assessments, risk-distribution chart, "New assessment" action.
2. Verification history page (only for consenting users).
3. Settings page: retention options, consent, delete individual records, delete all data, export data.
4. `PrivacyService`: retention enforcement, export (JSON), full deletion.
5. Log redaction for phone numbers and transcripts.

**Files touched:** `DashboardPage.tsx`, `VerificationHistoryPage.tsx`, `SettingsPage.tsx`, `charts/RiskDistributionChart.tsx`, `services/privacy_service.py`, `api/routes_settings.py`, `utils/logging.py`.

**Definition of Done**
- [ ] Deleting an assessment or all data removes it from the database (verified).
- [ ] Export returns the user's data and only the user's data.
- [ ] Logs contain no raw phone numbers or transcript text.
- [ ] Dashboard renders correctly with zero assessments.

---

### Phase 9: Audio Upload and Speech-to-Text

**Goal:** Accept real recordings and transcribe them, with honest handling of poor audio.

**Tasks**
1. Multipart upload on `POST /api/assessments` with type allowlist, size cap, magic-byte check, random temp filenames.
2. `WhisperASR` implementation (smallest model that meets accuracy needs; consider faster-whisper for CPU).
3. Return transcript confidence and a `noisy` flag; show a "verify the wording" notice in the UI and let the user edit the transcript before rescoring.
4. Delete temp audio right after processing unless the user opted into retention.
5. Timeout and fallback: if ASR fails, mark `transcript_unavailable` and prompt for a pasted transcript.

**Files touched:** `core/audio/asr.py`, `preprocessing.py`, `utils/files.py`, `api/routes_assessments.py`, frontend upload component and transcript-edit UI.

**Definition of Done**
- [ ] A recorded sample produces a transcript and a result end to end.
- [ ] Oversized and wrong-type files are rejected with clear messages.
- [ ] Temp audio is gone after processing (verified).
- [ ] Noisy audio shows the uncertainty notice.
- [ ] Measured latency is recorded for the evaluation report.

**Common pitfalls:** loading the model on every request; temp files left on disk; free-tier memory limits.

---

### Phase 10: Optional Spoof Detection

**Goal:** Add a voice-authenticity signal as **evidence only**, behind an interface, capped at 10 points.

**Tasks**
1. `SpoofDetector` interface with `NullDetector` (default) and a pretrained AASIST-class implementation.
2. Convert the model output to a scaled, capped signal; attach a caveat text.
3. UI: show "voice authenticity: not analyzed / indicator" with a plain-language explanation, never a verdict.
4. Run the detector on whatever consented or synthetic samples you have and record how it behaves (including failures).

**Definition of Done**
- [ ] With the detector disabled, nothing breaks and the signal reads "not analyzed."
- [ ] The detector can never change the category on its own beyond its 10-point cap.
- [ ] The UI never says a voice "is fake" or "is real."
- [ ] A short note documents evaluation on available samples and its limits.

**Skip this phase if** no suitable test audio exists, since an unevaluated detector should not be relied on.

---

### Phase 11: Evaluation and Testing

**Goal:** Produce evidence that the system works, and honest evidence of where it does not.

**Tasks**
1. Build the scenario set (the 10 PRD scenarios, with several variants each), labeled as suspicious or legitimate, using synthetic or consented data.
2. Scenario tests running end to end with `FakeASR` and fixtures.
3. `evaluation/run_eval.py`: precision, recall, F1, false-positive rate, false-negative rate, confusion matrix across risk categories.
4. `baseline_voice_only.py` and `ablation.py`: compare the full engine to a voice-detector-only baseline and measure each module's contribution.
5. Latency benchmark.
6. Calibrate weights on a tuning split, then report on a separate held-out split.
7. Write `docs/evaluation-report.md`, including sample sizes, failure cases, and limitations.

**Definition of Done**
- [ ] All 10 PRD scenarios have documented, reproducible results.
- [ ] Tuning data and reporting data are separate.
- [ ] The report states plainly that the data is small or synthetic and that the score is not a probability.
- [ ] At least three failure cases are analyzed.

**Common pitfalls:** tuning weights on the same data you report; claiming accuracy without sample sizes.

---

### Phase 12: Deployment and Demo Polish

**Goal:** A reliable, demonstrable MVP with honest documentation.

**Tasks**
1. Deploy backend (Render or similar), managed MongoDB, and a static frontend host; set environment variables and CORS.
2. Resource check: if Whisper or the spoof model is too heavy, switch to the transcript path or a smaller model, and keep a few pre-processed demo assessments as backup.
3. Seed a demo user and trusted contacts (`scripts/seed_demo_data.py`).
4. Write a 3 to 5 minute demo script covering: unknown number plus urgent transfer (Critical), OTP request (override), known number with routine call (Low), genuine urgent family request (elevated but honest), verification flow.
5. Finish docs: `docs/api.md`, `docs/scoring-rules.md`, `docs/evaluation-report.md`, `docs/deployment-note.md` (what is simulated versus real), and architecture diagram exports.
6. Final security pass: secrets, CORS, rate limits, upload validation, authorization tests.

**Definition of Done**
- [ ] Public URL works end to end, from login to result.
- [ ] Demo script rehearsed; a backup (screenshots or recorded run) exists.
- [ ] Deployment note clearly lists simulated capabilities (for example, user-entered caller number and channel) and real ones (ASR, scoring, contact checks).
- [ ] README lets a new person run the project in under 15 minutes.

---

## 5. Suggested Team Split (if working as a team)

| Track | Phases | Notes |
|---|---|---|
| Backend and data | 0, 1, 2, 5, 7, 8 | Auth, contacts, pipeline, privacy |
| Risk and analysis | 3, 4, 11 | Engine, analyzers, evaluation; can start immediately after Phase 0 |
| Frontend | 6, 8 (UI), 9 (UI) | Can mock API responses until Phase 5 is ready |
| Audio and ML | 9, 10 | Can prototype ASR in a notebook while others build earlier phases |
| Everyone | 12 | Integration, demo, documentation |

---

## 6. Progress Tracker

Copy this into your README or project board.

| Phase | Owner | Status | Handoff note / link |
|---|---|---|---|
| 0 Setup | | Not started | |
| 1 Auth | | Not started | |
| 2 Contacts + Trust Graph | | Not started | |
| 3 Risk engine core | | Not started | |
| 4 Analyzers | | Not started | |
| 5 Assessment pipeline | | Not started | |
| 6 Assessment UI | | Not started | |
| 7 Verification | | Not started | |
| 8 Dashboard + Privacy | | Not started | |
| 9 Audio + ASR | | Not started | |
| 10 Spoof detection (optional) | | Not started | |
| 11 Evaluation | | Not started | |
| 12 Deployment + Demo | | Not started | |

---

## 7. Global Definition of Done (applies to every phase)

- [ ] New code has tests, and all tests pass.
- [ ] The import-lint rule still passes (`core/` stays framework-free).
- [ ] No secrets, phone numbers, or transcripts in logs or commits.
- [ ] Missing or uncertain data is shown, never invented.
- [ ] Nothing in the UI or docs claims identity is proven or fraud probability is known.
- [ ] A short handoff note is written before starting the next phase.
