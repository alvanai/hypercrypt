# Demo script (target: 2:30, hard cap 3:00)

Setup: have https://alvanai.github.io/hypercrypt/ open in a clean browser window. Second tab ready
on a YouTube upload page or the Devpost form. Optional: show the repo's `.kiro/` folder in VS Code
or Kiro at the very end if time allows.

## 0:00-0:10  Hook
VO: "HyperCard died in 2004. For Kiroween's Resurrection category, we brought it back as a
haunted story engine that runs in a single browser tab. This is HyperCrypt."

Screen: library view. Two stacks visible.

## 0:10-0:35  The Hollow House (play)
VO: "Here's a finished game built inside it. The Hollow House: seven cards, one candle, one
password, two endings."

Screen: click PLAY. Walk the first two cards. Light the candle. Read a hint. Do NOT finish the
game; leave the ending unspoiled.

VO: "Everything you see is a card with parts. Buttons, fields, text, pixel art. No server. The
whole story fits in one link."

## 0:35-1:10  The editor (build)
VO: "And here is where it gets made. Same canvas, now editable."

Screen: click EDIT on The Hollow House. Drag a part. Rename it. Open the card script. Show the
syntax help once.

VO: "Scripts are plain HyperTalk: on click, if the candle is lit, go to the attic. Errors surface
immediately instead of failing silently."

## 1:10-1:45  Stack health (the Kiro pass)
VO: "This panel is the part Kiro actually built."

Screen: open the STACK tab, click RUN CHECK. Show the clean result. Then rename a card to break a
`go to card` reference, run again, show the error, click it to jump to the exact part.

VO: "It checks structure, scripts, and navigation, then jumps you to the exact card or part that
broke. Kiro wrote the module, the tests, and this panel from the spec you see in the repo."

## 1:45-2:10  Sharing
VO: "One click and the whole game is a URL."

Screen: click SHARE on The Hollow House. Copy the link. Open a NEW private/incognito window, paste,
and show the game load with the save-a-copy banner.

VO: "No account, no upload, no server. GitHub Pages hosts the editor; your story rides in the link."

## 2:10-2:30  Close
VO: "HyperCrypt is open source. The repo includes the full Kiro setup: steering, specs, hooks,
and the agent that built the health feature. Links are in the description. Happy haunting."

Screen: repo page, `.kiro/` folder expanded. End.

## Notes
- Total on-screen time about 2:20, leaving room for a slow breath.
- Keep the mouse still during voiceover; move only to demo the thing being described.
- The URL is `https://alvanai.github.io/hypercrypt/`. The repo is
  `https://github.com/alvanai/hypercrypt`.
