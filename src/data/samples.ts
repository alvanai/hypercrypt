import type { BackgroundId, Card, Part, PartStyle, PartType, Stack } from '../types'
import { defaultStyle } from '../lib/model'

interface PartOptions extends Partial<Omit<Part, 'style'>> {
  style?: Partial<PartStyle>
}

function part(type: PartType, id: string, name: string, options: PartOptions = {}): Part {
  const { style, ...rest } = options
  return {
    id,
    type,
    name,
    x: 32,
    y: 32,
    w: 160,
    h: 32,
    text: '',
    script: '',
    visible: true,
    locked: false,
    ...rest,
    style: { ...defaultStyle(type), ...style },
  }
}

function card(
  id: string,
  name: string,
  background: BackgroundId,
  parts: Part[],
  script = '',
): Card {
  return { id, name, background, parts, script }
}

const statusStyle: Partial<PartStyle> = { font: 'mono', fontSize: 9, border: 'none', align: 'left' }

const statusScript = `on openCard
  if inventory contains "candle" then
    put "INVENTORY: A CANDLE" into field "status"
  else
    put "INVENTORY: EMPTY" into field "status"
  end if
end openCard`

function statusField(id: string): Part {
  return part('field', id, 'status', {
    x: 32,
    y: 306,
    w: 280,
    h: 16,
    text: '',
    style: statusStyle,
  })
}

const foyer = card(
  'card-foyer',
  'Foyer',
  'stars',
  [
    part('text', 'foyer-title', 'title', {
      x: 32,
      y: 28,
      w: 300,
      h: 98,
      text: 'THE HOLLOW\nHOUSE',
      style: { font: 'display', fontSize: 34, align: 'left' },
    }),
    part('text', 'foyer-subtitle', 'subtitle', {
      x: 36,
      y: 130,
      w: 280,
      h: 16,
      text: 'A HYPERCRYPT STACK / SEVEN CARDS',
      style: { font: 'mono', fontSize: 9, align: 'left' },
    }),
    part('text', 'foyer-body', 'body', {
      x: 34,
      y: 158,
      w: 268,
      h: 66,
      text: 'The door shut behind you.\nSomewhere upstairs, a candle\nis burning.',
      style: { font: 'mono', fontSize: 13, align: 'left' },
    }),
    part('art', 'foyer-house', 'house', {
      x: 322,
      y: 64,
      w: 152,
      h: 152,
      text: 'house',
      style: { border: 'none' },
    }),
    part('art', 'foyer-bat', 'bat', {
      x: 286,
      y: 224,
      w: 52,
      h: 52,
      text: 'bat',
      style: { border: 'none' },
    }),
    part('button', 'foyer-enter', 'Enter the house', {
      x: 34,
      y: 238,
      w: 190,
      h: 38,
      text: 'ENTER THE HOUSE',
      script: `on click
  go to card "Parlor"
end click`,
      style: { font: 'display', fontSize: 11, align: 'center', invert: true, bold: true },
    }),
    part('button', 'foyer-note', 'Read the note', {
      x: 34,
      y: 284,
      w: 150,
      h: 32,
      text: 'READ THE NOTE',
      script: `on click
  answer "A note in a dead hand: \\"The house answers to its own name.\\""
end click`,
      style: { font: 'display', fontSize: 9, align: 'center' },
    }),
    part('field', 'foyer-status', 'status', {
      x: 232,
      y: 310,
      w: 248,
      h: 16,
      text: '',
      style: { ...statusStyle, align: 'right' },
    }),
  ],
  `on openCard
  put "SOMETHING IS LISTENING" into field "status"
end openCard`,
)

const parlor = card(
  'card-parlor',
  'Parlor',
  'dots',
  [
    part('text', 'parlor-title', 'title', {
      x: 32,
      y: 28,
      w: 300,
      h: 48,
      text: 'THE PARLOR',
      style: { font: 'display', fontSize: 30, align: 'left' },
    }),
    part('text', 'parlor-body', 'body', {
      x: 32,
      y: 94,
      w: 258,
      h: 90,
      text: "Cold ash. A cabinet leans\nagainst the wall. Its door is\nopen a finger's width.",
      style: { font: 'mono', fontSize: 13, align: 'left' },
    }),
    part('art', 'parlor-door', 'cabinet', {
      x: 342,
      y: 64,
      w: 104,
      h: 104,
      text: 'door',
      style: { border: 'none' },
    }),
    part('text', 'parlor-label', 'cabinet label', {
      x: 322,
      y: 172,
      w: 144,
      h: 14,
      text: 'THE CABINET',
      style: { font: 'mono', fontSize: 9, align: 'center' },
    }),
    part('button', 'parlor-search', 'Search the cabinet', {
      x: 310,
      y: 198,
      w: 178,
      h: 38,
      text: 'SEARCH THE CABINET',
      script: `on click
  if inventory contains "candle" then
    answer "Only dust now."
  else
    put "candle" into inventory
    put "INVENTORY: A CANDLE" into field "status"
    answer "You find a candle, still warm."
  end if
end click`,
      style: { font: 'display', fontSize: 9, align: 'center' },
    }),
    part('button', 'parlor-hall', 'To the hall', {
      x: 310,
      y: 246,
      w: 178,
      h: 38,
      text: 'TO THE HALL',
      script: `on click
  go to card "Hall"
end click`,
      style: { font: 'display', fontSize: 10, align: 'center', invert: true, bold: true },
    }),
    part('button', 'parlor-back', 'Back to foyer', {
      x: 32,
      y: 272,
      w: 106,
      h: 30,
      text: 'BACK',
      script: `on click
  go to card "Foyer"
end click`,
      style: { font: 'display', fontSize: 9, align: 'center' },
    }),
    statusField('parlor-status'),
  ],
  statusScript,
)

