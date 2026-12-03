import { ScriptSyntaxError, tokenize, type Token } from './tokenizer'

export type BinaryOp =
  | 'and'
  | 'or'
  | 'is'
  | 'is not'
  | 'contains'
  | 'does not contain'
  | '='
  | '<>'
  | '>'
  | '<'
  | '>='
  | '<='
  | '&'
  | '+'
  | '-'
  | '*'
  | '/'

export type Expr =
  | { kind: 'literal'; value: string | number }
  | { kind: 'field'; name: Expr }
  | { kind: 'var'; name: Expr }
  | { kind: 'unary'; op: 'not' | '-'; operand: Expr }
  | { kind: 'binary'; op: BinaryOp; left: Expr; right: Expr }

export type Target = { kind: 'field' | 'var'; name: Expr }

export type Direction = 'next' | 'prev' | 'first' | 'last'

export type Stmt =
  | { kind: 'go'; direction: Direction | null; cardName: Expr | null; line: number }
  | { kind: 'put'; value: Expr; target: Target; line: number }
  | { kind: 'add'; subtract: boolean; value: Expr; target: Target; line: number }
  | { kind: 'visibility'; visible: boolean; name: Expr; line: number }
  | { kind: 'answer'; value: Expr; line: number }
  | { kind: 'play'; value: Expr; line: number }
  | { kind: 'if'; condition: Expr; then: Stmt[]; else: Stmt[]; line: number }

export interface Handler {
  event: string
  body: Stmt[]
  line: number
}

export interface Program {
  handlers: Handler[]
  topLevel: Stmt[]
}

const RESERVED = new Set([
  'on',
  'end',
  'if',
  'then',
  'else',
  'go',
  'to',
  'card',
  'next',
  'prev',
  'previous',
  'first',
  'last',
  'put',
  'into',
  'field',
  'var',
  'variable',
  'add',
  'subtract',
  'from',
  'show',
  'hide',
  'part',
  'button',
  'text',
  'art',
  'answer',
  'play',
  'and',
  'or',
  'not',
  'is',
  'contains',
  'does',
  'contain',
  'true',
  'false',
  'empty',
])

const COMPARE_OPS = new Set(['=', '<>', '>', '<', '>=', '<='])
const PART_KINDS = new Set(['field', 'button', 'part', 'text', 'art', 'rect'])

function isWord(token: Token, word: string): boolean {
  return token.type === 'word' && token.value.toLowerCase() === word
}

class Parser {
  private readonly tokens: Token[]
  private pos = 0
  private readonly handlers: Handler[] = []
  private readonly topLevel: Stmt[] = []
  private readonly events = new Set<string>()

  constructor(source: string) {
    this.tokens = tokenize(source)
  }

  parse(): Program {
    while (!this.atEnd()) {
      this.skipNewlines()
      if (this.atEnd()) break
      if (this.peekWord('on')) {
        this.parseHandler()
      } else {
        this.topLevel.push(this.parseStatement())
        this.expectStatementEnd()
      }
    }
    return { handlers: this.handlers, topLevel: this.topLevel }
  }

  private peek(offset = 0): Token {
    return this.tokens[Math.min(this.pos + offset, this.tokens.length - 1)]
  }

  private advance(): Token {
    const token = this.peek()
    if (token.type !== 'eof') this.pos += 1
    return token
  }

  private atEnd(): boolean {
    return this.peek().type === 'eof'
  }

  private peekWord(word: string): boolean {
    return isWord(this.peek(), word)
  }

  private matchWord(word: string): boolean {
    if (!this.peekWord(word)) return false
    this.advance()
    return true
  }

  private expectWord(word: string): Token {
    const token = this.peek()
    if (!isWord(token, word)) {
      throw this.error(`Expected "${word}", found ${this.describe(token)}.`, token)
    }
    return this.advance()
  }

  private skipNewlines(): void {
    while (this.peek().type === 'newline') this.advance()
  }

  private expectStatementEnd(): void {
    const token = this.peek()
    if (token.type !== 'newline' && token.type !== 'eof') {
      throw this.error(`Expected the end of the line, found ${this.describe(token)}.`, token)
    }
    if (token.type === 'newline') this.advance()
  }

  private expectNewline(message: string): void {
    const token = this.peek()
    if (token.type !== 'newline') throw this.error(message, token)
    this.advance()
  }

  private error(message: string, token: Token): ScriptSyntaxError {
    return new ScriptSyntaxError(message, token.line, token.col)
  }

  private describe(token: Token): string {
    if (token.type === 'eof') return 'the end of the script'
    if (token.type === 'newline') return 'a line break'
    if (token.type === 'string') return `the text "${token.value}"`
    return `"${token.value}"`
  }

