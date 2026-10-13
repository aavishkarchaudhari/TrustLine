# Product Requirements Document (PRD)

## AI Voice-Cloning Fraud Trust System (PS 05)

| Field | Value |
|---|---|
| Document status | Draft v1.0 |
| Date | 13 October 2026 |
| Product type | Web application (uploaded-audio MVP) with a documented path to live integrations |
| Primary deliverable | Demonstrable, explainable fraud-risk assessment for suspicious voice interactions |

---

## 1. Purpose of This Document

This PRD defines **what** we are building, **for whom**, and **which features** are required. It is the single reference for scope decisions. Technical design details (module internals, schemas, API shapes) are summarized here at the level needed to make requirements testable; deeper design belongs in a separate technical design document.

Requirement language:

- **MUST** = required for the MVP demo.
- **SHOULD** = important; include if time permits.
- **MAY** = optional / stretch.

---

## 2. Background and Problem Statement

AI voice cloning can make a caller sound like a parent, a bank employee, or a government officer. A victim who trusts the voice may share an OTP, reveal a PIN, or transfer money before verifying anything.

Detection of "fake voice" alone is not a sufficient defense:

1. A scam can use a **real** human voice (no cloning at all).
2. A cloned voice can **evade** an audio detector.
3. **Caller ID can be spoofed**, so a matching number is not proof of identity.
4. Detector confidence is not the same as the probability that someone is committing fraud.

**Problem statement:** Users need help evaluating the *whole* voice interaction (who is claiming to call, over which channel, what they are asking for, and how they are behaving) and need clear guidance on how to verify the request independently, before acting.

---

## 3. Product Vision and Guiding Principle

> **Do not ask only whether the voice is fake. Assess whether the whole interaction is trustworthy, explain the evidence, and help the user verify the request independently.**

The product is a **risk-assessment and verification-guidance tool**. It does **not** prove identity, does **not** guarantee deepfake detection, and does **not** take consequential actions on the user's behalf.

---

## 4. Goals and Non-Goals

### 4.1 Goals

| ID | Goal |
|---|---|
| G1 | Produce a 0-100 risk score, a risk category (Low / Medium / High / Critical), a plain-language explanation, and a recommended next action for each assessed interaction. |
| G2 | Combine multiple independent signals (contact consistency, request content, behavior, channel, optional voice authenticity) rather than relying on one model. |
| G3 | Keep every score fully explainable: each point of risk traces to a named, documented rule. |
| G4 | Guide users through independent, cross-channel verification (call back on a saved number, ask another trusted contact, use the official bank channel). |
| G5 | Be honest about uncertainty: show missing data, low transcript confidence, and the limits of each signal. |
| G6 | Ship an uploaded-audio MVP that is demonstrable end to end, with an evaluation report. |
| G7 | Protect user privacy: consent, minimal retention, deletion and export controls. |

### 4.2 Non-Goals (Out of Scope for MVP)

- Intercepting or monitoring normal cellular calls on Android or iOS.
- Guaranteeing a caller's identity from their phone number.
- Guaranteeing deepfake detection across all voices, languages, and recording conditions.
- Automatically blocking calls, moving money, or contacting third parties.
- Claiming a validated fraud *probability* without proper calibration and evaluation.
- Production-grade telephony or carrier integrations.

---

## 5. Target Users and Personas

### 5.1 Primary user

A person who receives, or has just received, a suspicious voice interaction and wants help evaluating it before sharing sensitive information or acting on a request.

### 5.2 Personas

**Persona 1: The worried family member (e.g., Meera, 48)**
- Gets a call from an unknown number; the voice sounds like her son and says he lost his phone and needs money immediately.
- Needs: fast, clear guidance; reassurance without false certainty; a simple way to verify through a saved number.
- Constraints: not technical; may be panicked; may use a regional language.

**Persona 2: The cautious professional (e.g., Rohan, 29)**
- Receives a call from a "bank officer" asking for an OTP "to cancel a fraudulent transaction."
- Needs: an immediate, unmistakable warning; an explanation of why it is a known scam pattern.

**Persona 3: The helper (e.g., a student or relative setting up an elderly parent)**
- Manages trusted contacts and reviews assessment history on behalf of a family member (with their consent).
- Needs: easy contact management and a clear history view.

