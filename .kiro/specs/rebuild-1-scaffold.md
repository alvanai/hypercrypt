# Rebuild Phase 1 — Scaffold

Rebuild the HyperCrypt project skeleton. Work in the `kiro-rebuild` branch. Output real, runnable code.

## Goal
A Vite + React + TypeScript + Tailwind CSS 4 app that builds and deploys to GitHub Pages, with hash routing and the visual foundation.

## Requirements
- Vite 8, React 19, TypeScript, Tailwind CSS 4, Vitest + fast-check, lz-string.
- `vite.config.ts` uses `base: './'` so it works from the `/hypercrypt/` GitHub Pages path.
- `package.json` scripts: `dev`, `build` (tsc -b && vite build), `preview`, `test` (vitest run), `verify` (tsc -b && vitest run), `lint` (oxlint src), `deploy` (build && gh-pages -d dist).
- Hash routing in `src/App.tsx` with routes: `#/` (library), `#/play/<id>`, `#/edit/<id>`, `#/s/<compressed>` (share). Unknown hash falls back to library.
- `index.html` with the title "HyperCrypt — HyperCard, raised from the dead", a description meta, and OG tags pointing at `https://alvanai.github.io/hypercrypt/`.
- `src/styles/` with base.css, and a 1-bit design system: two colors (bone `#f4f1e8` and midnight `#0c0b0a`), a pixel display font, and a mono font. CSS custom properties for the palette.
- `.gitignore` (node_modules, dist, .env, logs, OS noise) but NOT `.kiro/`.

## Reference
The existing project at the repo root is the target. Match its `package.json`, `vite.config.ts`, `tsconfig.json`, and `index.html` structure. You may read them.

## Tasks
- [ ] Create/confirm package.json, tsconfig, vite.config, tailwind setup, index.html.
- [ ] Create src/styles/base.css with the 1-bit palette tokens.
- [ ] Create src/App.tsx with hash routing skeleton (routes render placeholder text).
- [ ] `npm install`, `npm run verify`, `npm run build` all pass.
- [ ] Commit to the kiro-rebuild branch.
