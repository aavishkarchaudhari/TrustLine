# Transcript Analysis & Pattern Documentation

## AI Voice-Cloning Fraud Trust System (PS 05)

| Field | Value |
|---|---|
| Document status | Approved v1.0 |
| Date | 13 October 2026 |
| Target Modules | `backend/app/core/analysis/` & `backend/config/patterns.yaml` |
| Companion Documents | `PRD.md` (FR-RQ-1..4, FR-BH-1..4), `Architecture.md` |

---

## 1. Overview

The analysis package converts raw call transcripts and contextual metadata into structured, verifiable signals. In accordance with **Rule P8**, the system never hallucinates or invents values: ambiguous monetary requests are marked `uncertain`, and qualitative intents are never converted into arbitrary numbers.

---

## 2. Request Analyzer Capabilities

### 2.1 Pattern Categories

| Category | Regex & Keywords | Examples | Treatment |
|---|---|---|---|
| **Money Transfer** | `send/transfer/pay/gpay/phonepe/upi/bhejo` | "Please send ₹25,000 on GPay right now." | Sets `money_transfer = True` |
| **New Destination** | `new account/different upi/naya number` | "Don't send to my old account, send to this new UPI ID." | Sets `new_destination = True` |
| **OTP Request** | `otp/verification code/6 digit code/batao` | "Share the 6-digit OTP you just received." | Triggers Critical Safety Override |
| **Password / PIN** | `atm pin/upi pin/netbanking password` | "Tell me your ATM PIN to verify." | Triggers Critical Safety Override |
| **Confidential Info**| `aadhaar/pan card/card number/cvv` | "Please provide your PAN card and CVV number." | Sets `confidential_info = True` |
| **Urgency** | `immediately/right now/urgent/jaldi/5 mins` | "Do it within 5 minutes or account will be suspended."| Sets `urgency_detected = True` |
| **Secrecy** | `don't tell anyone/keep secret/kisi ko mat batana`| "Keep this confidential, do not tell your family." | Sets `secrecy_detected = True` |
| **Threatening** | `police/cbi/arrest/warrant/court/jail` | "Police will arrest you if you do not comply." | Sets `threatening_language = True` |

### 2.2 Local Negation Handling

To eliminate false alarms, the analyzer scans preceding tokens within a sliding 4-word window. If negation terms appear (e.g. `not`, `don't`, `never`, `nahi`, `mat`), the signal is suppressed:
- ✅ *"I am NOT asking for your OTP"* ➔ `otp_request = False`
- ✅ *"Do not transfer money right now"* ➔ `money_transfer = False`
- ✅ *"No need to hurry, take your time"* ➔ `urgency = False`

---

## 3. Amount Parser Specifications

The amount parser extracts Indian Rupee (INR) amounts into structured float numbers:
- **Currency Symbols:** `₹25,000`, `Rs. 5000`, `INR 10,000`
- **Shorthand Notations:** `25k` (25,000), `1.5 lakh` (150,000), `2 cr` (20,000,000)
- **English Words:** `twenty five thousand rupees`, `fifty thousand`
- **Hinglish Words:** `pachis hazaar`, `ek lakh`, `dus hazaar`
- **Ambiguous Formulations:** *"send some money"*, *"a few thousand"*, *"thoda paisa"*
  - Result: `value_inr = None`, `is_uncertain = True`, `confidence = 0.3`. No arbitrary numbers guessed.

---

## 4. Behavior Analyzer & Provenance

In accordance with **Rule P9 (FR-BH-2, FR-BH-3)**:
- **Unusual Time:** Evaluates if a call occurs during late-night hours (23:00 to 06:00). Labeled explicitly with `provenance: "default_rule"`. The system **never** claims to have learned a user's habits unless a consented baseline exists.
- **Unusual Amount:** Flags amounts exceeding ₹50,000 as `unusual_amount`, labeled `provenance: "default_rule"`.
- **Limitation Notice:** The UI and engine state clearly that unusual timing or high amounts are risk signals, not proof of fraud.

---

## 5. Documented Limitations

1. **Language Scope:** The rule-based analyzer currently covers English and common Romanized Hindi (Hinglish). Non-Romanized scripts (Devanagari, Tamil, etc.) require upstream transliteration.
2. **Context Scope:** Irony or complex sarcasm cannot be reliably determined by regex patterns; manual independent verification remains mandatory.