**Persona 4 (demo audience): Hackathon judge / evaluator**
- Needs: a quick scenario-driven demo, visible explainability, an honest limitations story, and evaluation evidence.

---

## 6. Use Cases and User Stories

### 6.1 Use cases

| # | Use case | Expected system behavior |
|---|---|---|
| UC1 | Unknown number claims to be a family member | Compare number with saved contacts; flag mismatch; analyze request; recommend callback to saved number. |
| UC2 | Known number makes an unusual request | Do not auto-trust; assess urgency, secrecy, sensitivity, anomalies. |
| UC3 | Urgent money transfer | Detect amount, urgency, and whether destination is unfamiliar. |
| UC4 | OTP / password / PIN request | Trigger a mandatory, strong safety warning regardless of aggregate score. |
| UC5 | Possible cloned voice | Use optional voice-authenticity analysis as one signal only. |
| UC6 | Cross-channel verification | Recommend ending the suspicious call and verifying through a previously saved number or another trusted contact. |
| UC7 | Genuine urgent family request | Avoid over-alarming; show elevated-but-honest risk and verification steps. |
| UC8 | Poor audio or missing data | Show uncertainty and what data is missing; do not invent signals. |

### 6.2 User stories

| ID | As a... | I want to... | So that... | Priority |
|---|---|---|---|---|
| US-01 | User | upload a call recording or paste a transcript | I can get an assessment without needing live call access | MUST |
| US-02 | User | enter the reported caller number, claimed identity, channel, and time | the system can check consistency with my trusted contacts | MUST |
| US-03 | User | see a risk score, category, and reasons | I understand why the interaction was flagged | MUST |
| US-04 | User | get a clear recommended action | I know exactly what to do next | MUST |
| US-05 | User | be strongly warned if anyone asks for my OTP, password, or PIN | I never share these under pressure | MUST |
| US-06 | User | manage trusted contacts and their saved numbers | the system can compare callers against known relationships | MUST |
| US-07 | User | record whether independent verification succeeded or failed | the assessment can be reassessed | MUST |
| US-08 | User | see which data was missing or uncertain | I do not over-trust the result | MUST |
| US-09 | User | see my assessment history | I can review past interactions | SHOULD |
| US-10 | User | control retention and delete my data | I keep ownership of sensitive information | MUST |
| US-11 | User | see an optional voice-authenticity indicator | I have additional evidence, clearly labeled as non-conclusive | SHOULD |
| US-12 | Evaluator | run preset demo scenarios | I can quickly see system behavior across cases | SHOULD |
| US-13 | Helper | add and edit contacts for a family member | the trust graph reflects real relationships | MAY |

---

## 7. Scope

### 7.1 Stage A: Demonstrable MVP (in scope)

1. Audio upload (or transcript input for testing).
2. Reported caller number, claimed identity, channel, and timestamp inputs.
3. Trusted-contact management (Trust Graph).
4. Speech-to-text.
5. Request analysis and behavior analysis (rule-based).
6. Dynamic, explainable risk engine with safety overrides.
7. Cross-channel verification guidance and verification-outcome recording.
8. Dashboard, assessment result, contacts, history, and privacy/settings screens.
9. Test scenarios, evaluation report, architecture diagram, API documentation.
10. Optional voice-spoof detection *only if* it can be evaluated appropriately.

### 7.2 Stage B: Live integrations (documented path, not built)

- Streaming/chunked ASR via supported telephony or VoIP audio.
- Permitted call-screening APIs or provider metadata.
- Incremental re-scoring as transcript chunks arrive.

If live audio is unavailable, the product uses uploaded or user-triggered recordings and **must not claim background call monitoring**.

---

## 8. Functional Requirements

### 8.1 Input Collection (FR-IN)

| ID | Requirement | Priority |
|---|---|---|
| FR-IN-1 | The system MUST accept an audio file upload (multipart) with common formats (e.g., wav, mp3, m4a) subject to size and type validation. | MUST |
| FR-IN-2 | The system MUST accept a pasted transcript as an alternative to audio (for testing and for users without a recording). | MUST |
| FR-IN-3 | The system MUST accept: reported caller number, claimed identity, channel, call timestamp. | MUST |
| FR-IN-4 | Every input field MUST carry a **provenance** label (`user_entered`, `device_api`, `provider`, `system_generated`). | MUST |
| FR-IN-5 | The UI MUST NOT present user-entered or network-displayed caller numbers as cryptographically verified identity. | MUST |
| FR-IN-6 | The backend MUST create one assessment session referencing both the audio and the structured fields. | MUST |
| FR-IN-7 | The system SHOULD allow selecting the claimed identity from the user's trusted contacts or entering free text. | SHOULD |

