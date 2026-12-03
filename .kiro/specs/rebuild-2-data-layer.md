# Rebuild Phase 2 — Data layer

Implement the stack data model and persistence. Branch: `kiro-rebuild`.

## Requirements
- `src/types.ts`: `Stack`, `Card`, `Part`, `PartType`, `PartStyle`, plus canvas constants
  `CANVAS_WIDTH = 512`, `CANVAS_HEIGHT = 342`. A `Part` has id, name, type, x/y/w/h, content,
  script, visible, and style. A `Card` has id, name, background, script, ordered parts. A `Stack`
  has id, title, blurb, author, startCardId, ordered cards.
- `src/lib/model.ts`: factories `createStack`, `createCard`, `createPart`, `cloneStack`, `uid`,
  `clamp`, plus part defaults. Pure functions, no mutation of inputs.
- `src/lib/validate.ts`: `normalizeStack(unknown)` returns `{ stack, error }`; it is the trust
  boundary for localStorage/import/share JSON. Reject malformed shapes; clamp geometry to the
  canvas; ensure unique part names per card and a valid startCardId.
- `src/lib/storage.ts`: localStorage persistence — load/save the library, `saveStack`,
  `removeStack`, `downloadStack` (export JSON), `importStack`, and `restoreSamples`.
- `src/lib/share.ts`: hash route helpers and lz-string `compressToEncodedURIComponent` /
  `decompressFromEncodedURIComponent` encode/decode for the `#/s/<data>` share link.
- `src/lib/backgrounds.ts`: the nine 1-bit background patterns as CSS.
- `src/lib/sprites.ts`: the pixel-art sprite registry.
- `src/lib/sound.ts`: a tiny WebAudio blip helper.
- `src/lib/script/` (next phase covers the interpreter; here just re-export types it needs).

## Reference
Read the existing `src/types.ts`, `src/lib/model.ts`, `src/lib/validate.ts`, `src/lib/storage.ts`,
`src/lib/share.ts`, `src/lib/backgrounds.ts`, `src/lib/sprites.ts`, `src/lib/sound.ts` in this repo
and reproduce them faithfully. They are the spec.

## Tasks
- [ ] Recreate src/types.ts and src/lib/* data modules exactly as in the repo.
- [ ] `npm run verify` passes (type-checks).
- [ ] Commit to the kiro-rebuild branch.
