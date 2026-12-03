---
inclusion: always
---

# Project structure

## Tree

```text
hypercrypt/
├── .kiro/
│   ├── agents/                 # Custom Kiro agent profiles
│   ├── hooks/                  # Event-driven verification and guard hooks
│   ├── powers/                 # Optional installable HyperCrypt power
│   ├── specs/
│   │   ├── hypercrypt-mvp/     # As-built MVP specification
│   │   └── stack-health/       # Active post-MVP spec for the Kiro pass
│   └── steering/               # Persistent product, tech, and domain guidance
├── public/
│   └── favicon.svg
├── screenshots/                # Desktop and mobile QA captures used by the README
├── scripts/
│   ├── guard-kiro-files.mjs    # PreToolUse guard for steering/hooks
│   └── session-context.mjs     # SessionStart context hook
├── src/
│   ├── components/             # React surfaces
│   ├── data/samples.ts         # The Hollow House and The Locked Door
│   ├── hooks/useScale.ts       # Canvas scaling helpers
│   ├── lib/
│   │   ├── script/             # Tokenizer, parser, interpreter, tests
│   │   ├── backgrounds.ts      # Background pattern registry
│   │   ├── model.ts            # Factories, cloning, defaults, IDs
│   │   ├── share.ts            # Hash routes + lz-string share links
│   │   ├── sound.ts            # WebAudio blips
│   │   ├── sprites.ts          # Pixel-art sprite registry
│   │   ├── storage.ts          # localStorage library + import/export
│   │   └── validate.ts         # Normalization + structural validation
│   ├── styles/                 # base, library, screen, player, dialogs, editor, responsive
│   ├── App.tsx                 # Hash-route switch and app-level flows
│   ├── index.css               # Stylesheet entry point
│   ├── main.tsx                # React root
│   └── types.ts                # Data model + canvas constants
├── index.html
├── package.json
├── tsconfig*.json
└── vite.config.ts
```

## Data flow

1. `src/main.tsx` mounts `<App />`.
2. `App` parses the hash route with `parseRoute()` and listens for `hashchange`.
3. The library is seeded from `samples` on first run via `ensureSeeded()`, then read from
   `localStorage` through `readStacks()`.
4. `Library` lists stacks and starts create/import/play/edit flows.
5. `Editor` receives a cloned stack, edits it locally, autosaves after 500 ms, and hands a snapshot
   to the playtest dialog.
6. `Player` receives a stack, renders the current card, and dispatches part/card scripts through
   `executeScript()`.
7. `ShareDialog` compresses the current stack with `encodeStack()` and copies a `#/s/...` URL.
8. A shared URL is decoded with `decodeStack()`, normalized, cloned as a new stack, and shown with a
   save-to-library banner.

## Where to change what

- **New part type:** `src/types.ts`, `defaultStyle`/`createPart` in `src/lib/model.ts`,
  `src/lib/validate.ts`, `src/components/CardScreen.tsx`, the part inspector in
  `src/components/Editor.tsx`, and a style rule in `src/styles/screen.css`.
- **New background:** `src/lib/backgrounds.ts`, the `BackgroundId` union in `src/types.ts`, and a
  `[data-background="..."]` rule in `src/styles/screen.css`.
- **New script command:** tokenizer → parser → interpreter → `ScriptHelp` → tests. Keep the parser
  and interpreter error shapes intact.
- **New route:** `src/lib/share.ts` (`Route` union, `parseRoute`, `navigate`) and the route switch
  in `src/App.tsx`.
- **New sample stack:** `src/data/samples.ts`. Keep IDs stable; use the existing script language.
- **New global visual token:** `src/styles/base.css` first, then the surface stylesheet.

## Naming and style

- Components are PascalCase files. Hooks are `useX.ts`. Pure modules are camelCase.
- CSS classes are kebab-case and mostly semantic (`stack-card`, `prop-group`, `screen-frame`).
  Variants use BEM-ish suffixes (`btn--danger`, `btn--small`).
- Copy in the UI is uppercase for labels and sentence case for prose. Preserve the haunted tone.
- Avoid adding a router, state library, UI kit, or CSS-in-JS layer.

## Generated and ignored files

- `dist/` and `node_modules/` are generated and ignored.
- `screenshots/` is intentionally committed because the README and submission use it.
- `.kiro/` is intentionally committed. It is part of the Kiroween submission.