Example request payload:

```json
{
  "reported_caller_number": "+91XXXXXXXXXX",
  "claimed_identity": "Father",
  "channel": "cellular_call",
  "call_timestamp": "2026-10-13T10:30:00+05:30",
  "audio_source": "uploaded_recording",
  "metadata_source": "user_entered"
}
```

### 8.2 Trust Graph and Contact Verification (FR-TG)

| ID | Requirement | Priority |
|---|---|---|
| FR-TG-1 | Users MUST be able to create, view, edit, and delete trusted contacts. | MUST |
| FR-TG-2 | Each contact MUST support: display name, relationship, verified numbers, preferred channels, last-verified time, verification method. | MUST |
| FR-TG-3 | The identity check MUST return **separate signals**, not a single "identity confirmed" flag: `number_matches_saved_contact`, `claimed_identity_matches_contact`, `channel_is_known`, `identity_independently_verified`, `metadata_source`, `verification_age`. | MUST |
| FR-TG-4 | A number match MUST be treated as a positive *consistency* signal only, never as proof of identity. | MUST |
| FR-TG-5 | An unfamiliar number MUST lead to a request to verify independently, not an accusation of criminal activity. | MUST |
| FR-TG-6 | The system MUST detect the case where the number matches a *different* contact than the one claimed. | MUST |
| FR-TG-7 | The relationship graph SHOULD be visualizable (User, Contacts, Numbers, Channels, Verification events). | SHOULD |

Technology: MongoDB for persistence; NetworkX for in-memory graph operations.

### 8.3 Audio Processing (FR-AU)

| ID | Requirement | Priority |
|---|---|---|
| FR-AU-1 | The system MUST transcribe uploaded audio with a speech-to-text model (e.g., Whisper). | MUST |
| FR-AU-2 | The system MUST surface transcript uncertainty (e.g., low-confidence segments, noisy audio warning). | MUST |
| FR-AU-3 | Raw audio MUST be retained only when needed and with explicit user consent; default is delete after processing. | MUST |
| FR-AU-4 | The system MAY run an optional voice-spoof detector (e.g., an AASIST-class model) producing a spoof-likelihood signal. | MAY |
| FR-AU-5 | The detector output MUST be presented as **evidence, not a verdict**, with a caveat about model limits. | MUST (if FR-AU-4 built) |
| FR-AU-6 | A missing detector result MUST NOT raise or lower risk; it is simply reported as "not analyzed." | MUST |

### 8.4 Request Analysis (FR-RQ)

Rule-based (keyword patterns and regular expressions) for the MVP.

| Signal | Example phrase | Treatment |
|---|---|---|
| Money transfer | "Send ₹25,000" | Raises risk with context |
| New payment destination | "Send it to this new account" | Raises risk |
| OTP request | "Tell me the code you received" | **Mandatory warning** |
| Password / banking PIN | "Tell me your PIN" | **Mandatory warning** |
| Confidential information | "Send the private document" | Raises risk by sensitivity |
| Urgency | "Do it in two minutes" | Raises risk |
| Secrecy | "Don't tell anyone" | Raises risk |
| Routine request | "Call me back this evening" | Usually low risk alone |

| ID | Requirement | Priority |
|---|---|---|
| FR-RQ-1 | The system MUST extract the signals above into a structured result (booleans, amount in INR where present, extraction confidence). | MUST |
| FR-RQ-2 | Extraction MUST NOT silently invent an amount, destination, or intent; uncertain extractions MUST be marked uncertain. | MUST |
| FR-RQ-3 | The extractor SHOULD handle common English and Hinglish phrasings and numeric formats (₹25,000; 25k; twenty-five thousand). | SHOULD |
| FR-RQ-4 | A classifier or language model MAY later replace/augment rules, but the same structured-output and uncertainty rules apply. | MAY |

Example structured result (illustrative):

