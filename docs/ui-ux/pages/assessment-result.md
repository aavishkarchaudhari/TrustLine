# Assessment result — Phase 2 design note

## Goal

Convert a risk assessment into a calm, concrete, independent verification action without overstating what the model knows.

## Proposed layout

1. Mandatory warning and immediate next step first for elevated risk.
2. Score, level, and a plain-language 0–100 range guide in one composed summary—not competing cards. The guide labels the current band and explains the appropriate verification action without suggesting that the score proves identity or fraud.
3. Recommended action and independent-verification checklist as the dominant action area.
4. Explainable signals, uncertainty, and limitations below the action area.
5. Voice/Laya diagnostics in a collapsed, visually secondary disclosure intended for technical review.

## Constraints

- Preserve all model-offline/error states.
- Do not portray model scores as calibrated probabilities.
- The existing verification endpoint mismatch remains an implementation dependency; no API change is included in page polish.

## Implementation note — 14 October 2026

Added a user-facing score guide directly beneath the immediate recommended action. It translates 0–100 into four clear bands and keeps the current score visible while stating that it represents risk indicators, not a conclusive identity or fraud finding. Technical voice and language outputs now begin collapsed so they no longer compete with the safety decision.

## Verification — 14 October 2026

- `npm run typecheck` — passed.
- `npm test` — passed: 2 files, 8 tests. Existing React Router v7 future-flag warnings remain.
- `npm run build` — passed.
- `git diff --check` — passed.
- Visual QA remains blocked by the previously denied local-browser permission; no workaround was attempted.
