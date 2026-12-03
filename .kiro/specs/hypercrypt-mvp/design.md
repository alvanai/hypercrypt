# Design — HyperCrypt MVP (as-built)

## System context

HyperCrypt is a static React application. There is no server, account, database, or runtime API. A
stack is a JSON document; the editor mutates it in memory, autosaves it to `localStorage`, and the
share flow compresses it into the URL fragment. GitHub Pages serves the built assets.

```mermaid
flowchart TB
    URL[Hash URL] --> ROUTE[parseRoute]
    ROUTE --> APP[App]
    APP --> LIB[Library]
    APP --> PLAY[Player]
    APP --> EDIT[Editor]
    LIB --> STORE[(localStorage)]
    EDIT --> STORE
    EDIT --> SHARE[ShareDialog]
    SHARE --> LZ[lz-string]
    LZ --> URL
    PLAY --> ENGINE[HyperTalk engine]
    EDIT --> ENGINE
    PLAY --> CANVAS[512×342 CardScreen]
    EDIT --> CANVAS
    SAMPLES[samples.ts] --> STORE
```

## Data model

`src/types.ts` defines the schema:

- **Stack:** `schemaVersion: 1`, id, title, author, blurb, palette (`midnight` / `bone`),
  `startCardId`, ordered `cards`, `createdAt`, `updatedAt`.
- **Card:** id, name, `background`, ordered `parts`, `script`.
- **Part:** id, type (`button` / `field` / `text` / `rect` / `art`), name, x, y, w, h, text, script,
  visible, locked, and a `PartStyle`.
- **PartStyle:** font (`display` / `mono`), fontSize, align, bold, invert, border.

The canvas constants are `CANVAS_WIDTH = 512` and `CANVAS_HEIGHT = 342`. All geometry is in these
logical pixels; scaling happens only at the frame level.

## Routing

`src/lib/share.ts` owns a discriminated `Route` union and pure `parseRoute()` / `navigate()` helpers.

| Hash | Route | Surface |
| --- | --- | --- |
| `#/` or empty | `library` | Library |
| `#/play/<id>` | `play` | Player for a local stack |
| `#/edit/<id>` | `edit` | Editor for a local stack |
| `#/s/<data>` | `share` | Shared player decoded from the URL |
| anything else | `library` or lost page | Fallback |

The app listens to `hashchange`; GitHub Pages needs no rewrite rule. Unknown local ids render a
“This haunting has vanished” page with a link home and a new-stack action.

## Storage

`src/lib/storage.ts`:

- `readStacks()` reads `hypercrypt.library.v1`, parses it, maps every item through
  `normalizeStack`, and drops invalid entries. Any exception returns `[]`.
- `writeStacks()` catches quota/security errors and returns a boolean.
- `ensureSeeded(samples)` seeds only when the key is absent, so an intentionally emptied library
  stays empty and can be restored explicitly.
- `saveStack()`, `removeStack()`, `importStack()`, `downloadStack()`, and `restoreSamples()` are the
  library operations.
- Imported/shared stacks are cloned with fresh ids via `cloneAsNew()` so they never overwrite an
  existing story.

## Normalization and validation

`src/lib/validate.ts` is the trust boundary for all untrusted JSON (localStorage, import, share
link). `normalizeStack(raw)`:

- Rejects non-objects and unsupported schema versions.
- Requires at least one card.
- Coerces/normalizes ids, names, geometry, styles, backgrounds, and palette.
- Ensures unique card ids and part ids; deduplicates part names by suffixing.
- Falls back to the first card when the start card is missing.
- Returns `{ stack, error }`.

`validateStack(stack)` reports structural problems for typed stacks: missing start card, duplicate
ids/names, empty names, too many parts, out-of-bounds parts, and too-small parts. It is used by the
health check and can be used by future save gates.

## Editor state

`Editor` receives a cloned stack and keeps:

- `stack` in React state plus `stackRef` for synchronous reads.
- `selectedCardId`, `selectedPartId`, and inspector `tab`.
- Bounded `undoStack` / `redoStack` arrays.
- `dirty` and a 500ms autosave timer.

`edit(mutator, history = true)` clones the current stack, applies the mutation, updates `stackRef`
and React state, and pushes history. Drag/resize gestures capture a `before` snapshot and push one
history entry at gesture end, not on every pointer move. Playtest passes a snapshot into `Player`
inside a dialog; the editor stack is not mutated by play.