```json
{
  "money_transfer": true,
  "amount_inr": 25000,
  "new_destination": true,
  "otp_request": false,
  "password_request": false,
  "urgency_detected": true,
  "secrecy_detected": true,
  "extraction_confidence": 0.91
}
```

### 8.5 Behavior Analysis (FR-BH)

| ID | Requirement | Priority |
|---|---|---|
| FR-BH-1 | The system MUST evaluate: new/unrecognized number, relationship inconsistency, urgent or threatening language, secrecy, unfamiliar payment destination, sudden channel change. | MUST |
| FR-BH-2 | Unusual-time and unusual-amount signals MUST only use a personal baseline if the user has consented to history storage and enough data exists; otherwise a documented default rule is used and labeled as such. | MUST |
| FR-BH-3 | The system MUST NOT claim to have "learned" a user's normal behavior when no baseline exists. | MUST |
| FR-BH-4 | The UI MUST state that unusual time or a new number is a risk signal, not proof of fraud. | MUST |

### 8.6 Dynamic Risk Engine (FR-RE)

**Score definition:** risk score 0-100 where higher means higher potential risk (deliberately *not* a "trust" score).

**Group allocation (illustrative starting point):**

| Signal group | Max points |
|---|---|
| Relationship / contact consistency | 25 |
| Request sensitivity | 30 |
| Behavioral anomalies | 25 |
| Communication-channel consistency | 10 |
| Optional voice-authenticity signal | 10 |
| **Total** | **100** |

**Proposed starter rules (to be finalized and unit-tested; weights are uncalibrated):**

| Group | Rule | Points | Notes |
|---|---|---|---|
| Relationship | Number matches saved verified contact for the claimed identity | 0 | Consistency only; not proof |
| Relationship | Number unknown, identity claimed is a trusted contact | +20 | |
| Relationship | Number matches a *different* contact than claimed | +25 | Strong inconsistency |
| Relationship | Number unknown, no claimed identity | +10 | |
| Relationship | No trusted-contact data available | 0 + "insufficient data" flag | Never max risk for missing data |
| Request | Money transfer requested | +10 | |
| Request | New / unfamiliar payment destination | +10 | Counted here only, not again in Behavior |
| Request | Unusual amount (only with baseline or documented default threshold) | +5 | |
| Request | Confidential-information request | +8 | By sensitivity |
| Behavior | Urgency language | +8 | |
| Behavior | Secrecy language | +8 | |
| Behavior | Threatening language | +6 | |
| Behavior | Unusual time (baseline or default window, labeled) | +3 | |
| Channel | Channel not previously known for claimed contact | +5 | |
| Channel | Sudden change from preferred channel | +5 | |
| Voice | Spoof signal present (scaled, capped) | 0-10 | 0 if not analyzed |

| ID | Requirement | Priority |
|---|---|---|
| FR-RE-1 | The engine MUST compute a 0-100 score using documented rules, per-group caps, and a final clamp. | MUST |
| FR-RE-2 | Missing data MUST NOT be scored as maximum risk; it MUST be flagged as missing and shown to the user. | MUST |
| FR-RE-3 | The engine MUST avoid double-counting the same underlying event across groups (each rule documents its rationale and owning group). | MUST |
| FR-RE-4 | Every contribution MUST emit a **reason code** and human-readable reason string. | MUST |
| FR-RE-5 | The engine MUST be a standalone module testable without the frontend, API, or audio models. | MUST |
| FR-RE-6 | Weights MUST be calibrated against representative evaluation data before any performance claim is made. | MUST |
| FR-RE-7 | The score MUST NOT be labeled or described as a fraud probability unless validated calibration exists. | MUST |

**Risk categories (initial product thresholds, not validated probabilities):**

| Score | Label | Suggested response |
|---|---|---|
| 0-24 | Low | No major risk indicators detected; remain cautious |
| 25-49 | Medium | Recommend additional verification |
| 50-74 | High | Warn user; verify independently before acting |
| 75-100 | Critical | Strong warning; verification required |

**Safety overrides:**

| ID | Requirement | Priority |
|---|---|---|
| FR-SO-1 | If the caller requests an OTP, password, or banking PIN, the system MUST show a strong warning and set category to Critical regardless of the numeric score. | MUST |
| FR-SO-2 | Mandatory warnings MUST persist after reassessment, even if independent verification later succeeds. | MUST |
| FR-SO-3 | The numeric score SHOULD still be shown honestly (override is displayed as an override, not hidden inside the score). | SHOULD |

