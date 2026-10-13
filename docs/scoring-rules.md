# Scoring Rules Documentation

## AI Voice-Cloning Fraud Trust System (PS 05)

| Field | Value |
|---|---|
| Document status | Approved v1.0 |
| Date | 13 October 2026 |
| Target Component | `backend/app/core/risk/` & `backend/config/risk_weights.yaml` |
| Companion Documents | `PRD.md` (FR-RE-1 through FR-RE-7, FR-SO-1..3), `Architecture.md` |

---

## 1. Principles of Risk Scoring

1. **Risk Score, Not Probability (Rule P1):** The calculated score is an integer between 0 and 100 where higher indicates elevated risk. It is **never** presented as a "fraud probability" or "% chance of fraud."
2. **Deterministic & Explainable (FR-RE-3, Rule P6):** Every single point added to the score traces to an explicit, named rule with a reason code and explanation. No hidden heuristics or arbitrary sums.
3. **No Double-Counting (Rule P6):** Each underlying fact is owned by exactly one rule and one group (for example, a new payment destination is scored under Request Sensitivity only, never again in Behavioral Anomalies).
4. **Missing Data Adds Zero Points (Rule P5, FR-RE-2):** If a signal is unavailable (e.g. no audio spoof model or no contacts saved), it contributes `0` points and is explicitly surfaced in `missing_data`. Unknown is never scored as worst-case.
5. **Safety Overrides (Rule P7, FR-SO-1):** Requests for sensitive credentials (OTP, password, PIN) trigger an immediate `Critical` risk level and `mandatory_warning = true`, while preserving the honest numeric score.
6. **Config Over Code:** Weights, caps, thresholds, and rule parameters live in `backend/config/risk_weights.yaml`. Editing the YAML updates scoring without code modifications.

---

## 2. Groups, Caps, and Thresholds

### 2.1 Group Caps

To prevent any single category from distorting the overall assessment, group caps are strictly enforced:

| Group | Cap | Description |
|---|---|---|
| **Relationship** | 25 | Consistency between reported caller number and claimed identity vs. trusted contacts |
| **Request** | 30 | Direct risk and sensitivity of requested actions (transfers, destinations, confidential data) |
| **Behavior** | 25 | Social engineering indicators (urgency, secrecy, intimidation, anomalous timing) |
| **Channel** | 10 | Consistency of communication channel compared to preferred/known channels |
| **Voice** | 10 | Synthetic voice detection acoustic artifact evidence |
| **Total Max** | **100** | Final score is clamped to `[0, 100]` |

### 2.2 Risk Level Thresholds

| Score Range | Category | Suggested System Response |
|---|---|---|
| **0 – 24** | **Low** | Standard precautions; no major risk indicators detected. |
| **25 – 49** | **Medium** | Moderate risk; recommend verifying through a saved number before acting. |
| **50 – 74** | **High** | High risk; warn user; independent verification strongly advised. |
| **75 – 100** | **Critical** | Critical risk; strong warning; verification required before taking action. |

---

## 3. Catalog of Scoring Rules

