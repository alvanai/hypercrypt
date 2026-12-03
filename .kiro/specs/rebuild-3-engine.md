# Rebuild Phase 3 — HyperTalk engine

Implement the scripting engine. Branch: `kiro-rebuild`.

## Requirements
- `src/lib/script/`: a tokenizer, a parser, and an interpreter for the HyperTalk-style language.
- Grammar (from `.kiro/steering/script-language.md`): `on click` / `on openCard` handlers,
  `go to card "..."` and `go next/prev/first/last`, `put ... into field "..."` and
  `put ... into var "..."`, `add ... to var "..."`, `subtract ... from var "..."`,
  `show part "..."` / `hide part "..."`, `answer "..."`, `play "..."`, `if/else/end if`,
  comparisons (`is`, `is not`, `<`, `>`, `<=`, `>=`), boolean `and`/`or`/`not`, string
  concatenation with `&`, arithmetic, parentheses, and literals (strings, numbers, booleans).
- The interpreter takes a program, a card, a session, and a services object, and executes
  handlers. Script errors surface as values (never throw into the UI).
- `src/lib/script/script.test.ts`: comprehensive Vitest + fast-check tests (the repo's existing
  tests are the bar; keep them passing and cover the same cases).

## Reference
Read the existing `src/lib/script/` in this repo and reproduce the module exactly. It is the spec.

## Tasks
- [ ] Recreate src/lib/script/ (tokenizer, parser, interpreter, tests).
- [ ] `npm run verify` passes.
- [ ] Commit to the kiro-rebuild branch.
