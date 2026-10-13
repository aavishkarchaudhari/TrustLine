# TrustLine page inventory

## Audit status

**Last audited:** 14 October 2026  
**Implementation status:** no UI changes made in this audit.

| Route | Source | Access | Purpose | Existing states | Priority | Status |
|---|---|---|---|---|---|---|
| `/` | `frontend/src/pages/LandingPage.tsx` | Public | Product overview and interactive risk-scenario simulator. | Auth-aware CTA; three selectable scenarios; critical-warning and low-risk presentations. | 2 | Audit complete; redesign pending approval. |
| `/login` | `frontend/src/pages/LoginPage.tsx` | Public | Sign-in and account registration. | Login/register tabs; submit loading; API error. | 3 | Audit complete; redesign pending approval. |
| `/dashboard` | `frontend/src/pages/DashboardPage.tsx` | Protected | Operational overview, risk summary, recent assessment history, and safety protocol. | Initial loading; data-driven empty/loading/list states; degraded health display. | 4 | Audit complete; redesign pending approval. |
| `/assessments/new` | `frontend/src/pages/NewAssessmentPage.tsx` | Protected | Submit transcript or audio for risk analysis. | Transcript/audio modes; contact selection; consent; validation and submit errors. | 1 | Implemented; browser-based responsive QA blocked by local-page permission. |
| `/assessments/:id` | `frontend/src/pages/AssessmentResultPage.tsx` | Protected | Explain results, model output, uncertainty, action guidance, deletion, and verification. | Loading; not found; mandatory warning; unavailable external-model states; local verification fallback. | 1 | Audit complete; redesign pending approval. |
| `/contacts` | `frontend/src/pages/ContactsPage.tsx` | Protected | Manage a trusted-contact registry. | Loading; request error; empty; add/edit form; delete confirmation. | 3 | Audit complete; redesign pending approval. |

## Shared components

| Component | Responsibility | Used by / notes |
|---|---|---|
| `Navbar` | Authenticated navigation, mobile menu, logout, quick assessment CTA. | Protected pages. |
| `ProtectedRoute` | Redirects when no token is stored. | All authenticated routes. |
| `RiskBadge`, `RiskScoreGauge` | Semantic presentation of score and severity. | Landing, dashboard, assessment result. |
| `MandatoryWarningBanner` | Prominent OTP/PIN/funds warning. | Assessment result. |
| `ReasonList`, `RecommendedAction`, `UncertaintyPanel`, `LimitationNotice` | Explainability and caveats. | Assessment result. |
| `VerificationSteps` | Out-of-band verification workflow. | Assessment result. |
| `ConsentCheckbox` | Transcript retention consent. | New assessment. |

## Current experience observations

- The current UI is already light mode and responsive via Tailwind breakpoints, but individual pages use many locally repeated utility strings rather than a compact shared component layer.
- Visual language is not yet unified: gradients, ambient blurred decoration, very rounded cards, pulse animation, and small all-caps labels recur inconsistently.
- Several user-facing emoji characters appear in the simulator, sample buttons, and report. They conflict with the requested premium product direction and are candidates for replacement in a later, approved page implementation.
- The landing page claims “100% Heuristic Accuracy.” That assertion should be reviewed with the product owner before a redesign preserves, changes, or removes it.

## Functional issues to preserve and resolve separately

- `frontend/src/api/assessments.ts` posts verification outcomes to `POST /api/assessments/{id}/verification`, but `backend/app/api/routes_assessments.py` does not expose that route. The result page catches the failure and creates a local simulation, so verification persistence/reassessment is not available from the supplied backend.
- `POST /api/contacts/check-identity` is declared after `GET /api/contacts/{contact_id}`. Because routing order may cause `check-identity` to be interpreted as a contact id, this endpoint should be verified before relying on it in a UI flow.
- The frontend imports a legacy `App.tsx` health-status component, but `main.tsx` renders the router instead. It is not a routed experience and should not guide visual decisions without product direction.
