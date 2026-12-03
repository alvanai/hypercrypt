# Rebuild Phase 4 — Player

Implement the player and the two sample stacks. Branch: `kiro-rebuild`.

## Requirements
- `src/components/Player.tsx`: renders a card's parts on the 512x342 canvas, runs `on openCard`
  and `on click` handlers through the interpreter, manages the session (current card, field
  values, variables, part visibility, navigation history), back/next/first/last, reset, sound,
  and share. Shared links show a "Save a copy" banner.
- `src/components/Library.tsx`: lists stacks with PLAY/EDIT, plus new/import/restore.
- `src/data/samples.ts`: **The Hollow House** (seven-card puzzle: find the candle, learn the
  attic password `HOLLOW`, reach one of two endings) and **The Locked Door** (two-card tutorial;
  password `RAVEN`).
- `src/hooks/useScale.ts`: canvas fit scaling.
- `src/styles/`: base, library, screen, player, dialogs, editor, responsive (1-bit palette,
  512x342 canvas, mobile-safe at 390px).

## Reference
Read the existing `src/components/Player.tsx`, `src/components/Library.tsx`, `src/data/samples.ts`,
`src/hooks/useScale.ts`, and `src/styles/` in this repo and reproduce them faithfully.

## Tasks
- [ ] Recreate the player, library, samples, hook, and styles.
- [ ] `npm run verify` passes; `npm run build` passes.
- [ ] Commit to the kiro-rebuild branch.
