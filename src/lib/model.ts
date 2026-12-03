import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  type BackgroundId,
  type Card,
  type Palette,
  type Part,
  type PartStyle,
  type PartType,
  type Stack,
} from '../types'

const counters = new Map<string, number>()

export function uid(prefix = ''): string {
  const cryptoApi = globalThis.crypto
  if (cryptoApi && 'randomUUID' in cryptoApi) {
    return `${prefix}${cryptoApi.randomUUID().replace(/-/g, '').slice(0, 12)}`
  }
  const next = (counters.get(prefix) ?? 0) + 1
  counters.set(prefix, next)
  return `${prefix}${Date.now().toString(36)}${next.toString(36)}`
}

const PART_META: Record<
  PartType,
  { label: string; width: number; height: number; text: string; style: Partial<PartStyle> }
> = {
  button: {
    label: 'Button',
    width: 136,
    height: 36,
    text: 'Knock',
    style: { font: 'display', fontSize: 12, align: 'center', border: 'single', bold: false, invert: false },
  },
  field: {
    label: 'Field',
    width: 224,
    height: 64,
    text: '',
    style: { font: 'mono', fontSize: 13, align: 'left', border: 'single', bold: false, invert: false },
  },
  text: {
    label: 'Text',
    width: 280,
    height: 34,
    text: 'A line of text from the other side.',
    style: { font: 'display', fontSize: 18, align: 'left', border: 'none', bold: false, invert: false },
  },
  rect: {
    label: 'Box',
    width: 180,
    height: 80,
    text: '',
    style: { font: 'mono', fontSize: 12, align: 'left', border: 'double', bold: false, invert: false },
  },
  art: {
    label: 'Art',
    width: 96,
    height: 96,
    text: 'ghost',
    style: { font: 'mono', fontSize: 12, align: 'center', border: 'none', bold: false, invert: false },
  },
}

export const PART_LABELS: Record<PartType, string> = {
  button: 'Button',
  field: 'Field',
  text: 'Text',
  rect: 'Box',
  art: 'Art',
}

export function defaultStyle(type: PartType): PartStyle {
  return {
    font: 'mono',
    fontSize: 13,
    align: 'left',
    bold: false,
    invert: false,
    border: 'none',
    ...PART_META[type].style,
  }
}

function uniqueName(parts: Part[], base: string): string {
  const names = new Set(parts.map((part) => part.name.toLowerCase()))
  if (!names.has(base.toLowerCase())) return base
  let index = 2
  while (names.has(`${base} ${index}`.toLowerCase())) index += 1
  return `${base} ${index}`
}

export function createPart(type: PartType, parts: Part[] = [], overrides: Partial<Part> = {}): Part {
  const meta = PART_META[type]
  const width = overrides.w ?? meta.width
  const height = overrides.h ?? meta.height
  const stagger = (parts.length % 6) * 12
  const x = overrides.x ?? Math.round((CANVAS_WIDTH - width) / 2) + stagger
  const y = overrides.y ?? Math.round((CANVAS_HEIGHT - height) / 2) + stagger
  return {
    id: uid('part-'),
    type,
    name: uniqueName(parts, meta.label),
    x: clamp(x, 0, CANVAS_WIDTH - 8),
    y: clamp(y, 0, CANVAS_HEIGHT - 8),
    w: clamp(width, 8, CANVAS_WIDTH),
    h: clamp(height, 8, CANVAS_HEIGHT),
    text: meta.text,
    script: '',
    visible: true,
    locked: false,
    style: defaultStyle(type),
    ...overrides,
  }
}

export function createCard(name: string, palette: Palette, overrides: Partial<Card> = {}): Card {
  return {
    id: uid('card-'),
    name,
    background: palette === 'midnight' ? 'stars' : 'dots',
    parts: [],
    script: '',
    ...overrides,
  }
}

export function createStack(title: string, author = ''): Stack {
  const card = createCard('Card 1', 'midnight')
  const now = new Date().toISOString()
  return {
    schemaVersion: 1,
    id: uid('stack-'),
    title: title.trim() || 'Untitled Haunting',
    author: author.trim(),
    blurb: 'A new stack, waiting for a story.',
    palette: 'midnight',
    startCardId: card.id,
    cards: [card],
    createdAt: now,
    updatedAt: now,
  }
}

export function cloneStack(stack: Stack): Stack {
  if (typeof structuredClone === 'function') return structuredClone(stack)
  return JSON.parse(JSON.stringify(stack)) as Stack
}

export function cloneAsNew(stack: Stack, title = stack.title): Stack {
  const cloned = cloneStack(stack)
  const now = new Date().toISOString()
  const oldStart = cloned.startCardId
  cloned.id = uid('stack-')
  cloned.title = title
  cloned.createdAt = now
  cloned.updatedAt = now
  cloned.cards = cloned.cards.map((card) => {
    const cardId = uid('card-')
    const parts = card.parts.map((part) => ({ ...part, id: uid('part-') }))
    if (card.id === oldStart) cloned.startCardId = cardId
    return { ...card, id: cardId, parts }
  })
  return cloned
}

export function findCard(stack: Stack, cardId: string): Card {
  return stack.cards.find((card) => card.id === cardId) ?? stack.cards[0]
}

export function touch(stack: Stack): Stack {
  return { ...stack, updatedAt: new Date().toISOString() }
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60)
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function cardIndex(stack: Stack, cardId: string): number {
  return Math.max(
    0,
    stack.cards.findIndex((card) => card.id === cardId),
  )
}

export function backgroundForPalette(palette: Palette): BackgroundId {
  return palette === 'midnight' ? 'stars' : 'dots'
}
