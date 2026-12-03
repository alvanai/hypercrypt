---
inclusion: always
---

# Technology steering

## Stack

- **React 19** with function components and hooks.
- **Vite 8** for dev server and production build. `base` is `./` so the build works on GitHub
  Pages project sites.
- **TypeScript 7** in strict mode. `npm run build` runs `tsc -b` before Vite.
- **Tailwind 4** is available through `@tailwindcss/vite`, but most of HyperCrypt's look lives in
  hand-written CSS under `src/styles/`. Prefer the existing CSS classes over new utility soup.
- **Vitest 5** for tests and **fast-check 4** for property-based tests.
- **lz-string 1.5** for URL-safe stack compression.
- **@fontsource** packages for self-hosted Silkscreen, IBM Plex Mono, and Pixelify Sans. No Google
  Fonts request at runtime.
- **oxlint** for linting. `npm run lint` scopes to `src` so it does not walk `node_modules`.

## Commands

```bash
npm install
npm run dev          # Vite dev server, usually http://localhost:5173
npm run verify       # tsc -b && vitest run
npm run build        # tsc -b && vite build
npm run test         # Vitest once
npm run test:watch   # Vitest watch
npm run lint         # oxlint src
npm run deploy       # build + gh-pages -d dist
```

Node 22 or newer is expected. The project was built and verified with Node 26.

## Runtime constraints

- **Client-only.** Do not add a backend, database, auth provider, analytics script, or runtime API
  call. The app must work from a static file host.
- **Hash routing only.** GitHub Pages cannot rewrite deep links. Routes are `#/`, `#/play/<id>`,
  `#/edit/<id>`, and `#/s/<compressed>`. Never introduce path-based routing without a host rewrite
  strategy.
- **Storage key.** The library is stored under `hypercrypt.library.v1` in `localStorage`. Treat
  stored data as untrusted: always run it through `normalizeStack` before use.
- **No secrets.** There are no environment variables, API keys, or credentials in the client.
- **Browser APIs.** `localStorage`, `navigator.clipboard` (with a fallback), `AudioContext`, and
  standard DOM APIs are allowed. Guard optional browser features.

## Code conventions

- Prefer small pure modules under `src/lib/` and presentational components under
  `src/components/`.
- Use `type` imports for types. Do not use `any`; model unknown input as `unknown` and narrow it.
- Keep IDs stable and generated through `uid()` in `src/lib/model.ts`.
- Never mutate React state in place. The editor clones a stack before applying a mutation.
- Use `clamp()` for geometry. The canvas is fixed at `CANVAS_WIDTH` × `CANVAS_HEIGHT`.
- Script handlers are stored lowercase. When comparing an event name, lowercase the UI value.
- Errors shown to authors should say what happened and what to do next, not expose a stack trace.

## Build and deployment

- `vite.config.ts` sets `base: './'`.
- `npm run deploy` publishes `dist/` to the `gh-pages` branch with `gh-pages`.
- The public site is `https://alvanai.github.io/hypercrypt/`.
- The repository must stay public with an MIT license visible in the About section.
- `.kiro/` is project source and must be committed. Do not add it to `.gitignore`.

## Dependency policy

- Prefer the existing stack over a new dependency.
- A new runtime dependency must be justified by a feature that cannot be reasonably built with the
  platform. A new dev dependency must materially improve verification or deployment.
- Never add a dependency that phones home at runtime.
