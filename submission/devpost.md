# HyperCrypt

**Tagline:** HyperCard, raised from the dead. A browser-based haunted story-stack builder.

**Category:** Resurrection

**Live demo:** https://alvanai.github.io/hypercrypt/
**Source:** https://github.com/alvanai/hypercrypt
**Demo video:** (add YouTube URL after upload)
**Blog post:** (add URL after publishing)

## Inspiration

HyperCard shipped in 1987 and quietly taught a generation that ordinary people could build
software. You made a stack of cards, drew on them, wired buttons to scripts, and you had made a
thing that other people could use. Then it died, and nothing quite replaced it.

Kiroween's Resurrection category asks for a beloved dead technology brought back to life.
HyperCard is the patron saint of that idea. HyperCrypt brings it back as a haunted creative tool:
the same 512x342 one-bit canvas, the same cards and buttons and fields, the same English-like
scripting, now running entirely in a browser tab and themed for spooky interactive fiction.

## What it does

- Build haunted story games on a 512x342 one-bit canvas, the original Macintosh screen size.
- Cards hold parts: buttons, fields, text, rectangles, and pixel art. Drag, resize, lock,
  duplicate, reorder.
- A small HyperTalk-style language drives everything: `on click`, `go to card`, `if/else`,
  `put ... into field/var`, `answer`, `show/hide part`, arithmetic, and string comparison.
- Play instantly. Share a finished stack as a single URL: the whole deck is compressed into the
  link. No server, no account, no install.
- Two sample games ship in the library: **The Hollow House** (a seven-card puzzle with a candle,
  a password, and two endings) and **The Locked Door** (a two-card tutorial; the word is RAVEN).
- A stack health checker scans structure, scripts, and navigation, then jumps you to the exact
  card or part that needs attention.
- Full editor: undo/redo, autosave, playtest, JSON import/export, restore samples, and it works
  on a phone-width screen.

## How it was built (Kiro usage, honestly)

Stack: React 19, Vite 8, TypeScript, Tailwind CSS 4, Vitest + fast-check, lz-string, GitHub Pages.
Fully client-side; there is no backend.

Being honest about tooling was a requirement for this entry, so here is the exact split:

- **OpenCode** built the core app: the engine (tokenizer, parser, interpreter), the data layer,
  the editor, the player, the visual system, and the first QA passes.
- **Kiro IDE** was used genuinely for the parts Kiro is actually for:
  - `.kiro/steering/`: six steering files (product, tech, structure, script-language,
    visual-design, testing) that encode the project's durable rules.
  - `.kiro/specs/`: `hypercrypt-mvp` (an as-built spec documenting what exists) and
    `stack-health` (the active spec: requirements, design, tasks).
  - `.kiro/hooks/`: verify-on-save (PostFileSave runs `npm run verify`), build-on-stop (Stop
    runs `npm run build`), session-context (SessionStart prints project and git context), and
    protect-steering (PreToolUse blocks agent writes to steering and hooks).
  - A custom agent (`stack-doctor`) and a local power (`hypercrypt-stack-doctor`).
  - **The Stack Health feature itself was implemented by Kiro** from the stack-health spec:
    the health module, 22 new tests, and the editor panel. Kiro worked through
    `.kiro/specs/stack-health/tasks.md` and checked the boxes as it went. The commit history and
    the checked tasks file are in the repo, and the verification (40/40 tests, build, browser
    pass) is described in the repo README.

No claim is made that Kiro wrote code it did not write. The `.kiro/` directory is committed on
purpose: open the repo in Kiro and the whole kit works.

## Challenges

- Fitting a real authoring tool into a 512x342 one-bit aesthetic without it becoming a toy.
- Designing a HyperTalk dialect that is small enough to learn in two minutes but real enough to
  break, and making script errors surface instead of failing silently.
- Share links that carry an entire game: lz-string into the URL hash, so a static GitHub Pages
  site can host infinite stacks.
- Coordinating two AI tools honestly, with provenance a judge can verify.

## Accomplishments

- A complete game ships in the library and can be finished, with two distinct endings.
- 40 automated tests pass (engine, health, sample integrity); zero-console-error QA at desktop
  and mobile widths.
- The app is live and public, deployed from the same repo you are reading.
- The Kiro artifacts are real and functional: specs, steering, hooks, agent, and power all load.

## What we learned

- Spec-driven development pays off most when the spec is written against real code. The
  stack-health spec described an existing architecture, so Kiro's implementation pass landed
  clean on the first try.
- Hooks change agent behavior in practice. Knowing `npm run verify` fires on every save changes
  how an agent sequences its edits.
- A one-bit constraint is a feature. Every pixel decision gets easier when the answer is binary.

## What's next

- More story worlds and a community stack gallery (still serverless: share links are the format).
- A tiny sound tracker and a sprite editor.
- PWA install so a stack can live on a phone home screen.

## Built with

React 19, TypeScript, Vite 8, Tailwind CSS 4, Vitest, fast-check, lz-string, GitHub Pages,
Kiro IDE, and OpenCode.
