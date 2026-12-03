export type TokenType = 'word' | 'string' | 'number' | 'newline' | 'op' | 'punct' | 'eof'

export interface Token {
  type: TokenType
  value: string
  line: number
  col: number
}

export class ScriptSyntaxError extends Error {
  readonly line: number
  readonly col: number

  constructor(message: string, line: number, col: number) {
    super(message)
    this.name = 'ScriptSyntaxError'
    this.line = line
    this.col = col
  }
}

const ONE_CHAR_OPS = new Set(['=', '<', '>', '+', '-', '*', '/', '&'])
const PUNCT = new Set(['(', ')', ','])

export function tokenize(source: string): Token[] {
  const tokens: Token[] = []
  let i = 0
  let line = 1
  let col = 1

  const push = (type: TokenType, value: string, tokenLine: number, tokenCol: number) => {
    tokens.push({ type, value, line: tokenLine, col: tokenCol })
  }

  const advance = (count = 1) => {
    for (let n = 0; n < count; n++) {
      if (source[i] === '\n') {
        line += 1
        col = 1
      } else {
        col += 1
      }
      i += 1
    }
  }

  while (i < source.length) {
    const ch = source[i]

    if (ch === ' ' || ch === '\t' || ch === '\r') {
      advance()
      continue
    }

    if (ch === '\n') {
      push('newline', '\n', line, col)
      advance()
      continue
    }

    if (ch === ';') {
      push('newline', ';', line, col)
      advance()
      continue
    }

    if (ch === '-' && source[i + 1] === '-') {
      while (i < source.length && source[i] !== '\n') advance()
      continue
    }

    if (ch === '"') {
      const startLine = line
      const startCol = col
      advance()
      let value = ''
      let closed = false
      while (i < source.length) {
        const next = source[i]
        if (next === '"') {
          advance()
          closed = true
          break
        }
        if (next === '\\') {
          const escaped = source[i + 1]
          if (escaped === 'n') value += '\n'
          else if (escaped === 't') value += '\t'
          else if (escaped === '"') value += '"'
          else if (escaped === '\\') value += '\\'
          else value += escaped ?? ''
          advance(2)
          continue
        }
        value += next
        advance()
      }
      if (!closed) throw new ScriptSyntaxError('Unterminated string.', startLine, startCol)
      push('string', value, startLine, startCol)
      continue
    }

    if (/[A-Za-z_]/.test(ch)) {
      const startLine = line
      const startCol = col
      let value = ''
      while (i < source.length && /[A-Za-z0-9_]/.test(source[i])) {
        value += source[i]
        advance()
      }
      push('word', value, startLine, startCol)
      continue
    }

    if (/[0-9]/.test(ch) || (ch === '.' && /[0-9]/.test(source[i + 1] ?? ''))) {
      const startLine = line
      const startCol = col
      let value = ''
      while (i < source.length && /[0-9]/.test(source[i])) {
        value += source[i]
        advance()
      }
      if (source[i] === '.' && /[0-9]/.test(source[i + 1] ?? '')) {
        value += '.'
        advance()
        while (i < source.length && /[0-9]/.test(source[i])) {
          value += source[i]
          advance()
        }
      }
      push('number', value, startLine, startCol)
      continue
    }

    const two = source.slice(i, i + 2)
    if (two === '<>' || two === '>=' || two === '<=') {
      push('op', two, line, col)
      advance(2)
      continue
    }

    if (ONE_CHAR_OPS.has(ch)) {
      push('op', ch, line, col)
      advance()
      continue
    }

    if (PUNCT.has(ch)) {
      push('punct', ch, line, col)
      advance()
      continue
    }

    throw new ScriptSyntaxError(`Unexpected character ${JSON.stringify(ch)}.`, line, col)
  }

  push('eof', '', line, col)
  return tokens
}
