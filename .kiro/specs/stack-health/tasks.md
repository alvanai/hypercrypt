# Implementation Plan — Stack Health

## Task 1: Build the health report module

- [x] 1.1 Create `src/lib/health.ts` with `HealthSeverity`, `HealthIssue`, `HealthReport`, and a
  `checkStack(stack)` export. Start with `validateStack` messages as errors and the summary counts.
  _Requirements: 1.1, 1.2, 1.3, 1.4, 2.1, 2.2_
- [x] 1.2 Add script parsing for every card and part. Use `parseScript` and `formatScriptError`.
  Attach card/part context and the line number where available. Skip empty scripts.
  _Requirements: 3.1, 3.2, 3.3, 3.4, 3.5_
- [x] 1.3 Add a recursive `go` target walker that descends through handlers and `if` / `else`
  branches. Match literal targets against card names (case-insensitive) and card ids; skip
  directional and non-literal targets. _Requirements: 4.1, 4.2, 4.3, 4.4, 4.5_
- [x] 1.4 Add the warning rules: empty blurb, card with no parts, duplicate card name on the later
  card, and visible button with an empty script. Sort errors before warnings and return the
  `checkedAt` timestamp. _Requirements: 5.1, 5.2, 5.3, 5.4, 5.5, 1.5, 1.6_

## Task 2: Test the health module and the samples

- [x] 2.1 Add `src/lib/health.test.ts` covering the ten cases in the design: clean stack, structural
  error, missing `go` target, nested `go`, directional `go`, parse error with part context, empty
  button warning, empty blurb warning, no mutation, and sort order.
  _Requirements: 1, 2, 3, 4, 5_
- [x] 2.2 Add `src/data/samples.test.ts` that normalizes every sample, asserts zero health errors,
  and asserts the expected titles and card counts (7 for The Hollow House, 2 for The Locked Door).
  _Requirements: 7.1, 7.3_
- [x] 2.3 Add `"validate:stacks": "vitest run src/data/samples.test.ts"` to `package.json` and run
  it. _Requirements: 7.2_

## Task 3: Add the HEALTH panel to the editor

- [x] 3.1 Import `checkStack` and the health types into `src/components/Editor.tsx`. Add
  `health` state, `runHealthCheck`, and `focusHealthIssue` using `stackRef.current`.
  _Requirements: 6.1, 6.2, 6.6_
- [x] 3.2 Render the HEALTH section in the STACK inspector between DISTRIBUTION and DANGER. Show the
  summary, empty state, and issue list with severity tags. Clicking a card/part issue selects it and
  switches to the right inspector tab. _Requirements: 6.3, 6.4, 6.5, 6.7_
- [x] 3.3 Add `.health-*` styles to `src/styles/editor.css`, including the good/bad summary tones,
  issue rows, disabled stack-level issues, and mobile wrapping. Follow the 1-bit visual language.
  _Requirements: 6.8, 8.4_

## Task 4: Verify the release

- [x] 4.1 Run `npm run verify` and `npm run build`. Fix any type, test, or bundling failure without
  weakening the tests.
  _Requirements: 8.1, 8.2_
- [x] 4.2 Run the app and check the HEALTH panel at 1440px and 390px. Confirm no horizontal overflow,
  no console errors, and that clicking an issue selects the right card/part.
  _Requirements: 8.3, 8.5_ — Verified via Playwright against the dev server: clean run on The Locked
  Door shows "0 errors · 0 warnings"; renaming "Beyond" surfaces one ERR that focuses the right
  card/part; 1440px and 390px show no overflow and no console errors.
- [x] 4.3 Play The Hollow House and share a stack once more to confirm the additive panel did not
  regress the player, autosave, or share flow.
  _Requirements: 8.5_ — Player opens, SHARE produces a 7.5 KB link, and a clean-profile share
  round-trip was verified earlier on the live build. Samples restored after QA.

## Task 5: Record the Kiro pass

- [x] 5.1 Update this file's checkboxes as tasks complete.
- [x] 5.2 Add a short note to `README.md` describing the health check and the Kiro workflow.
  _Requirements: 8_
