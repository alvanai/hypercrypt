import { describe, expect, it } from 'vitest'
import { checkStack } from '../lib/health'
import { normalizeStack } from '../lib/validate'
import { samples } from './samples'

const expected = [
  { title: 'The Hollow House', cards: 7 },
  { title: 'The Locked Door', cards: 2 },
]

describe('bundled samples', () => {
  it('has the expected sample titles and card counts', () => {
    expect(samples.map((s) => ({ title: s.title, cards: s.cards.length }))).toEqual(expected)
  })

  for (const sample of samples) {
    describe(sample.title, () => {
      it('normalizes', () => {
        const { stack, error } = normalizeStack(sample)
        expect(error).toBeNull()
        expect(stack).not.toBeNull()
      })

      it('has zero health errors', () => {
        const { stack } = normalizeStack(sample)
        const errors = checkStack(stack!).issues.filter((issue) => issue.severity === 'error')
        expect(errors.map((issue) => issue.message)).toEqual([])
      })
    })
  }
})
