# TrustLine UI/UX master record

## Status

**Phase:** 2 — design system proposed. No product UI has been changed.

## Current implementation

- **Frontend:** React 18, TypeScript, Vite, React Router, Tailwind CSS, TanStack Query, and Recharts.
- **Visual baseline:** light Slate/Blue UI with `Inter` and `JetBrains Mono`, CSS variables in `frontend/src/index.css`, plus Tailwind extensions in `frontend/tailwind.config.ts`.
- **Shared UI:** `Navbar`, risk score and risk badge components, warnings, consent, uncertainty, recommendations, and independent-verification components.
- **Existing patterns:** 2xl rounded cards, blue-to-indigo gradients, inline SVG icons, light shadows, skeleton loading, and risk-state colors.

## Audit constraints to retain

- Risk is an explainable 0–100 score, not a fraud probability.
- Critical/mandatory warnings cannot depend on color alone; they must retain clear language and iconography.
- The product must not accuse a caller of criminal activity.
- Raw audio is not stored by default; transcript storage is opt-in.
- The implementation must remain usable when remote voice/content analysis is unavailable.

## UI UX Pro Max availability exception

On 14 October 2026, the active Codex skill catalog, local skill directory, plugin configuration/cache, and plugin search were checked for UI UX Pro Max instructions, scripts, and design-system assets. No matching package or `SKILL.md` was discoverable. At the product owner's explicit direction, the following Phase 2 proposal was produced from the existing product constraints and requested visual direction. If UI UX Pro Max is later exposed, its guidance should be reconciled before implementation proceeds.

## Design direction

TrustLine should feel like a calm, precise safety tool—not a flashy AI demo. Its light-mode system uses cool white surfaces, a restrained blue action color, dark navy typography, and a narrow set of semantic risk colors. Information hierarchy, explanation, and safe next actions take precedence over decoration.

## Foundation tokens

### Color

| Token | Value | Use |
|---|---:|---|
| `canvas` | `#F6F8FB` | App background |
| `surface` | `#FFFFFF` | Primary cards and forms |
| `surface-subtle` | `#F1F5F9` | Secondary grouping and hover |
| `border` | `#D9E2EC` | Default boundaries |
| `border-strong` | `#B8C7D9` | Active or emphasized boundaries |
| `ink` | `#102A43` | Headings and high-emphasis text |
| `text` | `#334E68` | Body copy |
| `text-muted` | `#627D98` | Secondary information |
| `brand` | `#1976D2` | Primary actions and focus |
| `brand-strong` | `#125AA0` | Pressed/hover primary action |
| `brand-soft` | `#EAF4FE` | Informational emphasis |
| `success` | `#16794A` | Low-risk and completed state |
| `warning` | `#A15C00` | Medium-risk / caution state |
| `danger` | `#B42318` | High-risk, critical, destructive state |

All semantic states need text, icon, and label support. Risk colors are never used as the only status indicator.

### Typography

- **Interface and editorial text:** `Instrument Sans` (400, 500, 600, 700). Its measured, contemporary forms support a security product without looking like a generic dashboard.
- **Scores, identifiers, timestamps, and technical model output:** `IBM Plex Mono` (400, 500, 600).
- **Type scale:** 12 / 14 / 16 / 20 / 24 / 32 / 40 / 48 px. Use 16 px as the minimum normal body and control text size; reserve 12 px for quiet metadata only.
- **Line-height:** 1.5 for body, 1.25 for headings, 1.4 for compact labels.

### Layout, shape, and elevation

- Use a four-point spacing scale: 4, 8, 12, 16, 24, 32, 48, 64.
- App content width: 1200 px maximum; focused intake/report content: 880–960 px maximum.
- Cards: 12 px radius by default; 16 px only for major page-level surfaces. Avoid 24–32 px rounded containers.
- Borders are the primary separation tool. Shadows are subtle (`0 1px 2px rgb(16 42 67 / 8%)`) and reserved for raised overlays or hover elevation.
- Remove decorative gradients and glass effects from standard surfaces. A single low-contrast blue wash is permitted in a public-page hero when it supports hierarchy.

## Components and interaction rules

| Component | Proposed behavior |
|---|---|
| Primary button | Solid `brand`; 44 px minimum height; hover darkens one step and lifts no more than 1 px. |
| Secondary button | White/subtle surface, `border-strong`, dark text; no gradient. |
| Destructive button | Explicit `danger` treatment with confirmation for irreversible actions. |
| Inputs | 44 px minimum height; persistent labels; concise helper/error text; clear `:focus-visible` ring in `brand`. |
| Navigation | Compact desktop nav plus accessible mobile disclosure; active state uses an indicator and text weight, not a filled pill alone. |
| Cards | Named groupings only—no card-within-card nesting unless needed to isolate a safety decision. |
| Tables/lists | Prefer responsive stacked list rows below tablet width; retain sort/action affordances and keyboard targets. |
| Alerts | Use ARIA alert semantics for urgent system feedback; keep mandatory-security warning actionable and visible before detailed analysis. |
| Empty/error/loading | Every data region needs purpose-specific copy, a safe recovery action where possible, and non-layout-shifting skeleton/loading UI. |

## Motion and accessibility

- Use 160–220 ms opacity/color/transform transitions. Scroll reveals are limited to public marketing content and must not hide critical content.
- Do not pulse critical badges indefinitely. Use one entrance emphasis, then a stable high-contrast state.
- Honor `prefers-reduced-motion` by removing nonessential movement and smooth scrolling.
- Maintain visible keyboard focus, semantic landmarks, labels, logical heading hierarchy, and target sizes of at least 44 × 44 px for touch controls.
- Minimum contrast: 4.5:1 for normal text; 3:1 for large text and UI boundaries. Validate new colors in implementation.

## Product-content rules

- Say “risk indicators,” “signals,” and “recommended next step”—never state or imply certainty that a caller is a criminal.
- Separate model diagnostics from the primary safety decision. Technical output is secondary and collapsible when appropriate.
- Put the out-of-band verification action above fold for medium, high, and critical risk.
- Preserve consent clarity and raw-audio retention guarantees near submission controls.
- Keep operational pages concise: show the decision, the minimum evidence needed, and the next action; move optional explanation behind progressive disclosure or omit it when it does not change the immediate task.

- Brand palette and semantic tokens
- Typography pairing and type scale
- Spacing, elevation, radii, and motion tokens
- Component specifications and accessibility rules
- Responsive behavior and page implementation order
