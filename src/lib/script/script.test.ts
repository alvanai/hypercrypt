import { describe, expect, it } from 'vitest'
import fc from 'fast-check'
import type { Card, Part, Stack } from '../../types'
import { samples } from '../../data/samples'
import { executeScript, parseScript } from './index'
import { tokenize } from './tokenizer'

function field(name: string, text = ''): Part {
  return {
    id: `part-${name}`,
    type: 'field',
    name,
    x: 10,
    y: 10,
    w: 100,
    h: 30,
    text,
    script: '',
    visible: true,
    locked: false,
    style: {
      font: 'mono',
      fontSize: 12,
      align: 'left',
      bold: false,
      invert: false,
      border: 'single',
    },
  }
}

function makeStack(cardNames = ['One', 'Two', 'Three']): Stack {
  const cards: Card[] = cardNames.map((name, index) => ({
    id: `card-${index}`,
    name,
    background: 'plain',
    parts: [field('note'), field('count', '0'), field('code')],
    script: '',
  }))
  return {
    schemaVersion: 1,
    id: 'stack-test',
    title: 'Test',
    author: '',
    blurb: '',
    palette: 'midnight',
    startCardId: cards[0].id,
    cards,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  }
}

interface Harness {
  fields: Map<string, string>
  vars: Map<string, string>
  hidden: Set<string>
  answers: string[]
  sounds: string[]
  visited: string[]
}

function run(
  source: string,
  event: string,
  options: { stack?: Stack; cardId?: string; fields?: Record<string, string> } = {},
) {
  const stack = options.stack ?? makeStack()
  const card = stack.cards.find((item) => item.id === (options.cardId ?? stack.startCardId)) ?? stack.cards[0]
  const harness: Harness = {
    fields: new Map(Object.entries(options.fields ?? {})),
    vars: new Map(),
    hidden: new Set(),
    answers: [],
    sounds: [],
    visited: [],
  }

  const result = executeScript(source, event, {
    stack,
    card,
    getField(name) {
      if (harness.fields.has(name)) return harness.fields.get(name) as string
      const part = card.parts.find((item) => item.type === 'field' && item.name === name)
      return part?.text ?? ''
    },
    setField(name, value) {
      harness.fields.set(name, value)
    },
    getVar(name) {
      return harness.vars.get(name) ?? ''
    },
    setVar(name, value) {
      harness.vars.set(name, value)
    },
    setPartVisible(name, visible) {
      if (visible) harness.hidden.delete(name)
      else harness.hidden.add(name)
    },
    go(target) {
      harness.visited.push(target)
    },
    answer(message) {
      harness.answers.push(message)
    },
    play(sound) {
      harness.sounds.push(sound)
    },
  })

  return { result, harness, stack, card }
}

const printable = fc
  .array(
    fc
      .integer({ min: 32, max: 126 })
      .filter((code) => code !== 34 && code !== 92),
    { maxLength: 24 },
  )
  .map((codes) => String.fromCharCode(...codes))

describe('tokenizer', () => {
  it('keeps line numbers in ascending order', () => {
    const tokens = tokenize('on click\n  put "a" into x\nend click')
    const lines = tokens.map((token) => token.line)
    expect(lines).toEqual([...lines].sort((a, b) => a - b))
    expect(tokens.at(-1)?.type).toBe('eof')
  })
})

describe('parser', () => {
  it('never throws on arbitrary input', () => {
    fc.assert(
      fc.property(fc.string({ maxLength: 80 }), (source) => {
        const first = parseScript(source)
        const second = parseScript(source)
        expect(first.error?.message ?? null).toBe(second.error?.message ?? null)
        expect(first.error !== null || first.program !== null).toBe(true)
      }),
      { numRuns: 300 },
    )
  })

  it('produces the same tree for the same source', () => {
    const source = `on click
  if inventory contains "candle" then
    go to card "Attic"
  else
    put "dark" into note
  end if
end click`
    const first = parseScript(source)
    const second = parseScript(source)
    expect(first.error).toBeNull()
    expect(first.program).toEqual(second.program)
  })

  it('ignores comments and blank lines', () => {
    const plain = `on click
put "x" into note
end click`
    const commented = `-- a handler
on click

  put "x" into note -- put it there

end click`
    const stripLines = (value: unknown) =>
      JSON.parse(JSON.stringify(value), (key, item) => (key === 'line' ? undefined : item))
    expect(stripLines(parseScript(commented).program)).toEqual(stripLines(parseScript(plain).program))
  })

  it('reports the line of a syntax error', () => {
    const result = parseScript(`on click
  put "x"
end click`)
    expect(result.program).toBeNull()
    expect(result.error?.line).toBe(2)
  })
})

