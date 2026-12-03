import LZString from 'lz-string'
import type { Stack } from '../types'
import { cloneAsNew } from './model'
import { normalizeStack } from './validate'

export type Route =
  | { name: 'library' }
  | { name: 'edit'; id: string }
  | { name: 'play'; id: string }
  | { name: 'share'; data: string; stack: Stack | null; error: string | null }

export function encodeStack(stack: Stack): string {
  return LZString.compressToEncodedURIComponent(JSON.stringify(stack))
}

export function decodeStack(data: string): { stack: Stack | null; error: string | null } {
  try {
    const json = LZString.decompressFromEncodedURIComponent(data)
    if (!json) return { stack: null, error: 'This share link is empty or damaged.' }
    const normalized = normalizeStack(JSON.parse(json) as unknown)
    if (!normalized.stack) return normalized
    return { stack: cloneAsNew(normalized.stack), error: null }
  } catch {
    return { stack: null, error: 'This share link could not be raised.' }
  }
}

export function shareUrl(stack: Stack): string {
  return `${window.location.origin}${window.location.pathname}#/s/${encodeStack(stack)}`
}

export function parseRoute(hash = window.location.hash): Route {
  const cleaned = hash.replace(/^#/, '')
  const [pathPart, ...rest] = cleaned.split('/').filter(Boolean)
  if (pathPart === 's' && rest.length > 0) {
    const data = rest.join('/')
    const decoded = decodeStack(data)
    return { name: 'share', data, stack: decoded.stack, error: decoded.error }
  }
  if ((pathPart === 'edit' || pathPart === 'play') && rest[0]) {
    return { name: pathPart, id: decodeURIComponent(rest.join('/')) }
  }
  return { name: 'library' }
}

export function routeHref(route: Route): string {
  if (route.name === 'library') return '#/'
  if (route.name === 'share') return `#/s/${route.data}`
  return `#/${route.name}/${encodeURIComponent(route.id)}`
}

export function navigate(route: Route): void {
  window.location.hash = routeHref(route)
}
