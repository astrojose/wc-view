# wc-view: Floating Bar Interaction Spec

## Context

- The floating bottom bar is the focused review surface; it replaces a persistent chat sidebar.
- Feedback submission must hand work to a connected agent bridge without requiring a second terminal or chat prompt.

## Requirements

- Users select text or elements and attach inline notes with robust layered anchors.
- The composer displays active note badges and an optional prompt.
- **Atomic batch submission** writes the prompt and all accumulated notes as one server-scoped `FeedbackBatch`; notes are not persisted separately before submission.
- The browser supplies only the batch idempotency key, prompt, and notes. The server derives workspace, session, and canonical target identity.
- After submission, the floating bar shows the latest batch state: `queued`, `claimed`, `working`, `response_ready`, `applied`, `awaiting_acceptance`, `resolved`, `failed`, or `orphaned`.
- The browser streams the latest target-scoped agent result over SSE and keeps a lightweight affordance to recover prior target-scoped batch results.
- The composer remains non-modal. It never traps focus.
- HTML artifacts have an explicit **Interact / Annotate** selector, visible even when the panel is collapsed. Interact is the initial mode and preserves native controls and semantics. Annotate highlights and selects an element while intercepting its pointer and keyboard activation; Tab still navigates. Markdown retains its existing block-review behavior.
- HTML annotation editors mount in the review surface outside the artifact's native controls. Switching modes does not submit feedback or change panel visibility. Live refresh preserves the current interaction mode.
- The bottom panel collapses into a bottom-center **Review** button showing the draft note count and any agent response or acceptance needing attention. Expanding it restores the existing controls and focuses the instruction field; collapsing it returns focus to the Review button.
- Collapsing preserves the current instruction, notes, and open note queue. Attaching notes and receiving agent updates never expand the panel automatically. Annotation popovers work independently.
- An annotation whose quote cannot resolve is `orphaned`; it is never silently rebound.

## Decisions

- Target policy is visible before first submission:
  - `scratch`: the connected adapter may apply the result automatically.
  - `protected`: the adapter must return a proposed result awaiting explicit acceptance.
- A batch submission immediately clears the local composer only after the server confirms durable persistence.
- Failure leaves the submitted batch visible with a retryable result state; it does not recreate unanchored local notes.
- Markdown starts expanded and HTML starts collapsed. Explicit toggle choices are remembered separately for each format in browser local storage; live updates preserve the active format and preference. If storage is unavailable, preferences last for the current page session.

## Contracts

- Anchor tiers are defined in `docs/design/data/feedback-schema.md`.
- Visual feedback, focus behavior, and aria-live announcements are defined in `docs/design/product/ux-design-system.md`.
- System-level flow: `docs/design/architecture/wc-view-system-flow.md`.

## Acceptance Criteria

- A single submit creates one durable batch containing every displayed note, the prompt, and server-derived workspace/session/target provenance.
- Two clients viewing different files in one served tree cannot change each other's batch target.
- Submitting feedback shows a browser-visible state update without another user prompt.
- `scratch` and `protected` policy is visible before submission.
- A protected target has no automatic mutation path in the UI contract.
- Both panel controls are keyboard accessible, expose `aria-expanded` and `aria-controls`, and remove collapsed controls from keyboard navigation. Draft content survives collapse/expand; format preferences survive reload when browser storage is available.
