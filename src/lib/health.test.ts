import { describe, expect, it } from 'vitest'
import type { Card, Part, Stack } from '../types'
import { checkStack } from './health'
import { cloneStack, createCard, createPart, createStack } from './model'

function button(script: string, overrides: Partial<Part> = {}): Part {
  return createPart('button', [], { script, ...overrides })
}

function makeStack(cards: Card[], blurb = 'A quiet house.'): Stack {
  const stack = createStack('Fixture')
  return { ...stack, blurb, cards, startCardId: cards[0].id }
}

function cleanCards(): Card[] {
  return [
    createCard('Hall', 'midnight', { parts: [button('on click\n  go to card "Cellar"\nend click')] }),
    createCard('Cellar', 'midnight', { parts: [button('on click\n  go to card "hall"\nend click')] }),
  ]
}

describe('checkStack', () => {
  it('returns no issues for a clean two-card stack', () => {
    const report = checkStack(makeStack(cleanCards()))
    expect(report.issues).toEqual([])
    expect(report.errors).toBe(0)
    expect(report.warnings).toBe(0)
    expect(report.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/)
  })

  it('reports structural problems as errors', () => {
    const cards = cleanCards()
    cards[0].parts.push(button('on click\n  answer "x"\nend click', { x: 500, name: 'Far' }))
    const report = checkStack(makeStack(cards))
    expect(report.issues.some((i) => i.severity === 'error' && i.message.includes('outside the 512×342 canvas'))).toBe(true)
  })

  it('reports a missing card target by name', () => {
    const cards = cleanCards()
    cards[0].script = 'go to card "Missing"'
    const report = checkStack(makeStack(cards))
    const issue = report.issues.find((i) => i.message.includes('"Missing" is not a card'))
    expect(issue).toMatchObject({ severity: 'error', cardName: 'Hall', line: 1 })
  })

  it('accepts a target that matches a card id', () => {
    const cards = cleanCards()
    cards[0].script = `go to card "${cards[1].id}"`
    expect(checkStack(makeStack(cards)).errors).toBe(0)
  })

  it('checks go targets nested in if and else branches', () => {
    const cards = cleanCards()
    cards[0].script = [
      'on openCard',
      '  if var "a" is 1 then',
      '    go to card "Cellar"',
      '  else',
      '    go to card "Attic"',
      '  end if',
      'end openCard',
    ].join('\n')
    const report = checkStack(makeStack(cards))
    expect(report.issues.map((i) => i.message).join('\n')).toContain('"Attic" is not a card')
    expect(report.errors).toBe(1)
  })

  it('does not report directional navigation', () => {
    const cards = cleanCards()
    cards[0].script = 'go next\ngo prev\ngo first\ngo last'
    expect(checkStack(makeStack(cards)).issues).toEqual([])
  })

  it('skips non-literal go targets', () => {
    const cards = cleanCards()
    cards[0].script = 'go to card var "Destination"'
    expect(checkStack(makeStack(cards)).errors).toBe(0)
  })

  it('reports a script syntax error with part context and line', () => {
    const cards = cleanCards()
    cards[1].parts[0].script = 'on click\n  frobnicate\nend click'
    const report = checkStack(makeStack(cards))
    expect(report.issues).toHaveLength(1)
    expect(report.issues[0]).toMatchObject({
      severity: 'error',
      cardName: 'Cellar',
      partName: cards[1].parts[0].name,
      line: 2,
    })
    expect(report.issues[0].message).toMatch(/Line 2, column \d+/)
  })

  it('ignores whitespace-only scripts when parsing', () => {
    const cards = cleanCards()
    cards[0].script = '   \n  '
    expect(checkStack(makeStack(cards)).errors).toBe(0)
  })

  it('warns about a visible button with an empty script', () => {
    const cards = cleanCards()
    cards[0].parts.push(button('  ', { name: 'Blank' }))
    const report = checkStack(makeStack(cards))
    expect(report.issues).toHaveLength(1)
    expect(report.issues[0]).toMatchObject({ severity: 'warning', partName: 'Blank' })
  })

  it('does not warn about a hidden button with an empty script', () => {
    const cards = cleanCards()
    cards[0].parts.push(button('', { name: 'Hidden', visible: false }))
    expect(checkStack(makeStack(cards)).issues).toEqual([])
  })

  it('warns about an empty blurb', () => {
    const report = checkStack(makeStack(cleanCards(), '   '))
    expect(report.warnings).toBe(1)
    expect(report.issues[0].message).toMatch(/blurb/i)
  })

  it('warns about a card with no parts', () => {
    const cards = [...cleanCards(), createCard('Empty', 'midnight')]
    const report = checkStack(makeStack(cards))
    expect(report.issues).toHaveLength(1)
    expect(report.issues[0]).toMatchObject({ severity: 'warning', cardName: 'Empty' })
  })

  it('warns about a duplicate card name on the later card only', () => {
    const cards = cleanCards()
    cards.push(createCard('HALL', 'midnight', { parts: [button('go first')] }))
    const report = checkStack(makeStack(cards))
    expect(report.issues).toHaveLength(1)
    expect(report.issues[0]).toMatchObject({ severity: 'warning', cardId: cards[2].id })
  })

  it('does not repeat structural duplicate part names as warnings', () => {
    const cards = cleanCards()
    cards[0].parts.push(button('go next', { name: cards[0].parts[0].name }))
    const report = checkStack(makeStack(cards))
    expect(report.issues).toHaveLength(1)
    expect(report.issues[0].severity).toBe('error')
  })

  it('does not mutate the input stack', () => {
    const cards = cleanCards()
    cards[0].script = 'go to card "Missing"'
    cards.push(createCard('Empty', 'midnight'))
    const stack = makeStack(cards, '')
    const before = cloneStack(stack)
    checkStack(stack)
    expect(stack).toEqual(before)
  })

  it('sorts errors before warnings and keeps counts consistent', () => {
    const cards = [createCard('Empty', 'midnight'), ...cleanCards()]
    cards[2].script = 'go to card "Missing"'
    const report = checkStack(makeStack(cards, ''))
    const severities = report.issues.map((i) => i.severity)
    expect(severities).toEqual([...severities].sort((a, b) => (a === b ? 0 : a === 'error' ? -1 : 1)))
    expect(report.errors).toBe(severities.filter((s) => s === 'error').length)
    expect(report.warnings).toBe(severities.filter((s) => s === 'warning').length)
    expect(report.errors).toBe(1)
    expect(report.warnings).toBe(2)
  })
})