| Rule ID | Group | Points | Reason Code | Reason Text | Rationale & Owning Group |
|---|---|---|---|---|---|
| `rule_rel_match_saved` | relationship | 0 | `REL_NUMBER_MATCHES_SAVED_CONTACT` | Calling number matches your saved contact for the claimed identity. | Consistency only; not proof of caller identity (Rule P2). Owned by Relationship. |
| `rule_rel_unknown_claimed_trusted` | relationship | 20 | `REL_NUMBER_UNKNOWN_CLAIMED_TRUSTED` | Caller claims to be a trusted contact but is calling from an unrecognized number. | Major vector for family emergency / lost-phone impersonation scams. Owned by Relationship. |
| `rule_rel_match_other_contact` | relationship | 25 | `REL_NUMBER_MATCHES_OTHER_CONTACT` | Calling number matches a different contact than the identity claimed. | Severe mismatch indicating deceptive identity representation. Maxes out Relationship group. |
| `rule_rel_unknown_no_identity` | relationship | 10 | `REL_NUMBER_UNKNOWN_NO_IDENTITY` | Call received from an unknown number with no identified relationship. | Cold caller carrying baseline uncertainty. Owned by Relationship. |
| `rule_rel_insufficient_data` | relationship | 0 | `REL_INSUFFICIENT_CONTACT_DATA` | No trusted contacts saved to compare against. | Missing data adds 0 points (Rule P5). Logged to `missing_data`. |
| `rule_req_money_transfer` | request | 10 | `REQ_MONEY_TRANSFER` | Caller requested a money transfer or financial payment. | Direct financial risk. Owned by Request. |
| `rule_req_new_destination` | request | 10 | `REQ_NEW_DESTINATION` | Payment requested to a new or unfamiliar account destination. | Owned exclusively by Request to prevent double counting in Behavior. |
| `rule_req_unusual_amount` | request | 5 | `REQ_UNUSUAL_AMOUNT` | Requested amount is unusually large or irregular. | Higher exposure if baseline or default threshold exceeded. Owned by Request. |
| `rule_req_confidential_info` | request | 8 | `REQ_CONFIDENTIAL_INFO` | Caller requested sensitive personal documents or confidential data. | Identity credential harvesting. Owned by Request. |
| `rule_beh_urgency` | behavior | 8 | `BEH_URGENCY_LANGUAGE` | Urgent pressure language detected demanding immediate compliance. | Social engineering designed to suppress critical verification. Owned by Behavior. |
| `rule_beh_secrecy` | behavior | 8 | `BEH_SECRECY_LANGUAGE` | Caller insisted on secrecy or instructed you not to consult others. | Isolation tactic to prevent second opinions. Owned by Behavior. |
| `rule_beh_threatening` | behavior | 6 | `BEH_THREATENING_LANGUAGE` | Intimidating or threatening language detected. | Coercion tactic to induce panic. Owned by Behavior. |
| `rule_beh_unusual_time` | behavior | 3 | `BEH_UNUSUAL_TIME` | Interaction occurred at an unusual time outside typical contact hours. | Odd-hour contacts exploit low alertness. Owned by Behavior. |
| `rule_chan_unknown` | channel | 5 | `CHAN_UNKNOWN_FOR_CONTACT` | Channel used is not previously known or recorded for this contact. | Potential channel manipulation. Owned by Channel. |
| `rule_chan_sudden_change` | channel | 5 | `CHAN_SUDDEN_CHANGE` | Sudden switch away from the preferred communication channel. | Redirection away from established contact medium. Owned by Channel. |
| `rule_voice_spoof` | voice | 0–10 | `VOICE_SPOOF_SIGNAL` | Synthetic voice analysis detected anomalous acoustic artifacts. | Scaled evidence, not a definitive verdict (Rule P3). Max 10 pts. 0 if unanalyzed. |

---

## 4. Safety Overrides

| Override ID | Reason Code | Mandatory Warning | Trigger Condition | Consequence |
|---|---|---|---|---|
| `override_otp_request` | `OVERRIDE_OTP` | Yes | `Signals.otp_requested == True` | Risk Level forced to **Critical**, `mandatory_warning = True`, honest score preserved. |
| `override_password_pin_request` | `OVERRIDE_PIN_PASSWORD` | Yes | `Signals.password_pin_requested == True` | Risk Level forced to **Critical**, `mandatory_warning = True`, honest score preserved. |

### Persistence Rule (FR-SO-2)
When an interaction is reassessed (e.g. after a verification step in Phase 7), any mandatory warning from an OTP or password request **persists unconditionally**, ensuring the user is never told that sharing an OTP has become safe.

---

## 5. Tone and Language Standards

In compliance with Rule P4:
- The system **never** accuses a caller of being a criminal or committing fraud.
- Phrasing focuses purely on objective signals and verification guidance: *"This interaction shows elevated risk indicators,"* *"Caller claims to be a trusted contact from an unrecognized number,"* and *"Verify through an independent channel before taking action."*
