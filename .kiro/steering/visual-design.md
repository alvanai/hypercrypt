---
inclusion: fileMatch
fileMatchPattern: ["src/**/*.tsx", "src/styles/**/*.css"]
---

# Visual design steering

## The screen

- The card canvas is **512 × 342** logical pixels. It is defined once in `src/types.ts` as
  `CANVAS_WIDTH` / `CANVAS_HEIGHT`. Never hard-code a second size in a component.
- The canvas scales uniformly to fit its frame. `ScreenFrame` / `ScaledPreview` and
  `useFitScale` / `useWidthScale` own that behaviour. Artwork must stay crisp: use
  `image-rendering: pixelated` where appropriate.
- The player is a dark “midnight” machine: bone ink on near-black, scanlines, a soft CRT glow, and
  a chrome bezel. The editor is a light “bone” desk: aged paper, black ink, chunky controls.
- A stack can choose `midnight` or `bone` for its cards. The editor chrome does not change with the
  stack palette; the card preview does.

## Palette and type

- Core inks: bone `#e8e2d0`-ish, black `#0c0b0a`-ish, and muted paper tones already defined in
  `src/styles/base.css`.
- Accents are limited to warning red and success green used by dialogs/toasts. Do not introduce a
  new brand colour for a feature.
- Display type: **Silkscreen** for pixel headings and labels. Body/mono: **IBM Plex Mono**.
  Pixelify Sans is available for accent numerals/art. All fonts are self-hosted via fontsource.
- Uppercase labels with letter-spacing. Sentence-case prose. Avoid long paragraphs inside a card.

## Shape and texture

- Hard edges, 1px borders, offset block shadows, dither, scanlines, and stipple. No rounded cards,
  glass panels, soft gradients, or blurred drop shadows.
- Background patterns are CSS rules keyed by `[data-background="plain|dots|grid|brick|checker|waves|noise|stars|spider"]`
  in `src/styles/screen.css`. Add a new pattern there and in `src/lib/backgrounds.ts`.
- Use `box-shadow: Npx Npx 0 ...` for depth, not `filter: blur()`.
- Decorative art is pixel art from `src/lib/sprites.ts` or `PixelArt`. Do not add external images.

## Interaction

- Buttons are square-ish, uppercase, and have a visible hover/active shift. Primary actions use
  `.btn--primary`; destructive actions use `.btn--danger`.
- Focus states must remain visible. Do not remove outlines without a replacement.
- Dialogs use the shared `Dialog` component and `.dialog-*` classes. Do not build a second modal
  system.
- Toasts use `Toast` and the `.toast` classes.
- Respect `prefers-reduced-motion`: CRT flicker and decorative animation should stop, but the app
  must remain usable.

## Layout and responsiveness

- Desktop editor: three columns (card rail, canvas, inspector) with a topbar. Keep the canvas
  centred and the inspector scrollable.
- The library is a centred hero + stack grid. On mobile it becomes a single column.
- At 390px wide there must be no horizontal overflow on any route. Test `document.documentElement.scrollWidth`
  against `window.innerWidth`.
- Do not hide essential actions on mobile. The editor may stack panels, but play, save, share, and
  back must remain reachable.
- The player is designed to be readable at phone size; controls can wrap but must not overlap the
  screen.

## Copy and tone

- Haunted, dry, precise. “This haunting has vanished.” not “Error 404”.
- Never make the user feel stupid. Explain the next action.
- Keep the HyperCard reverence: “stack”, “card”, “part”, “script”, “message box”.