### 8.7 Explanation and Recommendation (FR-EX)

| ID | Requirement | Priority |
|---|---|---|
| FR-EX-1 | The result screen MUST show: score, category, ordered reasons, missing/uncertain data, and a recommended action. | MUST |
| FR-EX-2 | Recommended actions MUST be specific (e.g., "Do not transfer money yet. End the call and contact the person on the number you previously saved."). | MUST |
| FR-EX-3 | The UI MUST include a standing limitation notice: caller ID can be spoofed; voice detection is not proof. | MUST |
| FR-EX-4 | Language MUST avoid accusing a caller of being a criminal. | MUST |

### 8.8 Cross-Channel Verification (FR-XV)

| ID | Requirement | Priority |
|---|---|---|
| FR-XV-1 | For Medium and above, the system MUST display verification steps: end the suspicious call if necessary; call the person's **previously saved** number (not one given during the call); ask another trusted contact through an independent channel; for bank concerns, use the official number/app the user already trusts. | MUST |
| FR-XV-2 | The system MUST NOT treat a number match as independent verification. | MUST |
| FR-XV-3 | The second channel MUST NOT reuse contact details supplied by the suspicious caller. | MUST |
| FR-XV-4 | The user MUST be able to record verification as succeeded, failed, or not attempted. | MUST |
| FR-XV-5 | After a verification outcome is recorded, the system MUST reassess and show the updated result with the reason (retaining any mandatory safety warning). | MUST |

### 8.9 Dashboard and History (FR-DB)

| ID | Requirement | Priority |
|---|---|---|
| FR-DB-1 | The dashboard MUST show recent assessments and a quick "New assessment" action. | MUST |
| FR-DB-2 | The dashboard SHOULD show risk-category distribution (chart). | SHOULD |
| FR-DB-3 | Verification history MUST show whether independent verification was completed, only if the user consented to saving it. | MUST |
| FR-DB-4 | History MUST support per-record deletion. | MUST |

### 8.10 Privacy and Settings (FR-PV)

| ID | Requirement | Priority |
|---|---|---|
| FR-PV-1 | The app MUST obtain explicit consent before recording or analyzing conversations. | MUST |
| FR-PV-2 | Users MUST be able to configure retention (audio, transcript, history) and delete or export their data. | MUST |
| FR-PV-3 | Raw audio and transcripts MUST NOT be stored by default; storing is opt-in. | MUST |
| FR-PV-4 | The system MUST NOT automatically move money, block callers, or contact third parties. | MUST |

### 8.11 Authentication and Access Control (FR-AC)

| ID | Requirement | Priority |
|---|---|---|
| FR-AC-1 | The backend MUST authenticate users. | MUST |
| FR-AC-2 | A user MUST NOT be able to access another user's contacts or assessments (object-level authorization on every endpoint). | MUST |
| FR-AC-3 | The API MUST validate upload type and size and apply rate limits. | MUST |

---

## 9. Screens and User Flows

### 9.1 Screens

1. **Dashboard:** recent assessments, risk distribution, "New assessment" button.
2. **New assessment:** upload audio or paste transcript; enter reported number; select claimed identity and channel; consent checkbox; submit.
3. **Assessment result:** score, category, reasons, detected signals, uncertainty/missing data, recommended action, verification steps, limitation notice.
4. **Trusted contacts:** add/edit relationships, saved numbers, preferred channels; optional graph view.
5. **Verification history:** outcomes of independent verification (if consented).
6. **Settings and privacy:** retention controls, consent, delete/export.

### 9.2 Core flow

```text
Dashboard -> New assessment -> (consent) -> Submit
  -> Processing (transcribe, check contacts, analyze, score)
  -> Result (score, reasons, recommended action)
  -> Verification steps -> Record outcome -> Reassessment -> Dashboard
```

### 9.3 Example result (illustrative)

```text
Risk level: CRITICAL
Risk score: 90/100 (illustrative)

Reasons:
- Number is not recognized.
- Caller requested a transfer to a new destination.
- Urgent and secretive language was detected.
- Identity has not been independently verified.

Recommended action:
Do not transfer money yet.
End the call and contact the person through a previously saved number.
```

### 9.4 UX principles

