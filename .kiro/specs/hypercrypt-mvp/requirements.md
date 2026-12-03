# Requirements — HyperCrypt MVP (as-built)

## Introduction

HyperCrypt is a browser-native HyperCard revival for haunted interactive stories. This document is
the **as-built** specification for the MVP that ships in the repository: a library, a card editor, a
HyperTalk-style scripting engine, a player, and link-based sharing. It records the behaviour that
exists today so future changes can be checked against it.

The post-MVP Kiro pass is specified separately in `.kiro/specs/stack-health/`.

## Requirement 1 — Library

**User story:** As a visitor, I want to see the available stories and open one without an account.

**Acceptance criteria:**

1. WHEN the app opens with an empty library THEN it SHALL seed The Hollow House and The Locked Door
   from `src/data/samples.ts`.
2. The library SHALL show each stack's title, author, blurb, palette, card count, and part count.
3. Each stack SHALL offer PLAY and EDIT actions.
4. The library SHALL offer a NEW STACK action and an IMPORT JSON action.
5. WHEN the local library has no stacks but the user has deleted the samples THEN the library SHALL
   offer a RESTORE ORIGINALS action.
6. Restoring samples SHALL merge the originals back without duplicating stacks that already exist.
7. The library SHALL show a clear empty state and a link to create the first stack.

## Requirement 2 — Create a stack

**User story:** As an author, I want to start a new haunted story with a title and a palette.

**Acceptance criteria:**

1. WHEN NEW STACK is chosen THEN a dialog SHALL collect title, author, blurb, and palette.
2. A title SHALL be required; author and blurb MAY be empty.
3. On create, the app SHALL build a stack with one start card, save it to `localStorage`, and open
   the editor.
4. The new stack SHALL use a unique id and a creation timestamp.
5. Cancelling the dialog SHALL not create or save anything.

## Requirement 3 — Card editor

**User story:** As an author, I want to lay out a 512×342 card with buttons, fields, text, shapes, and art.

**Acceptance criteria:**

1. The editor SHALL render a fixed 512×342 canvas scaled to fit its column.
2. Authors SHALL be able to add a button, field, text block, rectangle, or pixel-art part.
3. Parts SHALL be selectable, draggable, resizable, and editable in the inspector.
4. The inspector SHALL edit name, text/content, geometry, font, size, alignment, bold, invert,
   border, visibility, and lock state as appropriate for the part type.
5. Parts SHALL stay inside the canvas; dragging and resizing SHALL clamp to the canvas bounds.
6. Authors SHALL be able to duplicate and delete parts.
7. The editor SHALL support undo and redo with a bounded history.
8. The editor SHALL autosave the stack after a short debounce and show a SAVED indicator.
9. The editor SHALL offer a playtest that runs the current unsaved snapshot.
10. The editor SHALL offer export, share, and delete-stack actions.

## Requirement 4 — Card management

**User story:** As an author, I want to build a deck of cards and choose where the story starts.

**Acceptance criteria:**

1. Authors SHALL be able to add, duplicate, delete, and reorder cards.
2. A stack SHALL never have zero cards; deleting the last card SHALL be blocked with a message.
3. Authors SHALL be able to set any card as the start card.
4. The card rail SHALL indicate the start card and the current card.
5. Each card SHALL have a name, a background pattern, an ordered list of parts, and a card script.
6. Card names SHALL be unique-ish: duplicate names SHALL be allowed but flagged by the health check.

## Requirement 5 — HyperTalk script editor

**User story:** As an author, I want to attach scripts to cards and parts and see whether they parse.

**Acceptance criteria:**

1. The editor SHALL provide a script editor for the selected part and for the current card.
2. The editor SHALL show which handler is present for the selected event (`ON CLICK` / `ON OPENCARD`).
3. WHEN a script has a syntax error THEN the editor SHALL show the line/column message without
   crashing.
4. The editor SHALL link to a script help dialog that documents the supported language.
5. Handlers SHALL be stored lowercase and matched case-insensitively.

## Requirement 6 — Language

**User story:** As an author, I want a small, learnable language for navigation, state, and atmosphere.

**Acceptance criteria:**

1. The language SHALL support `on click` and `on openCard` handlers terminated by `end click` /
   `end openCard`.
2. The language SHALL support `go to card "Name"`, `go next`, `go prev`, `go first`, `go last`.
3. The language SHALL support `put ... into field "Name"` and `put ... into var "Name"`.
4. The language SHALL support `add` / `subtract` with a value and a field/var target.
5. The language SHALL support `show part "Name"` and `hide part "Name"`.
6. The language SHALL support `answer "Message"` and `play "Sound"`.
7. The language SHALL support `if ... then ... else ... end if`.
8. Expressions SHALL support string/number literals, field/var references, comparison, boolean,
   concatenation, arithmetic, and parentheses.
