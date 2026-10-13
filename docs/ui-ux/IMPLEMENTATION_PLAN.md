# TrustLine UI/UX implementation plan

## Status: Phase 2 proposal complete; no page implementation has started

The proposed design system is in `MASTER.md`. The order below follows the safety-critical user journey and shares components only when the active page genuinely needs them.

## Completion gates

1. The owner approves this design system and roadmap.
2. Only the next page in the roadmap is implemented, with the shared components strictly required by that page.
3. The page is checked at mobile, tablet, and desktop widths; functionality and accessibility are verified.
4. The corresponding page note and inventory status are updated, then work pauses for approval before the next page.

## Ordered roadmap

| Order | Page | Why now | Scope boundary |
|---:|---|---|---|
| 1 | `/assessments/new` — New assessment | It is the primary safety-critical intake flow and establishes field, consent, file-upload, validation, and button patterns. | Revised with concise operational content; typecheck, tests, build, and diff validation pass. Visual QA remains blocked by local-page browser permission. |
| 2 | `/assessments/:id` — Assessment report | Completes the core workflow with clear risk interpretation and an out-of-band action path. | Keep backend verification mismatch visible; do not alter APIs without separate approval. |
| 3 | `/dashboard` — Dashboard | Applies data-summary, empty-state, and assessment-list patterns after the core flow is stable. | Do not add analytics or backend endpoints. |
| 4 | `/contacts` — Trusted contacts | Builds on the established form and list system for trust-registry management. | Preserve contact CRUD contract. |
| 5 | `/login` — Authentication | Applies the focused form system to the entry flow. | Preserve login/register behavior and tests. |
| 6 | `/` — Landing | Last because it can reuse the approved visual language without constraining operational UX. | Review accuracy claims with the owner before publishing copy. |

## Known work that affects the future plan

- Result-page verification has a frontend/backend endpoint mismatch.
- Identity-check route ordering should be verified.
- The public claim of “100% Heuristic Accuracy” needs an owner decision.
- No new dependencies should be introduced unless an approved page requires one.

## Current progress

| Phase | Scope | Status |
|---|---|---|
| 1 | Repository and UI audit | Complete |
| 2 | Design system and ordered roadmap | Complete; owner approval required before Phase 3 |
| 3 | First approved page (`/assessments/new`) | Implemented |
| 4 | Validate, document, pause | Code validation complete; visual responsive validation blocked by local-page browser permission |
