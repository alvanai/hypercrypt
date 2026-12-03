import { readFileSync } from 'node:fs'

/**
 * PreToolUse guard for Kiro.
 *
 * Kiro sends the hook event as JSON on STDIN. We block writes to the files that define the
 * project's durable guidance (steering and hooks) so an agent cannot quietly rewrite the rules
 * to make a failure disappear. Everything else is allowed; the agent may still ask the user to
 * change these files manually.
 */

let raw = ''
try {
  raw = readFileSync(0, 'utf8')
} catch {
  process.exit(0)
}

let event
try {
  event = JSON.parse(raw)
} catch {
  process.exit(0)
}

const input = event?.tool_input ?? event?.toolInput ?? {}
const target = String(input.path ?? input.file_path ?? input.filePath ?? input.target ?? '')
const normalized = target.replaceAll('\\', '/')
const protectedPrefixes = ['.kiro/steering/', '.kiro/hooks/']

if (protectedPrefixes.some((prefix) => normalized.includes(prefix))) {
  console.error(
    `Blocked: ${target} is protected project guidance. Ask the user before changing steering or hooks.`,
  )
  process.exit(2)
}

process.exit(0)
