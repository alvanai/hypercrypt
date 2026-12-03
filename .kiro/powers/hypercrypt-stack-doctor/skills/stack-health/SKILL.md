---
name: stack-health
description: Diagnose HyperCrypt stacks, validate sample integrity, and fix HyperTalk parse or navigation errors. Use when asked to check a stack, run stack validation, debug a script, or verify the bundled stories.
---

# Stack health workflow

## 1. Run the deterministic checks

```bash
npm run verify
npm run validate:stacks
```

`npm run verify` type-checks the app and runs the full Vitest suite. `npm run validate:stacks` runs
the sample integrity test. If a command fails, read the first failure before changing code.

## 2. Inspect the stack

A stack is a `Stack` object from `src/types.ts`:

- `cards` is an ordered list. `startCardId` must point at one of them.
- Each card has a `script` and ordered `parts`.
- Each part has a `script`, a unique `name` within the card, and geometry inside 512×342.
- Scripts use the language documented in `.kiro/steering/script-language.md`.

Open the relevant sample in `src/data/samples.ts`. The Hollow House is the full puzzle; The Locked
Door is the two-card starter.

## 3. Diagnose

| Symptom | Check |
| --- | --- |
| “Line X, column Y” in the editor | The parser error. Fix the script syntax; do not bypass the parser. |
| Button does nothing | The part's `on click` handler. Handler names are stored lowercase. |
| “No card named ...” at play time | The `go to card "..."` target. Match the card name case-insensitively or use its id. |
| A part is missing | `visible` on the part, plus any `show`/`hide` commands. |
| The start screen is wrong | `startCardId` and the card order. |
| A share link is huge | The stack's card/part count. Remove unused parts or split the story. |

## 4. Fix

- Make the smallest change that addresses the root cause.
- Add a regression test in `src/lib/health.test.ts` or the relevant engine test file.
- Keep the 1-bit visual language and the 512×342 canvas.
- Do not edit `.kiro/steering/` or `.kiro/hooks/` to make a check pass.

## 5. Report

```text
Stack: <title or file>
Checked: npm run verify, npm run validate:stacks
Found: <N errors, M warnings>
Fixed: <files and behaviour>
Remaining: <anything intentionally left>
```