const hall = card(
  'card-hall',
  'Hall',
  'brick',
  [
    part('text', 'hall-title', 'title', {
      x: 32,
      y: 28,
      w: 300,
      h: 48,
      text: 'THE HALL',
      style: { font: 'display', fontSize: 30, align: 'left' },
    }),
    part('text', 'hall-body', 'body', {
      x: 32,
      y: 102,
      w: 260,
      h: 90,
      text: 'The staircase climbs into a\ndarkness that feels wet.\nSomething above you breathes.',
      style: { font: 'mono', fontSize: 13, align: 'left' },
    }),
    part('art', 'hall-door', 'stairs', {
      x: 346,
      y: 74,
      w: 120,
      h: 120,
      text: 'door',
      style: { border: 'none' },
    }),
    part('text', 'hall-label', 'stairs label', {
      x: 330,
      y: 198,
      w: 150,
      h: 14,
      text: 'THE STAIRCASE',
      style: { font: 'mono', fontSize: 9, align: 'center' },
    }),
    part('button', 'hall-climb', 'Climb the stairs', {
      x: 310,
      y: 228,
      w: 178,
      h: 40,
      text: 'CLIMB THE STAIRS',
      script: `on click
  if inventory contains "candle" then
    go to card "Landing"
  else
    answer "It is too dark. You need a light."
  end if
end click`,
      style: { font: 'display', fontSize: 10, align: 'center', invert: true, bold: true },
    }),
    part('button', 'hall-back', 'Back to parlor', {
      x: 32,
      y: 278,
      w: 106,
      h: 30,
      text: 'BACK',
      script: `on click
  go to card "Parlor"
end click`,
      style: { font: 'display', fontSize: 9, align: 'center' },
    }),
    statusField('hall-status'),
  ],
  statusScript,
)

const landing = card(
  'card-landing',
  'Landing',
  'grid',
  [
    part('text', 'landing-title', 'title', {
      x: 32,
      y: 28,
      w: 300,
      h: 48,
      text: 'THE LANDING',
      style: { font: 'display', fontSize: 30, align: 'left' },
    }),
    part('text', 'landing-body', 'body', {
      x: 32,
      y: 92,
      w: 270,
      h: 76,
      text: 'Three doors. Only the attic\nhas a mouth. A brass slot\nwaits for a word.',
      style: { font: 'mono', fontSize: 13, align: 'left' },
    }),
    part('art', 'landing-door', 'attic door', {
      x: 344,
      y: 62,
      w: 112,
      h: 128,
      text: 'door',
      style: { border: 'none' },
    }),
    part('text', 'landing-prompt', 'slot label', {
      x: 32,
      y: 178,
      w: 280,
      h: 14,
      text: "SPEAK THE HOUSE'S NAME",
      style: { font: 'mono', fontSize: 9, align: 'left' },
    }),
    part('field', 'landing-password', 'password', {
      x: 32,
      y: 198,
      w: 244,
      h: 38,
      text: '',
      style: { font: 'mono', fontSize: 18, align: 'center', border: 'double' },
    }),
    part('button', 'landing-speak', 'Speak', {
      x: 32,
      y: 252,
      w: 118,
      h: 36,
      text: 'SPEAK',
      script: `on click
  if field "password" is "HOLLOW" then
    go to card "Attic"
  else
    put "" into field "password"
    answer "The house laughs. That was not its name."
  end if
end click`,
      style: { font: 'display', fontSize: 10, align: 'center', invert: true, bold: true },
    }),
    part('button', 'landing-back', 'Back to hall', {
      x: 162,
      y: 252,
      w: 114,
      h: 36,
      text: 'BACK',
      script: `on click
  go to card "Hall"
end click`,
      style: { font: 'display', fontSize: 9, align: 'center' },
    }),
    statusField('landing-status'),
  ],
  statusScript,
)