- Plain language; avoid jargon like "spoof likelihood" without explanation.
- Warnings must be visually unmistakable for Critical and mandatory-override cases.
- Always show *why*, *what is missing*, and *what to do next*.
- Never use accusatory wording about the caller.
- Accessible: readable contrast, keyboard navigation, large tap targets, and room for future regional-language support.

---

## 10. System Architecture

```mermaid
flowchart TD
    A["User / Incoming Interaction"] --> B["Input Collection Layer"]
    B --> C["Reported Caller Number"]
    B --> D["Claimed Identity"]
    B --> E["Audio Recording / Transcript"]
    B --> F["Channel and Call Metadata"]

    C --> G["Identity and Contact Check"]
    D --> G
    F --> G
    G --> H["Trust Graph / Contact Database"]
    H --> I["Known Contact Signal or Unknown Caller Signal"]

    E --> J["Audio Processing"]
    J --> K["Speech-to-Text"]
    J --> L["Optional Voice Deepfake Detector"]
    K --> M["Request Analysis"]
    K --> N["Behavior Analysis"]

    I --> O["Dynamic Risk Engine"]
    L --> O
    M --> O
    N --> O

    O --> P["Risk Score and Explanation"]
    P --> Q{"Risk Level / Safety Rules"}
    Q -->|Low| R["Low-Risk Advisory"]
    Q -->|Medium| S["Additional Verification"]
    Q -->|High or Critical| T["Strong Warning"]
    T --> U["Cross-Channel Verification"]
    U --> V["Reassessment"]

    R --> W["User Dashboard"]
    S --> W
    V --> W
```

**Design constraint:** the risk engine is a separate Python package with no dependency on the web framework or audio models, so it can be unit-tested and evaluated in isolation.

---

## 11. Technology Stack

| Component | Technology |
|---|---|
| Web frontend | React + Vite + TypeScript + Tailwind CSS |
| Backend API | Python + FastAPI |
| Database | MongoDB |
| Trust Graph | NetworkX (in-memory) over MongoDB-persisted data |
| Speech-to-text | Whisper (or another suitable ASR) |
| Optional spoof detection | A validated pretrained audio-spoofing model (e.g., AASIST-class) |
| Request/behavior analysis | Python rules first; NLP model later |
| Risk scoring | Python rule engine with documented weights |
| Charts | Recharts or Chart.js |
| Testing | pytest, API tests, scenario-based evaluation |
| Deployment | Render or alternative, subject to model resource limits |

---

## 12. Data Model (Summary)

**User:** `user_id`, `display_name`, `created_at`, privacy/retention settings.

**Trusted contact:** `contact_id`, `user_id`, `display_name`, `relationship`, `verified_numbers`, `preferred_channels`, `last_verified_at`, `verification_method`.

**Assessment:** `assessment_id`, `user_id`, `reported_caller_number`, `claimed_identity`, `channel`, `metadata_source`, `transcript` (only if retained with consent), `risk_score`, `risk_level`, `reason_codes`, `missing_data`, `recommended_action`, `created_at`.

**Verification event:** `verification_id`, `assessment_id`, `method`, `outcome`, `verified_at`.

Data-handling rules: encrypt in transit (and at rest where supported); restrict access by user; minimize retention; support deletion.

---

## 13. API Requirements (MVP)

| Method | Endpoint | Purpose |
|---|---|---|
| POST | `/api/assessments` | Create an assessment from audio/transcript + metadata |
| GET | `/api/assessments/{id}` | Retrieve a result |
| POST | `/api/contacts` | Add a trusted contact |
| GET | `/api/contacts` | List the user's trusted contacts |
| PATCH | `/api/contacts/{id}` | Update contact details |
| POST | `/api/assessments/{id}/verification` | Record independent verification outcome |
| GET | `/api/health` | Service health check |

Cross-cutting requirements: authentication, per-user authorization, upload validation, rate limiting, consistent error format. A WebSocket or provider streaming endpoint is optional and only considered once an audio source and platform permissions are established.

---

## 14. Non-Functional Requirements

