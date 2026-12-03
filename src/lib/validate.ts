import type { BackgroundId, Part, PartStyle, PartType, Stack } from '../types'
import { BACKGROUND_IDS } from './backgrounds'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../types'
import { clamp, defaultStyle, uid } from './model'

const PART_TYPES = new Set<PartType>(['button', 'field', 'text', 'rect', 'art'])
const PALETTES = new Set(['bone', 'midnight'])
const ALIGNMENTS = new Set(['left', 'center', 'right'])
const FONTS = new Set(['display', 'mono'])
const BORDERS = new Set(['none', 'single', 'double'])

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function stringValue(value: unknown, fallback: string): string {
  return typeof value === 'string' ? value : fallback
}

function numberValue(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback
}

function booleanValue(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback
}

function normalizeStyle(raw: unknown, type: PartType): PartStyle {
  const base = defaultStyle(type)
  if (!isRecord(raw)) return base
  return {
    font: FONTS.has(raw.font as string) ? (raw.font as PartStyle['font']) : base.font,
    fontSize: clamp(numberValue(raw.fontSize, base.fontSize), 7, 72),
    align: ALIGNMENTS.has(raw.align as string) ? (raw.align as PartStyle['align']) : base.align,
    bold: booleanValue(raw.bold, base.bold),
    invert: booleanValue(raw.invert, base.invert),
    border: BORDERS.has(raw.border as string) ? (raw.border as PartStyle['border']) : base.border,
  }
}

function normalizePart(raw: unknown, seenNames: Set<string>, seenIds: Set<string>): Part | null {
  if (!isRecord(raw)) return null
  const type = PART_TYPES.has(raw.type as PartType) ? (raw.type as PartType) : null
  if (!type) return null
  const width = clamp(numberValue(raw.w, 96), 8, CANVAS_WIDTH)
  const height = clamp(numberValue(raw.h, 32), 8, CANVAS_HEIGHT)
  let name = stringValue(raw.name, type).trim() || type
  let suffix = 2
  const original = name
  while (seenNames.has(name.toLowerCase())) {
    name = `${original} ${suffix}`
    suffix += 1
  }
  seenNames.add(name.toLowerCase())
  let id = stringValue(raw.id, '').trim() || uid('part-')
  if (seenIds.has(id)) id = uid('part-')
  seenIds.add(id)
  return {
    id,
    type,
    name,
    x: clamp(numberValue(raw.x, 24), 0, CANVAS_WIDTH - 8),
    y: clamp(numberValue(raw.y, 24), 0, CANVAS_HEIGHT - 8),
    w: width,
    h: height,
    text: stringValue(raw.text, ''),
    script: stringValue(raw.script, ''),
    visible: booleanValue(raw.visible, true),
    locked: booleanValue(raw.locked, false),
    style: normalizeStyle(raw.style, type),
  }
}

export function normalizeStack(raw: unknown): { stack: Stack | null; error: string | null } {
  if (!isRecord(raw)) return { stack: null, error: 'That file is not a HyperCrypt stack.' }
  if (raw.schemaVersion !== 1) {
    return { stack: null, error: 'Unsupported stack format. Expected schema version 1.' }
  }
  if (!Array.isArray(raw.cards) || raw.cards.length === 0) {
    return { stack: null, error: 'A stack needs at least one card.' }
  }

  const seenCardIds = new Set<string>()
  const cards = []
  for (const rawCard of raw.cards) {
    if (!isRecord(rawCard)) return { stack: null, error: 'A card is malformed.' }
    let cardId = stringValue(rawCard.id, '').trim() || uid('card-')
    if (seenCardIds.has(cardId)) cardId = uid('card-')
    seenCardIds.add(cardId)
    const seenNames = new Set<string>()
    const seenPartIds = new Set<string>()
    const rawParts = Array.isArray(rawCard.parts) ? rawCard.parts : []
    const parts = rawParts
      .map((part) => normalizePart(part, seenNames, seenPartIds))
      .filter((part): part is Part => part !== null)
    const background = BACKGROUND_IDS.has(rawCard.background as BackgroundId)
      ? (rawCard.background as BackgroundId)
      : 'plain'
    cards.push({
      id: cardId,
      name: stringValue(rawCard.name, 'Untitled Card').trim() || 'Untitled Card',
      background,
      parts,
      script: stringValue(rawCard.script, ''),
    })
  }

  const startCandidate = stringValue(raw.startCardId, '')
  const startCardId = cards.some((card) => card.id === startCandidate)
    ? startCandidate
    : cards[0].id

  const title = stringValue(raw.title, 'Untitled Haunting').trim() || 'Untitled Haunting'
  const now = new Date().toISOString()
  return {
    stack: {
      schemaVersion: 1,
      id: stringValue(raw.id, '').trim() || uid('stack-'),
      title,
      author: stringValue(raw.author, '').trim(),
      blurb: stringValue(raw.blurb, '').trim(),
      palette: PALETTES.has(raw.palette as string) ? (raw.palette as Stack['palette']) : 'midnight',
      startCardId,
      cards,
      createdAt: stringValue(raw.createdAt, now),
      updatedAt: stringValue(raw.updatedAt, now),
    },
    error: null,
  }
}

export function validateStack(stack: Stack): string[] {
  const problems: string[] = []
  if (stack.cards.length === 0) problems.push('Stack has no cards.')
  if (!stack.cards.some((card) => card.id === stack.startCardId)) {
    problems.push('Start card does not exist.')
  }
  const cardIds = new Set<string>()
  for (const card of stack.cards) {
    if (cardIds.has(card.id)) problems.push(`Duplicate card id: ${card.id}`)
    cardIds.add(card.id)
    if (!card.name.trim()) problems.push(`Card ${card.id} has no name.`)
    if (card.parts.length > 80) problems.push(`Card "${card.name}" has too many parts.`)
    const partIds = new Set<string>()
    const names = new Set<string>()
    for (const part of card.parts) {
      if (partIds.has(part.id)) problems.push(`Duplicate part id on "${card.name}": ${part.id}`)
      partIds.add(part.id)
      if (names.has(part.name.toLowerCase())) {
        problems.push(`Duplicate part name on "${card.name}": ${part.name}`)
      }
      names.add(part.name.toLowerCase())
      if (part.x < 0 || part.y < 0 || part.x + part.w > CANVAS_WIDTH || part.y + part.h > CANVAS_HEIGHT) {
        problems.push(`Part "${part.name}" on "${card.name}" is outside the 512×342 canvas.`)
      }
      if (part.w < 8 || part.h < 8) problems.push(`Part "${part.name}" is too small.`)
    }
  }
  return problems
}
