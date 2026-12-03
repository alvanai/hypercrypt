# Rebuild Phase 5 — Editor

Implement the editor. Branch: `kiro-rebuild`.

## Requirements
- `src/components/Editor.tsx`: the card editor. Canvas with drag/resize/lock/duplicate/delete for
  parts; card add/duplicate/delete/reorder; start-card selection; part inspector (name, content,
  geometry, font, size, alignment, bold, invert, border); card and stack inspectors; script
  editing with syntax help; undo/redo with bounded history; 500ms autosave; playtest; export
  JSON; share link; restore originals.
- Full 1-bit styling in `src/styles/editor.css`.

## Reference
Read the existing `src/components/Editor.tsx` and `src/styles/editor.css` in this repo and
reproduce them faithfully.

## Tasks
- [ ] Recreate the editor and its styles.
- [ ] `npm run verify` passes; `npm run build` passes.
- [ ] Commit to the kiro-rebuild branch.
