---
inclusion: fileMatch
fileMatchPattern: ["src/**/*.test.ts", "src/**/*.test.tsx", "src/lib/script/**/*.ts", "src/lib/health.ts"]
---

# Testing steering

## Commands

```bash
npm run test       # Vitest once
npm run verify     # tsc -b && vitest run
npm run lint       # oxlint src
```

`npm run verify` is the gate. A change is not done until it passes. The Kiro hooks also run
`npm run verify` after TypeScript saves and `npm run build` when the agent stops.

## Test layout

- Tests are colocated with the module they cover: `src/lib/script/script.test.ts`,
  `src/lib/health.test.ts`, `src/data/samples.test.ts`.
- Use `describe` / `it` / `expect` from Vitest. No snapshot tests for the canvas; assert data and
  DOM behaviour instead.
- Keep tests deterministic. Inject fixed stacks, fixed dates, and fixed strings. Do not depend on
  `Date.now()` or random IDs unless you assert the shape rather than the value.
- Property-based tests use `fast-check`. Keep the existing arbitrary-text parser property.

## Required coverage

- **Parser:** every statement, expression precedence, handler termination, and a malformed input
  that returns a `ScriptSyntaxError` with a sensible line/column.
- **Interpreter:** navigation, field/var mutation, visibility, answer, sound, if/else, and a
  runtime error that is reported rather than thrown.
- **Validation:** structural problems (duplicate IDs/names, out-of-bounds parts, missing start
  card) and normalization of untrusted JSON.
- **Health:** clean sample produces zero errors; broken script produces an error with card context;
  missing `go` target is detected; button-without-script is a warning.
- **Samples:** every sample stack normalizes, has a valid start card, has no health errors, and
  keeps its expected title/card count.

## Test style

- One behaviour per test, named as the behaviour (“reports a missing card target by name”).
- Build minimal fixtures with helpers rather than copying a whole sample when a two-card stack
  will do.
- Assert user-visible messages, not internal implementation details, when testing the UI logic.
- When fixing a bug, add the failing test first, then fix it.

## Manual QA

Automated tests do not cover the canvas. Before release, verify in Chrome:

1. Play The Hollow House: pick up the candle, try a wrong password, enter `HOLLOW`, reach the
   ending, reset.
2. Open the editor, add a part, drag/resize it, edit text, confirm autosave, reload, playtest.
3. Share the stack, open the link in a clean profile, save a copy.
4. Export JSON, delete the stack, import the JSON, confirm cards/parts/scripts survived.
5. Check 1440px desktop and 390×844 mobile for overflow and console errors.
