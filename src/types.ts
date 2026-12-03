export const CANVAS_WIDTH = 512
export const CANVAS_HEIGHT = 342

export type Palette = 'bone' | 'midnight'

export type BackgroundId =
  | 'plain'
  | 'dots'
  | 'grid'
  | 'brick'
  | 'checker'
  | 'waves'
  | 'noise'
  | 'stars'
  | 'spider'

export type PartType = 'button' | 'field' | 'text' | 'rect' | 'art'

export type PartFont = 'display' | 'mono'

export type PartAlign = 'left' | 'center' | 'right'

export type PartBorder = 'none' | 'single' | 'double'

export interface PartStyle {
  font: PartFont
  fontSize: number
  align: PartAlign
  bold: boolean
  invert: boolean
  border: PartBorder
}

export interface Part {
  id: string
  type: PartType
  name: string
  x: number
  y: number
  w: number
  h: number
  /** Label for buttons/text, default content for fields, sprite id for art. */
  text: string
  script: string
  visible: boolean
  locked: boolean
  style: PartStyle
}

export interface Card {
  id: string
  name: string
  background: BackgroundId
  parts: Part[]
  script: string
}

export interface Stack {
  schemaVersion: 1
  id: string
  title: string
  author: string
  blurb: string
  palette: Palette
  startCardId: string
  cards: Card[]
  createdAt: string
  updatedAt: string
}

export type ScriptEvent = 'click' | 'openCard'

export interface ScriptServices {
  card: Card
  stack: Stack
  getField(name: string): string
  setField(name: string, value: string): void
  getVar(name: string): string
  setVar(name: string, value: string): void
  setPartVisible(name: string, visible: boolean): void
  go(target: string): void
  answer(message: string): void
  play(sound: string): void
}