## HyperTalk engine

```mermaid
flowchart LR
    S[Source] --> T[tokenize]
    T --> P[parseScript]
    P --> AST[Program]
    AST --> X[executeScript]
    X --> SVC[ScriptServices]
    SVC --> UI[fields, vars, visibility, go, answer, play]
```

- Tokenizer: strings, numbers, identifiers, punctuation, line/column tracking.
- Parser: handlers, statements, expression precedence, `if` blocks, `ScriptSyntaxError`.
- Interpreter: executes a named handler (or top-level statements), resolves fields/vars/parts by
  name case-insensitively, and reports runtime errors through `ExecutionResult`.
- `getParsedProgram()` caches parses by source text; `describeScript()` derives handler metadata for
  the editor badge.
- `ScriptServices` is the only side-effect surface: get/set field, get/set var, set part visibility,
  go, answer, play.

The engine is deterministic and UI-agnostic. It is tested with Vitest and fast-check.

## Player

`Player` owns the runtime session:

- Current card id, fields (`Record<string, string>`), variables (`Record<string, string>`), part
  visibility overrides, message box state, sound toggle, and a history stack.
- On open, runs the card's `openCard` handler. On button click, runs the part's `click` handler.
- Navigation resolves card names case-insensitively, then ids; directional moves clamp.
- `answer` opens the message box; script errors are formatted and shown there.
- Reset returns to the start card and clears fields, variables, visibility, and history.
- Sound is synthesized with WebAudio; the preference is local and optional.
- A shared player (`#/s/...`) shows a banner with SAVE A COPY; the stack is already in memory and
  saving clones it into the library.

## Rendering

`CardScreen` renders the 512×342 card:

- Background pattern from `[data-background="..."]` CSS.
- Parts in order, each positioned absolutely in logical pixels.
- Text/field/button content with the part style.
- Art sprites resolved from `src/lib/sprites.ts`.
- A 1-bit palette class (`palette-midnight` / `palette-bone`).

`ScreenFrame` / `ScaledPreview` measure the available width/height and apply a uniform CSS transform
or width scale. `useFitScale` and `useWidthScale` keep the canvas crisp and prevent layout overflow.

## Styling

- `src/index.css` imports fonts and the stylesheet layers.
- `src/styles/base.css` defines tokens, resets, buttons, inputs, and shared chrome.
- `library.css`, `screen.css`, `player.css`, `dialogs.css`, `editor.css`, and `responsive.css` own
  their surfaces.
- The visual language is hard-edged 1-bit: no border radius, no soft gradients, offset block
  shadows, dither/scanline texture, uppercase labels.
- Responsive rules are mobile-last overrides; the 390px route is explicitly tested for horizontal
  overflow.

## Error handling

- Storage exceptions are caught and returned as empty/false.
- Invalid import/share payloads produce a friendly message and leave the library untouched.
- Script syntax errors are shown inline in the editor; runtime errors appear in the player message
  box.
- Unknown routes/ids show the lost page rather than a blank screen.
- The app has no global error boundary; the surfaces are small and the engine catches script errors.
  A future improvement is an app-level boundary.

## Testing and verification

- **Vitest** with 18 engine tests, including fast-check parser robustness.
- **TypeScript** strict build via `tsc -b`.
- **Vite** production build.
- Manual Playwright QA for the Hollow House playthrough, share round-trip, editor autosave, import/
  export, restore, and 390px mobile overflow.
- `npm run verify` = typecheck + tests; `npm run build` = typecheck + bundle; `npm run deploy` =
  build + `gh-pages`.

## Deployment

- Vite `base: './'` so assets resolve under `/hypercrypt/`.
- `npm run deploy` publishes `dist/` to the `gh-pages` branch.
- GitHub Pages serves `https://alvanai.github.io/hypercrypt/`.
- Hash routing keeps deep links working without server rewrites.
- The repo includes an MIT license, README, screenshots, and the `.kiro` project kit.

## Tradeoffs

- **Local-only library.** No accounts or sync, but zero backend and a one-link share model.
- **Fixed canvas.** No fluid card layout, but faithful 1-bit composition and simple hit-testing.
- **Small language.** No loops, functions, or lists, but a learnable surface that fits the story
  tool and is fully testable.
- **Client-side compression.** Very large stacks produce long URLs; the current samples fit
  comfortably (The Hollow House is ~7.6k characters encoded). A future version could warn above a
  size threshold.
