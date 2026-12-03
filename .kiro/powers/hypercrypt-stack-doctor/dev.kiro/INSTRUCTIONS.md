# HyperCrypt Stack Doctor

This power helps Kiro maintain HyperCrypt, a browser-native HyperCard revival for haunted
interactive stories.

## What it covers

- The 512×342 1-bit card canvas and the bone/midnight visual system.
- The HyperTalk-style engine: tokenizer, parser, interpreter, and error reporting.
- Stack normalization, local storage, share links, import/export, and sample integrity.
- The editor and player flows that turn a deck of cards into a playable haunting.

## Where to start

- Ask to **check a stack** and the `stack-health` skill walks through the health report and sample
  tests.
- Read the workspace steering files in `.kiro/steering/` for the product, technology, structure,
  language, visual, and testing rules.
- The active post-MVP spec is `.kiro/specs/stack-health/`.

## Useful commands

```bash
npm run verify
npm run build
npm run test
npm run lint
npm run validate:stacks
```

## Ground rules

- No backend, accounts, analytics, or runtime network calls.
- Keep the canvas at 512×342 and the palette two-colour.
- Surface script errors; never swallow them.
- Do not rewrite steering or hooks to silence a failing check.
