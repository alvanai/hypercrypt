# Design — Stack Health

## Overview

Add a pure `checkStack(stack)` module, a colocated test suite, a sample integrity test, and a HEALTH
section in the editor's STACK inspector. The feature reads the existing data model and script engine;
it does not change the player runtime, storage schema, or share format.

## Architecture

```mermaid
flowchart LR
    A[Editor STACK inspector] -->|RUN CHECK| B[checkStack]
    B --> C[validateStack]
    B --> D[parseScript]
    D --> E[Program AST]
    B --> F[go target walker]
    B --> G[warning rules]
    B --> H[HealthReport]
    H --> A
    I[samples.test.ts] --> B
```

## Files

| File | Change |
| --- | --- |
| `src/lib/health.ts` | New pure module with types and `checkStack`. |
| `src/lib/health.test.ts` | New unit tests for structural, script, navigation, and warning cases. |
| `src/data/samples.test.ts` | New sample integrity test. |
| `package.json` | Add `validate:stacks` script. |
| `src/components/Editor.tsx` | Import health types/function, add state + run handler, render HEALTH section. |
| `src/styles/editor.css` | Add `.health-*` styles and responsive behavior. |

Do not add a dependency. Use `parseScript`, `formatScriptError`, `validateStack`, and the existing
`Stack` / `Card` / `Part` types.

## Public interface

```ts
import type { Stack } from '../types'

export type HealthSeverity = 'error' | 'warning'

export interface HealthIssue {
  severity: HealthSeverity
  message: string
  cardId?: string
  cardName?: string
  partId?: string
  partName?: string
  line?: number
}

export interface HealthReport {
  issues: HealthIssue[]
  errors: number
  warnings: number
  checkedAt: string
}

export function checkStack(stack: Stack): HealthReport
```

`checkStack` must not mutate `stack`. Sort issues with errors before warnings, then by card order,
then by part order, then by line. This keeps the report stable and makes the UI predictable.

## Algorithm

1. Run `validateStack(stack)` and append each message as an error. If a message can be associated
   with a card or part, attach the context; otherwise leave it stack-level.
2. Build lookup tables: card id → card, lowercased card name → card, and the ordered card index.
3. For each card:
   - If `card.parts.length === 0`, append a warning.
   - If the card name duplicates an earlier card name, append a warning on the later card.
   - Parse `card.script` with `parseScript` when it is non-empty.
   - For each part, parse `part.script` when it is non-empty.
   - Parse failures become errors with `formatScriptError(error)` and the card/part context.
   - For each successful program, walk `topLevel` and every handler body with a recursive
     `collectGoTargets` helper. The helper must descend into `if.then` and `if.else`.
   - For each `{ kind: 'go', cardName }` where `cardName.kind === 'literal'` and the value is a
     string, check the value against the card-name and card-id lookups. A miss becomes an error
     like `"The Cellar" is not a card in this stack.` with the script owner and line.
   - Directional `go` statements have `cardName === null` and are skipped.
4. If `stack.blurb.trim()` is empty, append a warning.
5. A visible `button` part whose script is empty or whitespace-only appends a warning.
6. Count errors and warnings, sort, and return the report with `checkedAt: new Date().toISOString()`.

### Avoiding duplicate noise

`validateStack` already reports duplicate part names and out-of-bounds parts. Do not repeat those
messages in the warning rules. The health module's own warnings are only the five rules in
Requirement 5. If a structural message and a health warning describe the same condition, keep the
structural error and drop the warning.

### Go target matching

`go to card "Name"` is resolved by the player as a case-insensitive card-name match, then a card-id
match. Mirror that:

```ts
const byName = new Map(stack.cards.map((card) => [card.name.trim().toLowerCase(), card]))
const byId = new Map(stack.cards.map((card) => [card.id, card]))
const target = value.trim()
const found = byName.get(target.toLowerCase()) ?? byId.get(target)
```

If the target is a literal but empty, report an error. Non-literal expressions (for example
`go to card var "Destination"`) are skipped.

## Editor integration

Add near the other editor state:

