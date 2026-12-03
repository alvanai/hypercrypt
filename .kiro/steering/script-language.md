---
inclusion: fileMatch
fileMatchPattern: ["src/lib/script/**/*.ts", "src/data/**/*.ts", "src/components/Editor.tsx", "src/components/Player.tsx"]
---

# HyperTalk engine steering

## Pipeline

`tokenize(source)` → `parseScript(source)` → `Program` → `executeScript(program, event, services)`.

- `src/lib/script/tokenizer.ts` owns `ScriptSyntaxError`, token positions, and string/number lexing.
- `src/lib/script/parser.ts` builds `Program { handlers, topLevel }` and a `Stmt` tree.
- `src/lib/script/interpreter.ts` executes a handler (or top-level statements) against
  `ScriptServices`.
- `getParsedProgram(source)` caches parses by source text. Use it in UI code instead of parsing on
  every render.
- `formatScriptError(error)` produces the one-line message shown to authors.

## Language surface

Supported handlers:

```hypertalk
on click
  ...
end click

on openCard
  ...
end openCard
```

Supported statements:

```hypertalk
go to card "The Cellar"
go next
go prev
go first
go last
go "The Cellar"

put "value" into field "Inventory"
put field "Name" & " the Bold" into var "Hero"
add 1 to var "candles"
subtract 1 from var "candles"

show part "Matches"
hide part "Matches"

answer "The door will not budge."
play "creak"

if var "candles" is 3 then
  answer "The room is bright."
else
  answer "It is too dark."
end if
```

Expressions support string/number literals, `field "Name"`, `var "name"`, `not`, unary minus,
`and`, `or`, `is`, `is not`, `contains`, `does not contain`, `=`, `<>`, `>`, `<`, `>=`, `<=`, `&`,
`+`, `-`, `*`, `/`, and parentheses. Strings use double quotes. `&` concatenates and coerces to
text.

## Invariants

- Keywords are case-insensitive. Handler names are stored **lowercase** in `Program.handlers`.
  Any UI that compares an event name must lowercase it first (`handlers.includes(eventName.toLowerCase())`).
- Part and field lookups are case-insensitive on names inside a card.
- `go to card "X"` matches a card name case-insensitively, then a card id. A miss produces a
  script error, not a crash.
- `go next` / `go prev` clamp at the deck edges. `go first` / `go last` jump to the ends.
- Variables are per-player session, not per-stack. They reset when the player resets.
- Fields live on the current card and are reset with the stack.
- A script error is caught by the interpreter and surfaced in the message box. It must never take
  down the player or leave a blank screen.
- The interpreter must remain deterministic and side-effect-free outside the provided services.

## Parser and interpreter testing

- Every new statement or expression needs a parser test and an interpreter test.
- Keep the fast-check property tests: parsing arbitrary text must either return a `Program` or a
  `ScriptSyntaxError`, never throw an unexpected exception.
- Run `npm run verify` after engine changes.
- If a syntax error message changes, update `ScriptHelp` and the editor badge text together.

## Authoring UX

- The editor shows a live `ON OPENCARD` / `ON CLICK` badge when the parsed program contains the
  handler for the selected event.
- Parse errors are shown inline with line and column. Do not silently swallow them.
- The script help dialog is the author-facing reference. Keep it in sync with the parser.
