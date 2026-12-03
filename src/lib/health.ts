import type { Card, Part, Stack } from '../types'
import { formatScriptError, parseScript, type Stmt } from './script'
import { validateStack } from './validate'

export type HealthSeverity = 'error' | 'warning'

export interface HealthIssue {
  severity: HealthSeverity
  message: string
  cardId?: string
  cardName?: string
  partId?: string
  partName?: string
  line?: number
}

export interface HealthReport {
  issues: HealthIssue[]
  errors: number
  warnings: number
  checkedAt: string
}

interface GoTarget {
  value: string
  line: number
}

function collectGoTargets(statements: Stmt[], found: GoTarget[]): void {
  for (const statement of statements) {
    if (statement.kind === 'go') {
      const target = statement.cardName
      if (target && target.kind === 'literal' && typeof target.value === 'string') {
        found.push({ value: target.value, line: statement.line })
      }
    } else if (statement.kind === 'if') {
      collectGoTargets(statement.then, found)
      collectGoTargets(statement.else, found)
    }
  }
}

export function checkStack(stack: Stack): HealthReport {
  const issues: HealthIssue[] = []
  const byName = new Map(stack.cards.map((card) => [card.name.trim().toLowerCase(), card]))
  const byId = new Map(stack.cards.map((card) => [card.id, card]))

  for (const message of validateStack(stack)) issues.push({ severity: 'error', message })

  const checkScript = (source: string, card: Card, part?: Part): void => {
    if (!source.trim()) return
    const context = {
      cardId: card.id,
      cardName: card.name,
      ...(part ? { partId: part.id, partName: part.name } : {}),
    }
    const where = part ? `Part "${part.name}" on "${card.name}"` : `Card "${card.name}"`
    const { program, error } = parseScript(source)
    if (!program) {
      if (error) {
        issues.push({
          severity: 'error',
          message: `${where} has a script error. ${formatScriptError(error)}`,
          ...context,
          line: error.line,
        })
      }
      return
    }
    const targets: GoTarget[] = []
    collectGoTargets(program.topLevel, targets)
    for (const handler of program.handlers) collectGoTargets(handler.body, targets)
    for (const target of targets) {
      const name = target.value.trim()
      if (name && (byName.get(name.toLowerCase()) ?? byId.get(name))) continue
      issues.push({
        severity: 'error',
        message: name
          ? `"${name}" is not a card in this stack. (${where}, line ${target.line})`
          : `A go target is empty. (${where}, line ${target.line})`,
        ...context,
        line: target.line,
      })
    }
  }

  const seenNames = new Set<string>()
  for (const card of stack.cards) {
    const key = card.name.trim().toLowerCase()
    if (card.parts.length === 0) {
      issues.push({
        severity: 'warning',
        message: `Card "${card.name}" has no parts.`,
        cardId: card.id,
        cardName: card.name,
      })
    }
    if (seenNames.has(key)) {
      issues.push({
        severity: 'warning',
        message: `Another card is already named "${card.name}". Rename one so go targets stay clear.`,
        cardId: card.id,
        cardName: card.name,
      })
    }
    seenNames.add(key)
    checkScript(card.script, card)
    for (const part of card.parts) {
      checkScript(part.script, card, part)
      if (part.type === 'button' && part.visible && !part.script.trim()) {
        issues.push({
          severity: 'warning',
          message: `Button "${part.name}" on "${card.name}" has no script.`,
          cardId: card.id,
          cardName: card.name,
          partId: part.id,
          partName: part.name,
        })
      }
    }
  }

  if (!stack.blurb.trim()) {
    issues.push({ severity: 'warning', message: 'The stack has no blurb. Add one so readers know what waits inside.' })
  }

  const cardOrder = new Map(stack.cards.map((card, index) => [card.id, index]))
  const partOrder = new Map<string, number>()
  for (const card of stack.cards) card.parts.forEach((part, index) => partOrder.set(`${card.id}/${part.id}`, index))
  const rank = (issue: HealthIssue): [number, number, number, number] => [
    issue.severity === 'error' ? 0 : 1,
    issue.cardId === undefined ? -1 : (cardOrder.get(issue.cardId) ?? Number.MAX_SAFE_INTEGER),
    issue.partId === undefined || issue.cardId === undefined
      ? -1
      : (partOrder.get(`${issue.cardId}/${issue.partId}`) ?? Number.MAX_SAFE_INTEGER),
    issue.line ?? 0,
  ]
  const sorted = issues
    .map((issue, index) => ({ issue, index, key: rank(issue) }))
    .sort((a, b) => {
      for (let i = 0; i < 4; i += 1) if (a.key[i] !== b.key[i]) return a.key[i] - b.key[i]
      return a.index - b.index
    })
    .map((entry) => entry.issue)

  const errors = sorted.filter((issue) => issue.severity === 'error').length
  return { issues: sorted, errors, warnings: sorted.length - errors, checkedAt: new Date().toISOString() }
}
