import type { Stack } from '../types'
import { cloneStack, uid } from './model'
import { normalizeStack } from './validate'

const STORAGE_KEY = 'hypercrypt.library.v1'

export function readStacks(): Stack[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as unknown
    if (!Array.isArray(parsed)) return []
    return parsed
      .map((item) => normalizeStack(item).stack)
      .filter((stack): stack is Stack => stack !== null)
  } catch {
    return []
  }
}

export function writeStacks(stacks: Stack[]): boolean {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stacks))
    return true
  } catch {
    return false
  }
}

export function ensureSeeded(samples: Stack[]): Stack[] {
  const existing = readStacks()
  if (localStorage.getItem(STORAGE_KEY) !== null) return existing
  const seeded = samples.map((sample) => {
    const copy = cloneStack(sample)
    copy.createdAt = new Date().toISOString()
    copy.updatedAt = copy.createdAt
    return copy
  })
  writeStacks(seeded)
  return seeded
}

export function restoreSamples(samples: Stack[]): Stack[] {
  const existing = readStacks()
  const byId = new Map(existing.map((stack) => [stack.id, stack]))
  for (const sample of samples) {
    if (!byId.has(sample.id)) byId.set(sample.id, cloneStack(sample))
  }
  const merged = [...byId.values()]
  writeStacks(merged)
  return merged
}

export function saveStack(stack: Stack): Stack {
  const stacks = readStacks()
  const saved: Stack = { ...cloneStack(stack), updatedAt: new Date().toISOString() }
  const index = stacks.findIndex((item) => item.id === saved.id)
  if (index >= 0) stacks[index] = saved
  else stacks.unshift(saved)
  writeStacks(stacks)
  return saved
}

export function removeStack(id: string): Stack[] {
  const next = readStacks().filter((stack) => stack.id !== id)
  writeStacks(next)
  return next
}

export function importStack(raw: unknown): { stack: Stack | null; error: string | null } {
  const normalized = normalizeStack(raw)
  if (!normalized.stack) return normalized
  const stack = normalized.stack
  stack.id = uid('stack-')
  stack.title = stack.title || 'Imported Haunting'
  return { stack, error: null }
}

export function downloadStack(stack: Stack): void {
  const blob = new Blob([JSON.stringify(stack, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${stack.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'stack'}.hypercrypt.json`
  document.body.appendChild(link)
  link.click()
  link.remove()
  URL.revokeObjectURL(url)
}