describe('interpreter', () => {
  it('writes arbitrary printable text into a field exactly', () => {
    fc.assert(
      fc.property(printable, (text) => {
        const { harness, result } = run(
          `on click
  put ${JSON.stringify(text)} into field "note"
end click`,
          'click',
        )
        expect(result.ok).toBe(true)
        expect(harness.fields.get('note')).toBe(text)
      }),
      { numRuns: 120 },
    )
  })

  it('adds and subtracts on fields', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: -1000, max: 1000 }),
        fc.integer({ min: -1000, max: 1000 }),
        (start, delta) => {
          const { harness, result } = run(
            `on click
  add ${delta} to field "count"
end click`,
            'click',
            { fields: { count: String(start) } },
          )
          expect(result.ok).toBe(true)
          expect(Number(harness.fields.get('count'))).toBe(start + delta)
        },
      ),
      { numRuns: 80 },
    )
  })

  it('clamps navigation to the stack bounds', () => {
    fc.assert(
      fc.property(
        fc.integer({ min: 0, max: 4 }),
        fc.constantFrom('next', 'prev', 'first', 'last'),
        (start, direction) => {
          const stack = makeStack(['c0', 'c1', 'c2', 'c3', 'c4'])
          const { harness, result } = run(
            `on click
  go ${direction}
end click`,
            'click',
            { stack, cardId: `card-${start}` },
          )
          expect(result.ok).toBe(true)
          const target = harness.visited.at(0)
          expect(target).toBeDefined()
          const index = stack.cards.findIndex((card) => card.id === target)
          const expected =
            direction === 'next'
              ? Math.min(start + 1, 4)
              : direction === 'prev'
                ? Math.max(start - 1, 0)
                : direction === 'first'
                  ? 0
                  : 4
          expect(index).toBe(expected)
        },
      ),
      { numRuns: 80 },
    )
  })

  it('follows if / else branches case-insensitively', () => {
    const { harness, result } = run(
      `on click
  if field "code" is "CANDLE" then
    put "open" into field "note"
  else
    put "locked" into field "note"
  end if
end click`,
      'click',
      { fields: { code: 'candle' } },
    )
    expect(result.ok).toBe(true)
    expect(harness.fields.get('note')).toBe('open')
  })

  it('keeps variables between handlers', () => {
    const { harness } = run(
      `on run
  put "candle" into inventory
  put inventory into note
end run`,
      'run',
    )
    expect(harness.vars.get('inventory')).toBe('candle')
    expect(harness.vars.get('note')).toBe('candle')
  })

  it('reports a missing field without running further statements', () => {
    const { result, harness } = run(
      `on click
  put "x" into field "ghost"
  answer "unreachable"
end click`,
      'click',
    )
    expect(result.ok).toBe(false)
    expect(result.errors[0]?.message).toContain('No field named')
    expect(harness.answers).toHaveLength(0)
  })

  it('stops after a go', () => {
    const { result, harness } = run(
      `on click
  go to card "Two"
  answer "unreachable"
end click`,
      'click',
    )
    expect(result.ok).toBe(true)
    expect(harness.visited).toHaveLength(1)
    expect(harness.answers).toHaveLength(0)
  })

  it('shows and hides parts by name', () => {
    const stack = makeStack()
    stack.cards[0].parts.push({
      ...field('ghost'),
      type: 'art',
      text: 'ghost',
    })
    const { harness, result } = run(
      `on click
  hide "ghost"
end click`,
      'click',
      { stack },
    )
    expect(result.ok).toBe(true)
    expect(harness.hidden.has('ghost')).toBe(true)
  })
})

interface GotoReference {
  card: string
  source: string
}

function collectGotos(source: string): GotoReference[] {
  const parsed = parseScript(source)
  if (!parsed.program) return []
  const references: GotoReference[] = []
  const walk = (statements: typeof parsed.program.topLevel) => {
    for (const statement of statements) {
      if (statement.kind === 'go' && statement.cardName?.kind === 'literal') {
        references.push({ card: String(statement.cardName.value), source })
      }
      if (statement.kind === 'if') {
        walk(statement.then)
        walk(statement.else)
      }
    }
  }
  for (const handler of parsed.program.handlers) walk(handler.body)
  walk(parsed.program.topLevel)
  return references
}

describe('sample stacks', () => {
  for (const sample of samples) {
    it(`parses every script in ${sample.title}`, () => {
      for (const card of sample.cards) {
        const scripts = [card.script, ...card.parts.map((part) => part.script)]
        for (const script of scripts) {
          const result = parseScript(script)
          expect(result.error, `${card.name}: ${result.error?.message ?? ''}`).toBeNull()
        }
      }
    })

    it(`only points ${sample.title} at real cards`, () => {
      const names = new Set(sample.cards.map((card) => card.name.toLowerCase()))
      const ids = new Set(sample.cards.map((card) => card.id))
      for (const card of sample.cards) {
        const scripts = [card.script, ...card.parts.map((part) => part.script)]
        for (const script of scripts) {
          for (const reference of collectGotos(script)) {
            expect(
              names.has(reference.card.toLowerCase()) || ids.has(reference.card),
              `Missing card "${reference.card}" referenced by ${card.name}`,
            ).toBe(true)
          }
        }
      }
    })
  }

  it('has unique card and part names', () => {
    for (const sample of samples) {
      const cardNames = new Set(sample.cards.map((card) => card.name.toLowerCase()))
      expect(cardNames.size).toBe(sample.cards.length)
      for (const card of sample.cards) {
        const partNames = new Set(card.parts.map((part) => part.name.toLowerCase()))
        expect(partNames.size).toBe(card.parts.length)
      }
    }
  })
})
