import type { Card, ScriptServices } from '../../types'
import {
  formatScriptError,
  parseScript,
  type Direction,
  type Expr,
  type Handler,
  type Program,
  type Stmt,
  type Target,
} from './parser'
import { ScriptSyntaxError } from './tokenizer'

export interface ScriptErrorInfo {
  message: string
  line: number
  column: number
}

export interface ExecutionResult {
  ok: boolean
  ran: boolean
  errors: ScriptErrorInfo[]
  logs: string[]
}

class RuntimeFailure extends Error {
  readonly line: number

  constructor(message: string, line: number) {
    super(message)
    this.name = 'RuntimeFailure'
    this.line = line
  }
}

class GoSignal extends Error {}

const MAX_STEPS = 2000
const MAX_STRING = 100_000

const programCache = new Map<string, ReturnType<typeof parseScript>>()

export function getParsedProgram(source: string): ReturnType<typeof parseScript> {
  const cached = programCache.get(source)
  if (cached) return cached
  const parsed = parseScript(source)
  if (programCache.size > 300) programCache.clear()
  programCache.set(source, parsed)
  return parsed
}

function formatNumber(value: number): string {
  if (!Number.isFinite(value)) return '0'
  if (Number.isInteger(value)) return String(value)
  return String(Math.round(value * 10_000) / 10_000)
}

function asString(value: string | number): string {
  return typeof value === 'number' ? formatNumber(value) : value
}

function asNumber(value: string | number): number {
  if (typeof value === 'number') return value
  const trimmed = value.trim()
  if (trimmed === '') return 0
  const parsed = Number(trimmed)
  return Number.isFinite(parsed) ? parsed : 0
}

function isNumeric(value: string | number): boolean {
  if (typeof value === 'number') return Number.isFinite(value)
  const trimmed = value.trim()
  return trimmed !== '' && Number.isFinite(Number(trimmed))
}

function truthy(value: string | number): boolean {
  if (typeof value === 'number') return value !== 0
  const normalized = value.trim().toLowerCase()
  return normalized !== '' && normalized !== '0' && normalized !== 'false'
}

function hasNumeric(value: string | number): boolean {
  return isNumeric(value)
}

function compare(left: string | number, right: string | number, op: string): boolean {
  if (op === 'contains' || op === 'does not contain') {
    const result = asString(left).toLowerCase().includes(asString(right).toLowerCase())
    return op === 'contains' ? result : !result
  }

  if (op === 'is' || op === '=' || op === 'is not' || op === '<>') {
    let equal: boolean
    if (hasNumeric(left) && hasNumeric(right)) {
      equal = asNumber(left) === asNumber(right)
    } else {
      equal = asString(left).toLowerCase() === asString(right).toLowerCase()
    }
    return op === 'is not' || op === '<>' ? !equal : equal
  }

  if (hasNumeric(left) && hasNumeric(right)) {
    const a = asNumber(left)
    const b = asNumber(right)
    if (op === '>') return a > b
    if (op === '<') return a < b
    if (op === '>=') return a >= b
    if (op === '<=') return a <= b
  }

  const a = asString(left).toLowerCase()
  const b = asString(right).toLowerCase()
  if (op === '>') return a > b
  if (op === '<') return a < b
  if (op === '>=') return a >= b
  if (op === '<=') return a <= b
  return false
}

class Interpreter {
  private steps = 0
  private readonly logs: string[] = []

  constructor(private readonly services: ScriptServices) {}