  private parseHandler(): void {
    const onToken = this.expectWord('on')
    const eventToken = this.peek()
    if (eventToken.type !== 'word') {
      throw this.error('Expected an event name after "on" (for example, "on click").', eventToken)
    }
    this.advance()
    const event = eventToken.value.toLowerCase()
    if (this.events.has(event)) {
      throw this.error(`Duplicate handler for "${eventToken.value}".`, eventToken)
    }
    this.events.add(event)
    this.expectNewline('Put the handler body on the next line.')

    const body = this.parseBlock(['end'])
    this.expectWord('end')
    if (this.peek().type === 'word' && !this.peekWord('end')) {
      const closing = this.advance()
      if (closing.value.toLowerCase() !== event) {
        throw this.error(`Expected "end ${eventToken.value}", found "end ${closing.value}".`, closing)
      }
    }
    this.handlers.push({ event, body, line: onToken.line })
  }

  private parseBlock(terminators: string[]): Stmt[] {
    const statements: Stmt[] = []
    while (true) {
      this.skipNewlines()
      if (this.atEnd()) {
        throw this.error(`Expected ${terminators.map((t) => `"${t}"`).join(' or ')}.`, this.peek())
      }
      if (terminators.some((word) => this.peekWord(word))) return statements
      statements.push(this.parseStatement())
      this.expectStatementEnd()
    }
  }

  private parseStatement(): Stmt {
    const token = this.peek()
    if (token.type !== 'word') {
      throw this.error(`Expected a statement, found ${this.describe(token)}.`, token)
    }
    switch (token.value.toLowerCase()) {
      case 'if':
        return this.parseIf()
      case 'go':
        return this.parseGo()
      case 'put':
        return this.parsePut()
      case 'add':
        return this.parseAdd(false)
      case 'subtract':
        return this.parseAdd(true)
      case 'show':
        return this.parseVisibility(true)
      case 'hide':
        return this.parseVisibility(false)
      case 'answer':
        return this.parseAnswer()
      case 'play':
        return this.parsePlay()
      default:
        throw this.error(`Unknown statement "${token.value}".`, token)
    }
  }

  private parseIf(): Stmt {
    const start = this.expectWord('if')
    const condition = this.parseExpression()
    this.expectWord('then')
    this.expectNewline('Put the body of the "if" on the next line.')
    const thenBody = this.parseBlock(['else', 'end'])
    let elseBody: Stmt[] = []
    if (this.matchWord('else')) {
      this.expectNewline('Put the body of the "else" on the next line.')
      elseBody = this.parseBlock(['end'])
    }
    this.expectWord('end')
    this.expectWord('if')
    return { kind: 'if', condition, then: thenBody, else: elseBody, line: start.line }
  }

  private parseGo(): Stmt {
    const start = this.expectWord('go')
    this.matchWord('to')

    const direction = this.parseDirection()
    if (direction) {
      this.matchWord('card')
      return { kind: 'go', direction, cardName: null, line: start.line }
    }

    this.matchWord('card')
    const cardName = this.parseExpression()
    return { kind: 'go', direction: null, cardName, line: start.line }
  }

  private parseDirection(): Direction | null {
    if (this.peekWord('next')) {
      this.advance()
      return 'next'
    }
    if (this.peekWord('prev') || this.peekWord('previous')) {
      this.advance()
      return 'prev'
    }
    if (this.peekWord('first')) {
      this.advance()
      return 'first'
    }
    if (this.peekWord('last')) {
      this.advance()
      return 'last'
    }
    return null
  }

  private parsePut(): Stmt {
    const start = this.expectWord('put')
    const value = this.parseExpression()
    this.expectWord('into')
    const target = this.parseTarget()
    return { kind: 'put', value, target, line: start.line }
  }

  private parseAdd(subtract: boolean): Stmt {
    const start = this.expectWord(subtract ? 'subtract' : 'add')
    const value = this.parseExpression()
    this.expectWord(subtract ? 'from' : 'to')
    const target = this.parseTarget()
    return { kind: 'add', subtract, value, target, line: start.line }
  }

  private parseVisibility(visible: boolean): Stmt {
    const start = this.expectWord(visible ? 'show' : 'hide')
    if (this.peek().type === 'word' && PART_KINDS.has(this.peek().value.toLowerCase())) {
      this.advance()
    }
    const name = this.parseExpression()
    return { kind: 'visibility', visible, name, line: start.line }
  }

  private parseAnswer(): Stmt {
    const start = this.expectWord('answer')
    return { kind: 'answer', value: this.parseExpression(), line: start.line }
  }

  private parsePlay(): Stmt {
    const start = this.expectWord('play')
    return { kind: 'play', value: this.parseExpression(), line: start.line }
  }

  private parseTarget(): Target {
    if (this.matchWord('field')) {
      return { kind: 'field', name: this.parsePrimary() }
    }
    if (this.matchWord('var') || this.matchWord('variable')) {
      return { kind: 'var', name: this.parsePrimary() }
    }
    const token = this.peek()
    if (token.type === 'word' && !RESERVED.has(token.value.toLowerCase())) {
      this.advance()
      return { kind: 'var', name: { kind: 'literal', value: token.value } }
    }
    throw this.error('Expected a target such as field "score" or a variable name.', token)
  }

  private parseExpression(): Expr {
    return this.parseOr()
  }

