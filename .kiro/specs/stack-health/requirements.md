# Requirements — Stack Health

## Introduction

HyperCrypt stacks can break in ways the editor only discovers at play time: a script that does not
parse, a `go` target that names a card that no longer exists, a button with no handler, or a sample
stack that drifts after a refactor. This spec adds a deterministic health check that authors can run
from the editor and that the test suite can run against the bundled samples.

This is the active post-MVP spec for the Kiro implementation pass. The core app is already built and
verified; this feature is additive and must not regress the existing player or editor.

## Requirement 1 — Health report

**User story:** As an author, I want one health report for my stack so I can see every problem before I
share it.

**Acceptance criteria:**

1. WHEN `checkStack(stack)` is called THEN it SHALL return an object with `issues`, `errors`,
   `warnings`, and `checkedAt`.
2. Each issue SHALL have a `severity` of `error` or `warning`, a human-readable `message`, and
   optional `cardId`, `cardName`, `partId`, `partName`, and `line` fields.
3. `errors` and `warnings` SHALL equal the number of issues with that severity.
4. `checkStack` SHALL be pure and SHALL NOT mutate the stack.
5. A clean stack SHALL return an empty `issues` array.
6. `checkedAt` SHALL be an ISO timestamp; tests SHALL assert its shape, not its exact value.

## Requirement 2 — Structural validation

**User story:** As an author, I want structural problems reported in the same place as script problems.

**Acceptance criteria:**

1. WHEN the stack has a structural problem THEN the report SHALL include every message returned by
   `validateStack(stack)`.
2. Structural problems SHALL be errors.
3. The report SHALL remain useful when the start card is missing, a card has duplicate part names,
   or a part sits outside the 512×342 canvas.

## Requirement 3 — Script parsing

**User story:** As an author, I want to know exactly which card or part has a broken script.

**Acceptance criteria:**

1. WHEN a card script or part script is non-empty THEN it SHALL be parsed with `parseScript`.
2. IF parsing fails THEN the report SHALL include an error naming the card and, for a part, the part.
3. The parse error message SHALL include the line and column from `formatScriptError`.
4. Empty or whitespace-only scripts SHALL NOT produce parse errors.
5. Parsing SHALL use the same engine as the player; no second grammar or regex parser.

## Requirement 4 — Navigation targets

**User story:** As an author, I want dead `go` targets caught before a player hits them.

**Acceptance criteria:**

1. The checker SHALL walk every `go` statement in card and part programs, including statements
   nested in `if` / `else` branches.
2. IF a `go` target is a literal string that matches neither a card name (case-insensitive) nor a
   card id THEN the report SHALL include an error.
3. If the target matches a card name or id, no target issue SHALL be produced.
4. Directional navigation (`next`, `prev`, `first`, `last`) SHALL NOT produce target errors.
5. A non-literal target expression SHALL be skipped because it cannot be checked statically.

## Requirement 5 — Warnings

**User story:** As an author, I want quiet advice about things that are playable but unfinished.

**Acceptance criteria:**

1. A visible button with an empty or whitespace-only script SHALL produce a warning.
2. A card with no parts SHALL produce a warning.
3. Duplicate card names (case-insensitive) SHALL produce a warning on the later card.
4. An empty stack blurb SHALL produce a warning.
5. Warnings SHALL NOT block sharing or playing and SHALL be visually distinct from errors.

## Requirement 6 — Editor panel

**User story:** As an author, I want to run the check without leaving the stack inspector.

**Acceptance criteria:**

1. The STACK inspector SHALL include a HEALTH section.
2. The section SHALL contain a RUN CHECK button.
3. After a check, it SHALL show `N errors · M warnings` and a list of issues with errors first.
4. Each issue SHALL show a severity marker, its message, and its card/part context.
5. An issue with a card id SHALL be clickable and select that card in the editor; a part issue SHALL
   also select the part and switch to the PART inspector.
6. Running a check SHALL NOT modify the stack, push undo history, or trigger autosave.
7. A clean report SHALL show a friendly empty state.
8. The panel SHALL use the existing `.prop-group`, `.btn`, and inspector visual language.

## Requirement 7 — Sample integrity

**User story:** As a maintainer, I want the bundled stories checked automatically.

**Acceptance criteria:**

1. Add `src/data/samples.test.ts` that normalizes every sample, asserts `checkStack` reports zero
   errors, and asserts the expected title/card count for The Hollow House and The Locked Door.
2. Add `npm run validate:stacks` that runs the sample test.
3. The test SHALL fail if a sample gains a parse error, a missing `go` target, or a structural error.

## Requirement 8 — Quality gates

**User story:** As a maintainer, I want the change to be releasable.

**Acceptance criteria:**

1. `npm run verify` SHALL pass, including the existing 18 engine tests and the new health tests.
2. `npm run build` SHALL pass.
3. The editor SHALL remain usable at 1440px and 390px with no horizontal overflow.
4. The health panel SHALL follow the 1-bit visual language and remain keyboard reachable.
5. The existing play/share/import flows SHALL still work after the change.

## Glossary

- **Health report:** A snapshot of structural, script, and navigation problems in a stack.
- **Issue:** One error or warning in a health report.
- **Literal target:** A `go to card "Name"` target whose value is known at parse time.
- **Clean stack:** A stack with zero health issues.