  run(program: Program, event: string): ExecutionResult {
    const normalized = event.toLowerCase()
    let handler: Handler | undefined = program.handlers.find((item) => item.event === normalized)
    let body: Stmt[] = handler?.body ?? []

    if (!handler && normalized === 'run') {
      body = program.topLevel
      handler = program.topLevel.length > 0 ? { event: 'run', body, line: 1 } : undefined
    }

    if (!handler) {
      return { ok: true, ran: false, errors: [], logs: [] }
    }

    try {
      this.executeBlock(body)
      return { ok: true, ran: true, errors: [], logs: this.logs }
    } catch (error) {
      if (error instanceof GoSignal) {
        return { ok: true, ran: true, errors: [], logs: this.logs }
      }
      if (error instanceof RuntimeFailure) {
        return {
          ok: false,
          ran: true,
          errors: [{ message: error.message, line: error.line, column: 1 }],
          logs: this.logs,
        }
      }
      if (error instanceof ScriptSyntaxError) {
        return {
          ok: false,
          ran: true,
          errors: [{ message: error.message, line: error.line, column: error.col }],
          logs: this.logs,
        }
      }
      throw error
    }
  }

  private step(line: number): void {
    this.steps += 1
    if (this.steps > MAX_STEPS) {
      throw new RuntimeFailure('Script stopped after too many steps.', line)
    }
  }

  private executeBlock(statements: Stmt[]): void {
    for (const statement of statements) this.execute(statement)
  }

  private execute(statement: Stmt): void {
    this.step(statement.line)
    switch (statement.kind) {
      case 'go': {
        const card = this.resolveCard(statement.direction, statement.cardName, statement.line)
        this.services.go(card.id)
        throw new GoSignal()
      }
      case 'put': {
        const value = this.limit(asString(this.evaluate(statement.value, statement.line)), statement.line)
        this.writeTarget(statement.target, value, statement.line)
        break
      }
      case 'add': {
        const target = this.readTarget(statement.target, statement.line)
        const delta = asNumber(this.evaluate(statement.value, statement.line))
        const next = asNumber(target) + (statement.subtract ? -delta : delta)
        this.writeTarget(statement.target, formatNumber(next), statement.line)
        break
      }
      case 'visibility': {
        const name = asString(this.evaluate(statement.name, statement.line))
        const part = this.services.card.parts.find(
          (item) => item.name.toLowerCase() === name.trim().toLowerCase(),
        )
        if (!part) {
          throw new RuntimeFailure(`No part named "${name}" on this card.`, statement.line)
        }
        this.services.setPartVisible(part.name, statement.visible)
        break
      }
      case 'answer': {
        const value = this.limit(asString(this.evaluate(statement.value, statement.line)), statement.line)
        this.services.answer(value)
        break
      }
      case 'play': {
        const value = asString(this.evaluate(statement.value, statement.line))
        this.services.play(value.trim().toLowerCase())
        break
      }
      case 'if': {
        if (truthy(this.evaluate(statement.condition, statement.line))) {
          this.executeBlock(statement.then)
        } else {
          this.executeBlock(statement.else)
        }
        break
      }
    }
  }

  private limit(value: string, line: number): string {
    if (value.length > MAX_STRING) {
      throw new RuntimeFailure('Text is too long for a HyperCrypt field.', line)
    }
    return value
  }

  private resolveCard(
    direction: Direction | null,
    cardName: Expr | null,
    line: number,
  ): Card {
    if (direction) {
      const index = this.services.stack.cards.findIndex((card) => card.id === this.services.card.id)
      const safeIndex = index < 0 ? 0 : index
      let nextIndex = safeIndex
      if (direction === 'next') nextIndex = Math.min(safeIndex + 1, this.services.stack.cards.length - 1)
      if (direction === 'prev') nextIndex = Math.max(safeIndex - 1, 0)
      if (direction === 'first') nextIndex = 0
      if (direction === 'last') nextIndex = this.services.stack.cards.length - 1
      const card = this.services.stack.cards[nextIndex]
      if (!card) throw new RuntimeFailure('This stack has no cards.', line)
      return card
    }

    const name = asString(this.evaluate(cardName as Expr, line)).trim()
    const card = this.services.stack.cards.find(
      (item) => item.id === name || item.name.toLowerCase() === name.toLowerCase(),
    )
    if (!card) throw new RuntimeFailure(`No card named "${name}".`, line)
    return card
  }