  private parseOr(): Expr {
    let left = this.parseAnd()
    while (this.matchWord('or')) {
      left = { kind: 'binary', op: 'or', left, right: this.parseAnd() }
    }
    return left
  }

  private parseAnd(): Expr {
    let left = this.parseNot()
    while (this.matchWord('and')) {
      left = { kind: 'binary', op: 'and', left, right: this.parseNot() }
    }
    return left
  }

  private parseNot(): Expr {
    if (this.matchWord('not')) {
      return { kind: 'unary', op: 'not', operand: this.parseNot() }
    }
    return this.parseComparison()
  }

  private parseComparison(): Expr {
    let left = this.parseConcat()
    while (true) {
      const token = this.peek()
      if (token.type === 'word') {
        const word = token.value.toLowerCase()
        if (word === 'is') {
          this.advance()
          if (this.matchWord('not')) {
            left = { kind: 'binary', op: 'is not', left, right: this.parseConcat() }
          } else {
            left = { kind: 'binary', op: 'is', left, right: this.parseConcat() }
          }
          continue
        }
        if (word === 'contains') {
          this.advance()
          left = { kind: 'binary', op: 'contains', left, right: this.parseConcat() }
          continue
        }
        if (word === 'does' && isWord(this.peek(1), 'not')) {
          this.advance()
          this.advance()
          if (!this.matchWord('contain') && !this.matchWord('contains')) {
            throw this.error('Expected "contain" after "does not".', this.peek())
          }
          left = { kind: 'binary', op: 'does not contain', left, right: this.parseConcat() }
          continue
        }
      }
      if (token.type === 'op' && COMPARE_OPS.has(token.value)) {
        this.advance()
        left = {
          kind: 'binary',
          op: token.value as BinaryOp,
          left,
          right: this.parseConcat(),
        }
        continue
      }
      return left
    }
  }

  private parseConcat(): Expr {
    let left = this.parseSum()
    while (this.matchOp('&')) {
      left = { kind: 'binary', op: '&', left, right: this.parseSum() }
    }
    return left
  }

  private parseSum(): Expr {
    let left = this.parseMul()
    while (true) {
      if (this.matchOp('+')) {
        left = { kind: 'binary', op: '+', left, right: this.parseMul() }
      } else if (this.matchOp('-')) {
        left = { kind: 'binary', op: '-', left, right: this.parseMul() }
      } else {
        return left
      }
    }
  }

  private parseMul(): Expr {
    let left = this.parseUnary()
    while (true) {
      if (this.matchOp('*')) {
        left = { kind: 'binary', op: '*', left, right: this.parseUnary() }
      } else if (this.matchOp('/')) {
        left = { kind: 'binary', op: '/', left, right: this.parseUnary() }
      } else {
        return left
      }
    }
  }

  private parseUnary(): Expr {
    if (this.matchOp('-')) {
      return { kind: 'unary', op: '-', operand: this.parseUnary() }
    }
    return this.parsePrimary()
  }

  private matchOp(op: string): boolean {
    const token = this.peek()
    if (token.type !== 'op' || token.value !== op) return false
    this.advance()
    return true
  }

  private parsePrimary(): Expr {
    const token = this.peek()

    if (token.type === 'string') {
      this.advance()
      return { kind: 'literal', value: token.value }
    }

    if (token.type === 'number') {
      this.advance()
      return { kind: 'literal', value: Number(token.value) }
    }

    if (token.type === 'op' && token.value === '(') {
      this.advance()
      const expression = this.parseExpression()
      const close = this.peek()
      if (close.type !== 'punct' || close.value !== ')') {
        throw this.error('Expected ")".', close)
      }
      this.advance()
      return expression
    }

    if (token.type === 'word') {
      const word = token.value.toLowerCase()
      if (word === 'field') {
        this.advance()
        return { kind: 'field', name: this.parsePrimary() }
      }
      if (word === 'var' || word === 'variable') {
        this.advance()
        return { kind: 'var', name: this.parsePrimary() }
      }
      if (word === 'true') {
        this.advance()
        return { kind: 'literal', value: 1 }
      }
      if (word === 'false') {
        this.advance()
        return { kind: 'literal', value: 0 }
      }
      if (word === 'empty') {
        this.advance()
        return { kind: 'literal', value: '' }
      }
      if (!RESERVED.has(word)) {
        this.advance()
        return { kind: 'var', name: { kind: 'literal', value: token.value } }
      }
    }

    throw this.error(`Expected a value, found ${this.describe(token)}.`, token)
  }
}

export interface ParseResult {
  program: Program | null
  error: ScriptSyntaxError | null
}

export function parseScript(source: string): ParseResult {
  try {
    const parser = new Parser(source)
    return { program: parser.parse(), error: null }
  } catch (error) {
    if (error instanceof ScriptSyntaxError) return { program: null, error }
    throw error
  }
}

export function formatScriptError(error: ScriptSyntaxError): string {
  return `Line ${error.line}, column ${error.col}: ${error.message}`
}