| ID | Category | Requirement |
|---|---|---|
| NFR-1 | Performance | Transcript-input assessment returns in under 2 seconds; audio assessment latency is measured and reported (target under 30 seconds for a 1-minute clip on demo hardware; to be validated). |
| NFR-2 | Explainability | 100% of score points map to a documented reason code. |
| NFR-3 | Reliability | Graceful degradation: if ASR or the spoof detector fails, the assessment still completes with those signals marked unavailable. |
| NFR-4 | Security | Object-level authorization, input validation, rate limits, secrets not in code, HTTPS in deployment. |
| NFR-5 | Privacy | Opt-in storage, deletion and export controls, minimal retention. |
| NFR-6 | Testability | Risk engine has unit tests per rule and scenario tests; engine runs without other components. |
| NFR-7 | Usability | A first-time user completes a transcript assessment in under 2 minutes without help. |
| NFR-8 | Accessibility | Keyboard-navigable; sufficient color contrast; not reliant on color alone for risk level. |
| NFR-9 | Maintainability | Rules and weights live in configuration/data, not scattered through code. |
| NFR-10 | Compliance awareness | Document consent handling and applicable Indian law, platform policy, and telephony-provider considerations. |

---

## 15. Evaluation and Success Metrics

### 15.1 Test scenarios (minimum set)

1. Known number, routine conversation.
2. Unknown number, routine conversation.
3. Known number, urgent money request.
4. Unknown number, urgent money request.
5. Request for OTP or banking PIN.
6. Familiar-sounding cloned voice requesting money.
7. Genuine urgent family request.
8. Spoofed caller ID with a sensitive request.
9. Noisy recording or inaccurate transcription.
10. Missing caller metadata or missing trusted-contact data.

Use consented or synthetic scenarios for demonstrations. Use public datasets only where license and usage terms permit.

### 15.2 Metrics

- Precision, recall, F1-score.
- False-positive rate (legitimate interactions wrongly flagged) and false-negative rate (scams missed).
- Confusion matrix across risk categories.
- Processing latency.
- Performance across audio conditions and scenario types.
- Calibration, only if the score is ever interpreted probabilistically.
- Transcription quality on test audio (e.g., word error rate on a small sample).

### 15.3 Evaluation discipline

- Split by speaker or recording source where possible to avoid leakage.
- Keep test scenarios separate from those used to tune rules.
- Evaluate the full system and per-module contribution (ablation).
- Compare the full risk engine against a **voice-detector-only baseline**.
- Document failure cases and cases where no reliable conclusion is possible.

### 15.4 MVP success criteria

| Criterion | Target |
|---|---|
| All 10 scenarios run end to end in the demo | Yes |
| OTP/PIN request always yields a Critical warning | 100% of test cases |
| Every result shows reasons, missing data, and next action | 100% |
| Number match never shown as "verified identity" | 100% |
| Risk engine unit-test coverage of rules | Every rule has at least one test |
| Full system outperforms voice-only baseline on scenario set | Reported honestly, with caveat on small data |
| Evaluation report delivered with limitations section | Yes |

Targets for precision/recall are intentionally not fixed in advance; they will be reported as measured on the documented test set, with sample-size caveats.

---

## 16. Privacy, Security, and Ethical Requirements

- Obtain consent before recording or analyzing conversations.
- Follow applicable Indian law, platform policies, and telephony-provider requirements.
- Never claim a voice is fake or a caller is a criminal based on one model score.
- Treat phone numbers, audio, transcripts, and relationships as sensitive data.
- Encrypt data in transit and at rest where supported.
- Restrict access to contact lists and assessment history.
- Minimize audio retention; provide deletion controls.
- Do not automatically transfer money, block legitimate callers, or contact third parties.
- Make missing data and model uncertainty visible.
- Keep a human decision-maker in control of consequential actions.
- Be mindful of fairness: the ASR and spoof detector may perform differently across accents, languages, and recording conditions; document this limitation.

---

## 17. Assumptions, Dependencies, and Constraints

**Assumptions**
- Users can provide a recording or transcript after (or during) a call.
- Users are willing to enter or select trusted contacts.
- Demonstration data is synthetic or consented.

**Dependencies**
- Availability and licensing of the chosen ASR and (optional) spoof-detection models.
- Hosting resources sufficient for model inference (or a fallback to transcript-only input in the demo).

**Constraints**
- Hackathon/student timeframe: prioritize the uploaded-audio MVP.
- Normal mobile apps cannot access every cellular call; live call processing is platform-dependent and not promised.

---