const attic = card(
  'card-attic',
  'Attic',
  'spider',
  [
    part('text', 'attic-title', 'title', {
      x: 32,
      y: 28,
      w: 300,
      h: 48,
      text: 'THE ATTIC',
      style: { font: 'display', fontSize: 30, align: 'left' },
    }),
    part('text', 'attic-body', 'body', {
      x: 32,
      y: 92,
      w: 260,
      h: 88,
      text: 'A figure made of candle smoke\nturns toward you. It has no\nface, but it is listening.',
      style: { font: 'mono', fontSize: 13, align: 'left' },
    }),
    part('art', 'attic-ghost', 'ghost', {
      x: 342,
      y: 48,
      w: 132,
      h: 132,
      text: 'ghost',
      style: { border: 'none' },
    }),
    part('text', 'attic-prompt', 'name label', {
      x: 32,
      y: 182,
      w: 250,
      h: 14,
      text: 'WHAT IS YOUR NAME?',
      style: { font: 'mono', fontSize: 9, align: 'left' },
    }),
    part('field', 'attic-name', 'yourName', {
      x: 32,
      y: 202,
      w: 240,
      h: 34,
      text: '',
      style: { font: 'mono', fontSize: 16, align: 'left', border: 'single' },
    }),
    part('button', 'attic-give', 'Give it your name', {
      x: 32,
      y: 250,
      w: 190,
      h: 38,
      text: 'GIVE IT YOUR NAME',
      script: `on click
  if field "yourName" is "" then
    answer "It is waiting for a name."
  else
    put field "yourName" into guest
    go to card "Keeps You"
  end if
end click`,
      style: { font: 'display', fontSize: 9, align: 'center', invert: true, bold: true },
    }),
    part('button', 'attic-snuff', 'Snuff the candle', {
      x: 232,
      y: 250,
      w: 168,
      h: 38,
      text: 'SNUFF THE CANDLE',
      script: `on click
  go to card "Dawn"
end click`,
      style: { font: 'display', fontSize: 9, align: 'center' },
    }),
    statusField('attic-status'),
  ],
  statusScript,
)

const keepsYou = card(
  'card-keeps',
  'Keeps You',
  'checker',
  [
    part('text', 'keeps-title', 'title', {
      x: 32,
      y: 32,
      w: 320,
      h: 128,
      text: 'THE HOUSE\nKEEPS YOU',
      style: { font: 'display', fontSize: 38, align: 'left' },
    }),
    part('art', 'keeps-skull', 'skull', {
      x: 366,
      y: 62,
      w: 110,
      h: 110,
      text: 'skull',
      style: { border: 'none' },
    }),
    part('field', 'keeps-epitaph', 'epitaph', {
      x: 32,
      y: 176,
      w: 310,
      h: 70,
      text: '',
      style: { font: 'mono', fontSize: 14, align: 'left', border: 'none' },
    }),
    part('button', 'keeps-again', 'Begin again', {
      x: 32,
      y: 266,
      w: 180,
      h: 38,
      text: 'BEGIN AGAIN',
      script: `on click
  put "" into inventory
  put "" into guest
  go to card "Foyer"
end click`,
      style: { font: 'display', fontSize: 10, align: 'center', invert: true, bold: true },
    }),
    part('text', 'keeps-ending', 'ending label', {
      x: 32,
      y: 314,
      w: 220,
      h: 14,
      text: 'ENDING 1 OF 2',
      style: { font: 'mono', fontSize: 9, align: 'left' },
    }),
  ],
  `on openCard
  if guest is "" then
    put "The house keeps another name." into field "epitaph"
  else
    put "The house keeps " & guest & " forever." into field "epitaph"
  end if
end openCard`,
)

const dawn = card(
  'card-dawn',
  'Dawn',
  'waves',
  [
    part('text', 'dawn-title', 'title', {
      x: 32,
      y: 32,
      w: 300,
      h: 58,
      text: 'DAWN',
      style: { font: 'display', fontSize: 38, align: 'left' },
    }),
    part('art', 'dawn-moon', 'moon', {
      x: 370,
      y: 62,
      w: 104,
      h: 104,
      text: 'moon',
      style: { border: 'none' },
    }),
    part('field', 'dawn-epitaph', 'epitaph', {
      x: 32,
      y: 150,
      w: 310,
      h: 70,
      text: '',
      style: { font: 'mono', fontSize: 14, align: 'left', border: 'none' },
    }),
    part('button', 'dawn-again', 'Begin again', {
      x: 32,
      y: 264,
      w: 180,
      h: 38,
      text: 'BEGIN AGAIN',
      script: `on click
  put "" into inventory
  put "" into guest
  go to card "Foyer"
end click`,
      style: { font: 'display', fontSize: 10, align: 'center', invert: true, bold: true },
    }),
    part('text', 'dawn-ending', 'ending label', {
      x: 32,
      y: 314,
      w: 220,
      h: 14,
      text: 'ENDING 2 OF 2',
      style: { font: 'mono', fontSize: 9, align: 'left' },
    }),
  ],
  `on openCard
  put "You leave before dawn. The house keeps your shadow." into field "epitaph"
end openCard`,
)

