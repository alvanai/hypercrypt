---
inclusion: always
---

# HyperCrypt product steering

## Elevator pitch

HyperCrypt is HyperCard, raised from the dead: a browser-native stack builder for haunted
interactive stories. Authors lay out 1-bit cards on a 512×342 canvas, wire them together with a
small HyperTalk-style language, and share the finished stack as a single link. No account, no
server, no install.

## Why this exists

HyperCard made programming feel like arranging index cards. That immediacy is worth reviving, but
the revival should feel native to the web: instant, linkable, remixable, and safe to open. HyperCrypt
pairs that nostalgia with a haunted-house theme because constraints are more fun when they are a
little theatrical.

## Product pillars

1. **The card is the program.** A stack is a deck of cards. Cards hold named parts. Parts hold
   scripts. Authors should be able to understand the whole model by looking at the editor.
2. **1-bit honesty.** The canvas is exactly 512×342 with a two-colour palette. No responsive
   canvas tricks, no blurry upscaling, no hidden CSS pixel dimensions. The frame may scale, the
   artwork may not.
3. **Stories, not dashboards.** Every screen should feel like a page from a haunted Macintosh
   storybook. Copy is terse, atmospheric, and useful. Avoid corporate SaaS language.
4. **Share by construction.** The complete stack lives in the URL fragment. A share link must open
   on a fresh browser with no library and still play. A recipient can save a copy without an
   account.
5. **No backend, no tracking.** Runtime state lives in `localStorage`; share links are compressed
   client-side with lz-string. There is no API, analytics, login, or remote asset dependency.
6. **The editor is a toy you can trust.** Autosave, undo/redo, import/export, and clear error
   messages matter more than a large feature list.

## Audience

- HyperCard veterans who want to make a small weird thing again.
- Game-jam authors who need a playable story in an afternoon.
- Kiroween judges who want to see a complete, polished, self-contained submission.
- Anyone who likes haunted interfaces, pixel art, and constrained tools.

## Non-goals

- A general-purpose programming language or a HyperCard file-format clone.
- Multiplayer, accounts, cloud sync, or a marketplace.
- A mobile-first authoring experience. The editor is usable on mobile, but the primary authoring
  surface is a desktop browser.
- Photorealistic art, gradients, glassmorphism, or modern dashboard chrome.
- Runtime network calls. The app must remain playable offline after the initial page load.

## Definition of done

- `npm run verify` passes (TypeScript build + Vitest, including property-based tests).
- `npm run build` succeeds.
- The Hollow House can be played start to finish, including the candle inventory, the attic
  password, both endings, and reset.
- Share links round-trip a full stack and open on a clean browser profile.
- Import/export JSON round-trips a stack without losing cards, parts, or scripts.
- Desktop and 390px mobile layouts have no horizontal overflow and no console errors.
- `.kiro/` is committed and contains the specs, steering, hooks, agent, and optional power that
  describe how the project is maintained.

## Kiro workflow expectations

- Read the relevant steering files before editing.
- Treat `.kiro/specs/stack-health/` as the active post-MVP spec. Update task checkboxes only when
  the task is genuinely complete.
- Keep hooks enabled. A save to TypeScript should run `npm run verify`; an agent stop should run
  `npm run build`.
- Do not rewrite steering or hook files to make a failing check pass. Fix the code or explain the
  failure.
- When a change affects the public story (README, demo, submission copy), keep the claim true to
  what was actually built and actually run.