## 18. Risks and Mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Spoof detector generalizes poorly | Misleading voice signal | Keep it optional and capped at 10 points; show caveat; evaluate before relying on it |
| Rule-based extraction misses phrasing or languages | Missed scams | Test on varied phrasings; mark uncertain extractions; plan NLP upgrade |
| Over-alerting on genuine emergencies | User fatigue, distrust | Show honest "elevated but unconfirmed" language; verification guidance instead of accusations |
| Uncalibrated weights | Misleading scores | No probability claims; calibrate on evaluation set; document as initial thresholds |
| Small or synthetic test set | Overstated performance | Report sample sizes and limitations; avoid leakage |
| Privacy breach of stored contacts/transcripts | Serious user harm | Opt-in storage, access control, minimization, deletion |
| ASR failure on noisy audio | Wrong signals | Surface transcript uncertainty; allow transcript correction |
| Model too heavy for free hosting | Demo failure | Transcript fallback; smaller ASR model; pre-recorded demo assets |
| Users treat tool as a guarantee | False sense of safety | Persistent limitation notice; "remain cautious" even at Low |

---

## 19. Milestones and Delivery Plan

| Phase | Focus | Key outputs |
|---|---|---|
| 1 | Requirements and scenarios | Inputs/outputs, threat scenarios, non-goals, test set draft, schemas |
| 2 | Trust Graph | Contact management, number and identity matching, match-vs-verified distinction |
| 3 | Risk engine | Request and behavior rules, scoring, thresholds, overrides, reason codes, unit tests |
| 4 | Frontend and backend integration | Assessment form, result dashboard, secure endpoints |
| 5 | Audio | Upload, speech-to-text, uncertainty handling; optional spoof detection |
| 6 | Verification workflow | Callback instructions, outcome recording, reassessment |
| 7 | Evaluation and deployment | Scenario tests, metrics, latency, deployed MVP, limitations note |

**Suggested priority if time is short:** Phases 1-4 (transcript-input MVP with full explainability) first, then Phase 6, then Phase 5 audio, with spoof detection last.

---

## 20. Deliverables Checklist

1. Working web dashboard.
2. Trusted-contact database and relationship graph.
3. Audio upload and transcription workflow.
4. Request and behavior analysis modules.
5. Dynamic, explainable risk engine.
6. Cross-channel verification recommendations.
7. Test dataset or documented test scenarios.
8. Evaluation report with appropriate metrics.
9. System architecture diagram and API documentation.
10. Deployment note stating which capabilities are simulated and which work with real integrations.

---

## 21. Open Questions

1. Which languages must the MVP support beyond English (Hindi, Marathi, Hinglish)?
2. Will the demo use a real ASR model, or a transcript fallback if hosting is limited?
3. Will we include the spoof detector, and do we have suitable data to evaluate it honestly?
4. How will test audio be produced (consented recordings, synthetic speech) while respecting consent and licensing?
5. What authentication approach fits the timeline (email/password, OAuth, simple demo accounts)?
6. Do we store any history by default, or only on explicit opt-in during the demo?
7. What are the final scoring weights after the first calibration pass?

---

## 22. Glossary

| Term | Meaning |
|---|---|
| Voice cloning | AI generation of speech that imitates a specific person's voice |
| Caller ID spoofing | Falsifying the number displayed to the recipient |
| Trust Graph | Model of the user's trusted contacts, their numbers, and channels |
| Independent verification | Confirming a request via a channel the user already trusted, not one supplied by the caller |
| Risk score | 0-100 indicator of potential risk; not a calibrated probability |
| Safety override | Rule that forces a warning regardless of the numeric score |
| Provenance | Record of where a data field came from |
| ASR | Automatic speech recognition (speech-to-text) |
| Spoof detection | Model that estimates whether audio is synthetic or replayed |

---

## 23. Final Summary

The AI Voice-Cloning Fraud Trust System evaluates the trustworthiness of a voice-based interaction by combining contact and channel consistency, request sensitivity, behavioral anomalies, and optional voice-authenticity evidence. It produces an explainable 0-100 risk score with a Low / Medium / High / Critical category and recommends cross-channel verification for suspicious interactions. The MVP delivers this through an uploaded-audio web application and is explicit about its limits: it assesses risk and guides verification; it does not prove identity or guarantee deepfake detection.
