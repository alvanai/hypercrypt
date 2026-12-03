# Implementation Plan — HyperCrypt MVP (as-built)

All tasks below are complete in the shipping repository. They are recorded so future Kiro sessions
can see how the app was assembled and which files own each concern.

## Task 1: Foundation

- [x] 1.1 Scaffold Vite + React + TypeScript, configure strict tsconfig, base `./`, and the
  `@tailwindcss/vite` plugin. _Files: `package.json`, `vite.config.ts`, `tsconfig*.json`._
- [x] 1.2 Add self-hosted fonts, global tokens, resets, buttons, inputs, and shared chrome.
  _Files: `src/index.css`, `src/styles/base.css`._
- [x] 1.3 Define the data model and canvas constants. _File: `src/types.ts`._
- [x] 1.4 Add model factories, cloning, defaults, ids, and clamping. _File: `src/lib/model.ts`._

## Task 2: HyperTalk engine

- [x] 2.1 Implement the tokenizer with line/column tracking and `ScriptSyntaxError`.
  _File: `src/lib/script/tokenizer.ts`._
- [x] 2.2 Implement the parser for handlers, statements, expressions, and `if` blocks.
  _File: `src/lib/script/parser.ts`._
- [x] 2.3 Implement the interpreter and `ScriptServices` for navigation, fields, vars, visibility,
  answer, and sound. _File: `src/lib/script/interpreter.ts`._
- [x] 2.4 Add parse caching and `describeScript` for the editor badge. _File: same._
- [x] 2.5 Add 18 Vitest tests including fast-check parser robustness.
  _File: `src/lib/script/script.test.ts`._

## Task 3: Data layer

- [x] 3.1 Add backgrounds, sprites, and sound registries.
  _Files: `src/lib/backgrounds.ts`, `src/lib/sprites.ts`, `src/lib/sound.ts`._
- [x] 3.2 Add normalization and structural validation for untrusted JSON.
  _File: `src/lib/validate.ts`._
- [x] 3.3 Add localStorage read/write, seeding, save/remove, import, download, and restore.
  _File: `src/lib/storage.ts`._
- [x] 3.4 Add hash routes, lz-string share encoding/decoding, and navigation.
  _File: `src/lib/share.ts`._
- [x] 3.5 Write The Hollow House and The Locked Door, including the candle/password puzzle,
  personalized endings, and reset. _File: `src/data/samples.ts`._

## Task 4: Card rendering

- [x] 4.1 Add `PixelArt` and the sprite artwork. _File: `src/components/PixelArt.tsx`._
- [x] 4.2 Add `CardScreen` for backgrounds, parts, text, fields, buttons, and art.
  _File: `src/components/CardScreen.tsx`._
- [x] 4.3 Add `ScreenFrame` / `ScaledPreview` and the scale hooks.
  _Files: `src/components/Screen.tsx`, `src/hooks/useScale.ts`._
- [x] 4.4 Add the library screen, hero, stack cards, import, and restore.
  _File: `src/components/Library.tsx`._
- [x] 4.5 Add the player, message box, controls, CRT treatment, sound, reset, and shared-save banner.
  _File: `src/components/Player.tsx`._

## Task 5: Editor

- [x] 5.1 Add the editor topbar, card rail, canvas, and inspector tabs.
  _File: `src/components/Editor.tsx`._
- [x] 5.2 Add part creation, selection, drag, resize, duplicate, delete, and locking.
  _File: same._
- [x] 5.3 Add the part inspector for name, content, geometry, style, visibility, and script.
  _File: same._
- [x] 5.4 Add card management: add, duplicate, delete, reorder, start card, background, and script.
  _File: same._
- [x] 5.5 Add undo/redo, 500ms autosave, playtest, export, share, and delete-stack flows.
  _File: same._
- [x] 5.6 Add the new-stack dialog and the script help dialog.
  _Files: `src/components/NewStackDialog.tsx`, `src/components/ScriptHelp.tsx`._
- [x] 5.7 Add the share dialog with copy, native share, and URL display.
  _File: `src/components/ShareDialog.tsx`._

## Task 6: App shell and flows

- [x] 6.1 Wire hash routing, seeding, library refresh, create/import/restore, and the lost page.
  _File: `src/App.tsx`._
- [x] 6.2 Add the site chrome, toasts, and dialog primitives.
  _Files: `src/components/SiteChrome.tsx`, `Toast.tsx`, `Dialog.tsx`._
- [x] 6.3 Add the mobile responsive rules and remove horizontal overflow at 390px.
  _File: `src/styles/responsive.css` plus surface overrides._

## Task 7: Verification and delivery

- [x] 7.1 Run `npm run verify` and `npm run build`; fix the unused `useRef` and lint scope.
- [x] 7.2 Play The Hollow House end to end: candle, wrong password, `HOLLOW`, ending, reset.
- [x] 7.3 Verify share-link round-trip (7,588-character URL) on a clean profile.
- [x] 7.4 Verify editor add/edit/drag/resize/autosave/reload/playtest/delete/undo/share/new stack.
- [x] 7.5 Verify import/export round-trip, restore originals, save-a-copy, and lost pages.
- [x] 7.6 Verify 1440px desktop and 390×844 mobile with no console errors and no horizontal overflow.
- [x] 7.7 Capture desktop and mobile screenshots in `screenshots/`.
- [x] 7.8 Add the MIT license, README, `.kiro` kit, and GitHub Pages deployment.

## Task 8: Post-MVP Kiro pass

- [ ] 8.1 Execute `.kiro/specs/stack-health/tasks.md` in Kiro and record the real session.
- [ ] 8.2 Update the README and submission write-up with the verified Kiro workflow.
