# HyperCrypt: raising HyperCard from the dead with two AIs and one honest write-up

*Posted for Kiroween 2026. The project, the source, and the demo are linked at the bottom.*

---

In 1987, Apple shipped HyperCard. It looked like a stack of index cards, but cards could have
buttons, and buttons could have scripts, and suddenly people who had never written a line of code
were shipping interactive stories, databases, and adventure games. Myst was built this way. Then,
over about a decade, it died. Browsers arrived, HyperCard did not, and the idea of "programming
as arranging cards" faded into nostalgia.

For Kiroween's Resurrection category, we brought it back as a haunted creative tool and called it
HyperCrypt.

## What HyperCrypt is

HyperCrypt is a browser-native HyperCard for spooky interactive fiction. You get the original
512x342 one-bit Macintosh canvas. You lay out cards, drop on buttons, fields, text, and pixel art,
and wire them up with a small HyperTalk-style language:

```
on click
  if var "candles" is 0 then
    answer "It is too dark to see."
  else
    go to card "The Attic"
  end if
end click
```

There is no server and no account. The whole stack is compressed into the share link, so a static
GitHub Pages site can host an unlimited number of games. Two sample stories ship in the library:
The Hollow House, a seven-card puzzle with a candle, a password, and two endings, and The Locked
Door, a two-card tutorial. (The password is RAVEN.)

## The honest part: two AIs built this

The hackathon requires a genuine Kiro workflow and an honest description of how AI was used. So
here is the exact split, because we think the provenance is the interesting part.

**OpenCode built the core app.** The engine (a real tokenizer, parser, and interpreter for the
HyperTalk dialect), the data layer, the editor with drag and drop, the player, the one-bit visual
system, and the first QA passes were all built in OpenCode.

**Kiro then did the parts Kiro is actually for.** The repo's `.kiro/` directory is committed on
purpose:

- **Steering**: six files that encode the project's durable rules (product, tech, structure, the
  script language, visual design, testing).
- **Specs**: an as-built spec documenting the MVP, and an active `stack-health` spec with
  requirements, design, and tasks.
- **Hooks**: verify-on-save (runs `npm run verify` after any TS/TSX edit), build-on-stop, a
  session-context hook, and a guard that blocks the agent from rewriting its own steering.
- **An agent and a power**: a `stack-doctor` maintainer profile and a local plugin with a
  stack-health skill.
- **The Stack Health feature itself**: the health module, twenty-two tests, and the editor panel
  were implemented by Kiro, working through the spec's tasks file and checking the boxes as it
  went.

The commit history shows which pass did what. The README says the same thing in one paragraph.
No claim is made that Kiro wrote code it did not write.

## Why the split mattered

Spec-driven development works best when the spec describes real code. Because the engine, data
model, and editor already existed, the `stack-health` spec could be concrete: "parse every card
and part script with `parseScript`, attach the line number, flag `go to card` targets that do not
resolve." Kiro's implementation landed clean on the first pass. The hooks then did the boring
work: every save re-ran the tests, and the end of the session re-ran the build.

The one-bit constraint did the same thing for the design. When the only choices are bone and
midnight, you stop debating pixels and start shipping.

## Try it, and judge it

- **Play it:** https://alvanai.github.io/hypercrypt/
- **Source:** https://github.com/alvanai/hypercrypt
- **Demo video:** (link when live)
- **Built with:** React 19, TypeScript, Vite, Tailwind, Vitest, lz-string, GitHub Pages, Kiro IDE,
  and OpenCode.

If you open the repo in Kiro, the whole kit loads: the steering, the specs, the hooks, and the
agent. That is the submission. Happy haunting.