export const hollowHouse: Stack = {
  schemaVersion: 1,
  id: 'sample-hollow-house',
  title: 'The Hollow House',
  author: 'HyperCrypt',
  blurb: 'A seven-card haunted-house puzzle. Find the candle. Learn the name. Meet what waits in the attic.',
  palette: 'midnight',
  startCardId: 'card-foyer',
  cards: [foyer, parlor, hall, landing, attic, keepsYou, dawn],
  createdAt: '2026-10-30T00:00:00.000Z',
  updatedAt: '2026-10-30T00:00:00.000Z',
}

const lockedDoor = card(
  'card-locked-door',
  'The Door',
  'noise',
  [
    part('text', 'locked-title', 'title', {
      x: 32,
      y: 34,
      w: 300,
      h: 110,
      text: 'THE LOCKED\nDOOR',
      style: { font: 'display', fontSize: 34, align: 'left' },
    }),
    part('text', 'locked-body', 'body', {
      x: 34,
      y: 156,
      w: 270,
      h: 64,
      text: 'A tiny starter stack. Type\nRAVEN into the brass slot\nand see what happens.',
      style: { font: 'mono', fontSize: 13, align: 'left' },
    }),
    part('art', 'locked-door', 'door', {
      x: 356,
      y: 62,
      w: 110,
      h: 110,
      text: 'door',
      style: { border: 'none' },
    }),
    part('field', 'locked-password', 'password', {
      x: 34,
      y: 230,
      w: 220,
      h: 34,
      text: '',
      style: { font: 'mono', fontSize: 16, align: 'center', border: 'double' },
    }),
    part('button', 'locked-try', 'Try the lock', {
      x: 270,
      y: 230,
      w: 120,
      h: 34,
      text: 'TRY IT',
      script: `on click
  if field "password" is "RAVEN" then
    go to card "Beyond"
  else
    answer "The lock holds. The raven watches."
  end if
end click`,
      style: { font: 'display', fontSize: 9, align: 'center', invert: true, bold: true },
    }),
    part('text', 'locked-hint', 'hint', {
      x: 34,
      y: 292,
      w: 320,
      h: 14,
      text: 'HINT: THE BIRD ON THE DOOR KNOWS THE WORD.',
      style: { font: 'mono', fontSize: 9, align: 'left' },
    }),
  ],
  `on openCard
  put "" into field "password"
end openCard`,
)

const beyond = card(
  'card-beyond',
  'Beyond',
  'stars',
  [
    part('text', 'beyond-title', 'title', {
      x: 32,
      y: 34,
      w: 320,
      h: 108,
      text: "YOU'RE\nTHROUGH",
      style: { font: 'display', fontSize: 38, align: 'left' },
    }),
    part('art', 'beyond-raven', 'raven', {
      x: 360,
      y: 58,
      w: 110,
      h: 110,
      text: 'raven',
      style: { border: 'none' },
    }),
    part('text', 'beyond-body', 'body', {
      x: 34,
      y: 156,
      w: 300,
      h: 70,
      text: 'That is the whole trick: a card,\na field, a button, and one line\nof HyperTalk. Now make it yours.',
      style: { font: 'mono', fontSize: 13, align: 'left' },
    }),
    part('button', 'beyond-back', 'Back to start', {
      x: 34,
      y: 250,
      w: 160,
      h: 36,
      text: 'BACK TO START',
      script: `on click
  go to card "The Door"
end click`,
      style: { font: 'display', fontSize: 9, align: 'center', invert: true, bold: true },
    }),
    part('text', 'beyond-tip', 'tip', {
      x: 34,
      y: 302,
      w: 360,
      h: 14,
      text: 'TIP: OPEN THE SCRIPT INSPECTOR AND CHANGE THE WORD.',
      style: { font: 'mono', fontSize: 9, align: 'left' },
    }),
  ],
)

export const lockedDoorStack: Stack = {
  schemaVersion: 1,
  id: 'sample-locked-door',
  title: 'The Locked Door',
  author: 'HyperCrypt',
  blurb: 'A two-card starter. One field, one button, one secret word. The smallest haunted house we could build.',
  palette: 'midnight',
  startCardId: 'card-locked-door',
  cards: [lockedDoor, beyond],
  createdAt: '2026-10-30T00:00:00.000Z',
  updatedAt: '2026-10-30T00:00:00.000Z',
}

export const samples: Stack[] = [hollowHouse, lockedDoorStack]
