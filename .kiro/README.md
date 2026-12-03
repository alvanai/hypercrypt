# HyperCrypt × Kiro

This directory is the project's durable Kiro kit. It is committed to the repository on purpose:
Kiroween judges and future maintainers should be able to open the project in Kiro and see the same
context, specs, and guardrails that shaped the post-MVP pass.

## What is here

```text
.kiro/
├── agents/
│   └── stack-doctor.md          # Custom agent: careful HyperCrypt maintainer
├── hooks/
│   ├── build-on-stop.json       # Agent Stop → npm run build
│   ├── protect-steering.json    # PreToolUse → block writes to steering/hooks
│   ├── session-context.json     # SessionStart → project + git context
│   └── verify-on-save.json      # PostFileSave → npm run verify
├── powers/
│   └── hypercrypt-stack-doctor/ # Optional Agent Plugins power + stack-health skill
├── specs/
│   ├── hypercrypt-mvp/          # As-built MVP requirements, design, tasks
│   └── stack-health/            # Active post-MVP spec (editor health panel + tests)
└── steering/
    ├── product.md               # Always: product pillars, audience, done criteria
    ├── tech.md                  # Always: stack, commands, runtime constraints
    ├── structure.md             # Always: tree, data flow, where to change what
    ├── script-language.md       # FileMatch: engine invariants and grammar
    ├── testing.md               # FileMatch: test strategy and manual QA
    └── visual-design.md         # FileMatch: 1-bit canvas and responsive rules
```

## How to use it

1. Open `C:\Users\allan\hypercrypt` (or your clone) in Kiro. Steering loads automatically; the
   `SessionStart` hook prints the project and git context.
2. Open the **Specs** panel and choose `stack-health`, or run `/spec stack-health` in a Kiro session.
   The tasks are intentionally unchecked for the real Kiro pass.
3. Let Kiro implement the tasks. Saving a `.ts`/`.tsx` file triggers `npm run verify`; the end of an
   agent turn triggers `npm run build`. The guard blocks attempts to rewrite steering or hooks.
4. Select the `stack-doctor` agent for review work if you want the stricter maintenance prompt.
5. Optional: install the local power from `.kiro/powers/hypercrypt-stack-doctor` via
   **Powers → Add Custom Power → Import power from a folder**. It adds the `stack-health` skill.

## Hook requirements

- `node` and `npm` must be on `PATH` for the Kiro session. The project was built with Node 26 at
  `C:\Users\allan\Tools\node`; restart Kiro after changing the user `PATH`.
- Hooks run from the project root. `npm run verify` takes a few seconds; `npm run build` takes a few
  more. The timeouts are 180s and 240s.
- File hooks respond to agent edits, not manual editor saves.
- The `protect-steering` hook exits with code 2 to block a write. It intentionally does **not**
  protect `tasks.md`, so Kiro can update spec checkboxes.

## Honest Kiro usage

The core app (engine, data layer, UI, styles, QA) was built in OpenCode before this kit existed. The
Kiro pass is the real `stack-health` feature: specs, steering, hooks, and the stack-doctor agent are
used to implement and verify it in Kiro. The README and submission write-up distinguish the two
passes; no claim is made that Kiro wrote code it did not write.

## Troubleshooting

- **Hook says `npm` is not recognized:** open a new terminal/Kiro window after updating `PATH`, or
  run `npm run verify` once manually to confirm the toolchain.
- **Hook output is noisy:** a failing test is the point. Read the first failure, fix it, and save
  again.
- **Guard blocks a legitimate steering edit:** make the edit manually with the human, or temporarily
  disable the hook in the Kiro Hooks panel. Do not delete the hook from the repo.
- **Power does not appear:** use **Add Custom Power → Import power from a folder** and select the
  `hypercrypt-stack-doctor` directory (the one containing `plugin.json`).