9. A runtime error SHALL be caught and surfaced in the message box; it SHALL NOT crash the player.
10. The parser SHALL reject malformed input with a `ScriptSyntaxError` carrying line and column.

## Requirement 7 — Player

**User story:** As a player, I want to explore a stack like a haunted HyperCard deck.

**Acceptance criteria:**

1. The player SHALL render the current card at 512×342 with the stack palette and card background.
2. Clicking a button part SHALL run its `click` handler; opening a card SHALL run the card's
   `openCard` handler.
3. Fields SHALL render their current values and update when scripts set them.
4. Parts SHALL show/hide according to scripts.
5. The player SHALL provide BACK, NEXT, FIRST, LAST, RESET, SOUND, and SHARE controls.
6. The player SHALL show a message box for `answer` and script errors, dismissible by the user.
7. The player SHALL show the stack title, author, and card position.
8. Sound SHALL be optional and synthesized locally; the player SHALL work with sound off.
9. A reset SHALL restore the start card, clear fields and variables, and restore part visibility.
10. The player SHALL be usable on mobile without horizontal overflow.

## Requirement 8 — Share links

**User story:** As an author, I want to send a friend a link that contains the whole story.

**Acceptance criteria:**

1. WHEN SHARE is chosen THEN the app SHALL compress the current stack with lz-string into a
   URL-safe `#/s/<data>` fragment.
2. The share dialog SHALL show the URL, a COPY action, and a native-share action when available.
3. Opening a share link on a clean browser SHALL decode and normalize the stack and open the player.
4. A shared player SHALL show a banner explaining that the stack came from a link.
5. The banner SHALL offer SAVE A COPY, which adds the stack to the local library without breaking
   the link.
6. A damaged or empty share link SHALL show a friendly error and a way back to the library.

## Requirement 9 — Import and export

**User story:** As an author, I want to back up a stack or move it between browsers.

**Acceptance criteria:**

1. EXPORT SHALL download the current stack as a JSON file with a safe filename.
2. IMPORT SHALL accept a JSON file, validate it with `normalizeStack`, and either save it and open
   the editor or show a clear error.
3. Imported stacks SHALL be cloned with a new stack id so they do not overwrite an existing stack.
4. Export/import SHALL preserve cards, parts, scripts, palette, backgrounds, and start card.
5. Invalid JSON and unsupported schema versions SHALL be rejected without changing the library.

## Requirement 10 — Persistence and resilience

**User story:** As an author, I want my work to survive reloads and bad data to be contained.

**Acceptance criteria:**

1. The library SHALL persist under `hypercrypt.library.v1` in `localStorage`.
2. Reads SHALL tolerate missing, corrupt, or non-array data and return an empty library rather than
   crashing.
3. Every read SHALL normalize stacks before returning them to the UI.
4. Writes SHALL report failure rather than throwing into the React tree.
5. The app SHALL remain usable if `localStorage` is unavailable; it may show an error on save.

## Requirement 11 — Visual and responsive design

**User story:** As a visitor, I want the app to feel like a lost 1-bit Macintosh artifact.

**Acceptance criteria:**

1. The canvas SHALL be exactly 512×342 logical pixels with a two-colour palette.
2. The library and editor SHALL use the light “bone” chrome; the player SHALL use the dark
   “midnight” machine with scanlines and a CRT feel.
3. The app SHALL use self-hosted pixel/mono fonts and no external image or font requests.
4. The layout SHALL be usable at 1440px desktop and 390×844 mobile with no horizontal overflow.
5. Buttons, dialogs, toasts, and form controls SHALL share the existing hard-edged visual language.
6. Focus states and keyboard reachability SHALL be preserved.

## Requirement 12 — Quality and delivery

**User story:** As a maintainer, I want a verified, publicly shareable submission.

**Acceptance criteria:**

1. `npm run verify` SHALL pass (TypeScript + Vitest, including fast-check property tests).
2. `npm run build` SHALL succeed.
3. The Hollow House SHALL be playable start to finish with the candle, password, both endings, and
   reset.
4. Share links SHALL round-trip a full stack and open on a clean profile.
5. Import/export SHALL round-trip the sample stack.
6. The app SHALL have zero console errors on the library, player, editor, and mobile routes.
7. The repository SHALL be public, MIT-licensed, and deployable to GitHub Pages.
8. The root `.kiro/` directory SHALL contain the specs, steering, hooks, agent, and optional power.
