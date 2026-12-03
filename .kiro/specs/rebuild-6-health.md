# Rebuild Phase 6 — Stack health

Implement the stack health feature. Branch: `kiro-rebuild`.

## Requirements
- `src/lib/health.ts`: `checkStack(stack)` returns `{ issues, errors, warnings, checkedAt }`.
  Issues cover structural errors (from `validateStack`), per-card/part script parse errors with
  line numbers, unresolved `go to card` targets (literal, case-insensitive, or by id), and warnings
  (empty blurb, card with no parts, duplicate card name, visible button with empty script).
- `src/lib/health.test.ts` and `src/data/samples.test.ts`.
- `package.json` script `validate:stacks`.
- A HEALTH section in the editor STACK inspector with a summary, empty state, and clickable issue
  list that focuses the right card/part.

## Reference
Read the existing `src/lib/health.ts`, `src/lib/health.test.ts`, `src/data/samples.test.ts`, and
the HEALTH section of `src/components/Editor.tsx` in this repo and reproduce them.

## Tasks
- [ ] Recreate the health module, tests, and editor panel.
- [ ] `npm run verify` and `npm run validate:stacks` pass.
- [ ] Commit to the kiro-rebuild branch.