```ts
const [health, setHealth] = useState<HealthReport | null>(null)

function runHealthCheck(): void {
  setHealth(checkStack(stackRef.current))
}

function focusHealthIssue(issue: HealthIssue): void {
  if (!issue.cardId) return
  setSelectedCardId(issue.cardId)
  setSelectedPartId(issue.partId ?? null)
  setTab(issue.partId ? 'part' : 'card')
}
```

Render the section in the `tab === 'stack'` branch, between DISTRIBUTION and DANGER:

```tsx
<section className="prop-group health-group">
  <h3>HEALTH</h3>
  <p className="prop-hint">Check structure, scripts, and navigation before you share.</p>
  <button type="button" className="btn btn--small btn--wide" onClick={runHealthCheck}>
    RUN CHECK
  </button>
  {health ? (
    <div className="health-report">
      <p className={`health-summary ${health.errors > 0 ? 'is-bad' : 'is-good'}`}>
        {health.errors} errors · {health.warnings} warnings
      </p>
      {health.issues.length === 0 ? (
        <p className="health-empty">No issues found. This haunting is ready.</p>
      ) : (
        <ul className="health-list">
          {health.issues.map((issue, index) => (
            <li key={`${issue.severity}-${index}`}>
              <button
                type="button"
                className={`health-issue is-${issue.severity}`}
                onClick={() => focusHealthIssue(issue)}
                disabled={!issue.cardId}
              >
                <span className="health-severity">{issue.severity === 'error' ? 'ERR' : 'WARN'}</span>
                <span>{issue.message}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  ) : null}
</section>
```

The exact markup may vary, but it must preserve the acceptance criteria. The run handler must read
`stackRef.current` so it sees the latest edit even before React commits.

## Styling

- Reuse `.prop-group`, `.prop-hint`, `.btn`, and the inspector type scale.
- `.health-summary` is a compact status line. `.is-good` uses the existing success tone;
  `.is-bad` uses the danger tone.
- `.health-list` is an unbulleted list with a 1px top border between items.
- `.health-issue` is a full-width text button with a small uppercase severity tag. Errors use the
  danger colour; warnings use the muted ink.
- Disabled issues (stack-level problems) keep readable contrast and `cursor: default`.
- At mobile widths the issue text wraps; the severity tag stays aligned to the first line.
- No rounded corners, gradients, or shadows beyond the existing hard offset style.

## Tests

`src/lib/health.test.ts`:

1. A clean two-card stack returns zero issues.
2. `validateStack` messages appear as errors (for example a part outside the canvas).
3. A card script with `go to card "Missing"` produces an error naming the missing card.
4. A `go` target inside an `if` branch is checked.
5. `go next` does not produce a target error.
6. A part script with invalid syntax produces an error with the part name and line.
7. A visible button with an empty script produces a warning.
8. An empty blurb produces a warning.
9. `checkStack` does not mutate the input stack (compare a deep clone).
10. Errors sort before warnings.

`src/data/samples.test.ts`:

1. Every sample normalizes successfully.
2. Every sample has zero health errors.
3. The Hollow House has 7 cards; The Locked Door has 2 cards.
4. The sample titles are stable.

Use small fixtures built with the existing `createPart` / `createCard` helpers where possible.

## Error handling

- `checkStack` must never throw for malformed-but-typed data. `validateStack` already handles the
  typed model; if a script parser throws something other than `ScriptSyntaxError`, let it bubble in
  tests but catch it in the UI? Prefer not to catch: the parser only throws `ScriptSyntaxError` for
  syntax. Keep the module honest.
- The editor's run handler is synchronous and cheap for the stack sizes HyperCrypt supports
  (dozens of cards, <100 parts per card). No loading state is needed.

## Non-goals

- Auto-fixing scripts or stack structure.
- Blocking share/play when errors exist.
- A background linter that runs on every keystroke.
- Checking non-literal `go` targets.
- A new route or panel outside the STACK inspector.

## Risks

- **Double-reporting structural issues.** Mitigate by keeping health warnings narrow and testing a
  stack with duplicate names.
- **Stale health report after edits.** The report is a snapshot. Label it with `checkedAt` only if
  the UI has room; otherwise the RUN CHECK button makes the snapshot nature clear. Do not
  auto-update the report during editing.
- **Editor regressions.** The panel is additive. Keep the existing tab layout and only add one
  section; run `npm run verify` and the manual playtest.
