# New assessment — implementation note

## Status

Implemented on 14 October 2026. Validation for this revision is recorded below.

## Goal

Help a person safely submit the details of a suspicious interaction with minimal cognitive load and unambiguous privacy consent.

## Proposed layout

1. Compact header with a single purpose statement; sample scenarios are excluded from the operational intake.
2. A two-option evidence selector (transcript or audio) with only the format guidance needed to proceed.
3. Two surfaces: evidence, then caller context and transcript storage consent.
4. A concise independent-verification reminder beside submission—not a decorative hero.
5. Inline validation and a clear progress state while analysis runs.

## Design rationale

The page prioritizes getting a potentially time-sensitive interaction into assessment without presenting an analyst-style worksheet. Supporting detail is available where it improves the result, but no field competes with the evidence itself. Transcript storage stays opt-in and is explained in one short, plain-language choice. The light canvas, crisp borders, restrained blue action color, and absence of decorative treatment keep the page composed during a stressful moment.

## Responsive behavior

- One column through tablet width; avoid side-by-side form fields below 768 px.
- Keep the submit action full-width on mobile and sticky only if it does not obscure consent or validation feedback.
- File upload must support keyboard selection and display name, size, removal, and format guidance.

## Acceptance focus

Implemented: semantic labels, visible focus states, an accessible mode selector, alert semantics, consent clarity, client-side audio-size validation, selected-file removal, and API-error recovery feedback. The transcript and audio payloads, route, authentication behavior, and contact lookup remain unchanged.

## Completed checks

- `npm run typecheck` — passed.
- `npm test` — passed: 2 files, 8 tests. React Router emitted its existing v7 future-flag warnings.
- `npm run build` — passed.
- `git diff --check` — passed.

## Remaining blocker

Visual QA at 375, 768, 1280, and 1440 px is blocked. The browser denied access to the local development URL, and that refusal was respected; no alternative browser-control route was attempted. This page should be visually reviewed at those widths before it is treated as fully signed off.
