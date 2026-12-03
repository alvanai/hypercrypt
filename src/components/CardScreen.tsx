import type { CSSProperties, PointerEvent as ReactPointerEvent } from 'react'
import type { Card, Part, Stack } from '../types'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../types'
import { PixelArt } from './PixelArt'

export type ResizeHandle = 'n' | 's' | 'e' | 'w' | 'ne' | 'nw' | 'se' | 'sw'

const HANDLES: ResizeHandle[] = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w']

export type ScreenMode = 'edit' | 'play' | 'preview'

interface CardScreenProps {
  stack: Stack
  card: Card
  mode: ScreenMode
  getFieldValue?: (part: Part) => string
  isPartVisible?: (part: Part) => boolean
  selectedPartId?: string | null
  onSelectPart?: (part: Part) => void
  onMoveStart?: (event: ReactPointerEvent, part: Part) => void
  onResizeStart?: (event: ReactPointerEvent, part: Part, handle: ResizeHandle) => void
  onFieldChange?: (part: Part, value: string) => void
  onButtonPress?: (part: Part) => void
  onBackgroundPress?: () => void
  className?: string
}

function textStyle(part: Part): CSSProperties {
  return {
    fontFamily: part.style.font === 'display' ? 'var(--font-display)' : 'var(--font-mono)',
    fontSize: `${part.style.fontSize}px`,
    fontWeight: part.style.bold ? 700 : 400,
    textAlign: part.style.align,
    lineHeight: part.type === 'text' ? 1.16 : 1.3,
    letterSpacing: part.style.font === 'display' ? '0.01em' : '0.01em',
  }
}

function partClass(part: Part, mode: ScreenMode, selected: boolean): string {
  return [
    'part',
    `part--${part.type}`,
    `border-${part.style.border}`,
    part.style.invert ? 'part--invert' : '',
    part.locked ? 'part--locked' : '',
    selected ? 'part--selected' : '',
    mode === 'play' && part.script.trim() && part.type !== 'button' && part.type !== 'field'
      ? 'part--scripted'
      : '',
    mode === 'edit' && !part.visible ? 'part--ghosted' : '',
  ]
    .filter(Boolean)
    .join(' ')
}

export function CardScreen({
  stack,
  card,
  mode,
  getFieldValue,
  isPartVisible,
  selectedPartId,
  onSelectPart,
  onMoveStart,
  onResizeStart,
  onFieldChange,
  onButtonPress,
  onBackgroundPress,
  className,
}: CardScreenProps) {
  const interactive = mode === 'edit'

  return (
    <div
      className={`screen screen--${stack.palette} ${className ?? ''}`}
      data-background={card.background}
      style={{ width: CANVAS_WIDTH, height: CANVAS_HEIGHT }}
      onPointerDown={(event) => {
        if (!interactive) return
        if (event.target === event.currentTarget) onBackgroundPress?.()
      }}
      aria-label={`${card.name} card`}
    >
      {card.parts.map((part, index) => {
        const visible = part.visible && (isPartVisible?.(part) ?? true)
        if (!visible && mode !== 'edit') return null
        const selected = mode === 'edit' && selectedPartId === part.id
        const value = getFieldValue?.(part) ?? part.text
        const style = textStyle(part)

        return (
          <div
            key={part.id}
            className={`${partClass(part, mode, selected)} ${mode === 'edit' ? 'part--interactive' : ''}`}
            style={{
              left: part.x,
              top: part.y,
              width: part.w,
              height: part.h,
              zIndex: index + 1,
            }}
            data-part-id={part.id}
            onPointerDown={(event) => {
              if (!interactive) return
              event.stopPropagation()
              onSelectPart?.(part)
              if (!part.locked) onMoveStart?.(event, part)
            }}
            onClick={(event) => {
              if (mode !== 'play') return
              if (part.type === 'button' || part.type === 'field') return
              if (!part.script.trim()) return
              event.stopPropagation()
              onButtonPress?.(part)
            }}
          >
            {part.type === 'button' &&
              (mode === 'play' ? (
                <button
                  type="button"
                  className="part-button-el"
                  style={style}
                  onClick={(event) => {
                    event.stopPropagation()
                    onButtonPress?.(part)
                  }}
                  aria-label={part.name}
                >
                  {part.text || 'BUTTON'}
                </button>
              ) : (
                <span className="part-button-label" style={style}>
                  {part.text || 'BUTTON'}
                </span>
              ))}

            {part.type === 'field' &&
              (mode === 'play' ? (
                part.h <= 42 ? (
                  <input
                    className="part-field-input"
                    style={style}
                    value={value}
                    placeholder={part.text ? undefined : 'type here'}
                    onChange={(event) => onFieldChange?.(part, event.target.value)}
                    onPointerDown={(event) => event.stopPropagation()}
                    aria-label={part.name}
                    spellCheck={false}
                    autoComplete="off"
                  />
                ) : (
                  <textarea
                    className="part-field-input part-field-textarea"
                    style={style}
                    value={value}
                    placeholder={part.text ? undefined : 'type here'}
                    onChange={(event) => onFieldChange?.(part, event.target.value)}
                    onPointerDown={(event) => event.stopPropagation()}
                    aria-label={part.name}
                    spellCheck={false}
                  />
                )
              ) : (
                <span className={`part-field-text ${value ? '' : 'is-empty'}`} style={style}>
                  {value || (mode === 'edit' ? 'EMPTY FIELD' : '')}
                </span>
              ))}

            {part.type === 'text' && (
              <span className="part-text-el" style={style}>
                {part.text}
              </span>
            )}

            {part.type === 'rect' && (
              <span className="part-rect-label" style={style}>
                {part.text}
              </span>
            )}

            {part.type === 'art' && (
              <div className={`part-art-wrap part-art-${part.text}`}>
                <PixelArt spriteId={part.text} />
              </div>
            )}

            {selected && (
              <>
                <span className="part-tag">{part.name}</span>
                {HANDLES.map((handle) => (
                  <span
                    key={handle}
                    className={`resize-handle resize-${handle}`}
                    onPointerDown={(event) => {
                      event.stopPropagation()
                      onSelectPart?.(part)
                      onResizeStart?.(event, part, handle)
                    }}
                  />
                ))}
              </>
            )}
          </div>
        )
      })}
    </div>
  )
}
