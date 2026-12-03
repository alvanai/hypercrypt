import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'

const pkg = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'))
const lines = [
  `HyperCrypt ${pkg.version} — ${pkg.description}`,
  `Runtime: Node ${process.version} on ${process.platform}`,
]

try {
  const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
  const status = execFileSync('git', ['status', '--short'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim()
  lines.push(`Git branch: ${branch}`)
  lines.push(status ? `Working tree:\n${status}` : 'Working tree: clean')
} catch {
  lines.push('Git: not initialized in this workspace yet.')
}

lines.push(
  'Before editing: read .kiro/steering/*.md, keep the canvas 512×342, and run npm run verify.',
)
lines.push('Active spec: .kiro/specs/stack-health/tasks.md')

console.log(lines.join('\n'))