  private evaluate(expression: Expr, line: number): string | number {
    switch (expression.kind) {
      case 'literal':
        return expression.value
      case 'field': {
        const name = asString(this.evaluate(expression.name, line)).trim()
        const field = this.services.card.parts.find(
          (part) => part.type === 'field' && part.name.toLowerCase() === name.toLowerCase(),
        )
        if (!field) throw new RuntimeFailure(`No field named "${name}" on this card.`, line)
        return this.limit(this.services.getField(field.name), line)
      }
      case 'var': {
        const name = asString(this.evaluate(expression.name, line)).trim()
        return this.limit(this.services.getVar(name), line)
      }
      case 'unary': {
        if (expression.op === 'not') {
          return truthy(this.evaluate(expression.operand, line)) ? 0 : 1
        }
        return -asNumber(this.evaluate(expression.operand, line))
      }
      case 'binary': {
        if (expression.op === 'and') {
          return truthy(this.evaluate(expression.left, line)) && truthy(this.evaluate(expression.right, line)) ? 1 : 0
        }
        if (expression.op === 'or') {
          return truthy(this.evaluate(expression.left, line)) || truthy(this.evaluate(expression.right, line)) ? 1 : 0
        }
        const left = this.evaluate(expression.left, line)
        const right = this.evaluate(expression.right, line)
        if (expression.op === '&') return asString(left) + asString(right)
        if (expression.op === '+') return asNumber(left) + asNumber(right)
        if (expression.op === '-') return asNumber(left) - asNumber(right)
        if (expression.op === '*') return asNumber(left) * asNumber(right)
        if (expression.op === '/') {
          const divisor = asNumber(right)
          if (divisor === 0) throw new RuntimeFailure('Cannot divide by zero.', line)
          return asNumber(left) / divisor
        }
        return compare(left, right, expression.op) ? 1 : 0
      }
    }
  }

  private readTarget(target: Target, line: number): string {
    const name = asString(this.evaluate(target.name, line)).trim()
    if (target.kind === 'field') {
      const field = this.services.card.parts.find(
        (part) => part.type === 'field' && part.name.toLowerCase() === name.toLowerCase(),
      )
      if (!field) throw new RuntimeFailure(`No field named "${name}" on this card.`, line)
      return this.services.getField(field.name)
    }
    return this.services.getVar(name)
  }

  private writeTarget(target: Target, value: string, line: number): void {
    const name = asString(this.evaluate(target.name, line)).trim()
    if (target.kind === 'field') {
      const field = this.services.card.parts.find(
        (part) => part.type === 'field' && part.name.toLowerCase() === name.toLowerCase(),
      )
      if (!field) throw new RuntimeFailure(`No field named "${name}" on this card.`, line)
      this.services.setField(field.name, value)
      return
    }
    this.services.setVar(name, value)
  }
}

export function executeScript(source: string, event: string, services: ScriptServices): ExecutionResult {
  if (!source.trim()) return { ok: true, ran: false, errors: [], logs: [] }
  const parsed = getParsedProgram(source)
  if (parsed.error || !parsed.program) {
    const error = parsed.error ?? new ScriptSyntaxError('Could not parse this script.', 1, 1)
    return {
      ok: false,
      ran: false,
      errors: [{ message: formatScriptError(error), line: error.line, column: error.col }],
      logs: [],
    }
  }
  return new Interpreter(services).run(parsed.program, event)
}

export function describeScript(source: string): { handlers: string[]; error: ScriptErrorInfo | null } {
  if (!source.trim()) return { handlers: [], error: null }
  const parsed = getParsedProgram(source)
  if (parsed.error || !parsed.program) {
    const error = parsed.error ?? new ScriptSyntaxError('Could not parse this script.', 1, 1)
    return {
      handlers: [],
      error: { message: formatScriptError(error), line: error.line, column: error.col },
    }
  }
  return { handlers: parsed.program.handlers.map((handler) => handler.event), error: null }
}
