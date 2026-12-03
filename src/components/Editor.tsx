import { useEffect, useMemo, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react'
import type { Card, Part, PartStyle, PartType, Stack } from '../types'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../types'
import { BACKGROUNDS } from '../lib/backgrounds'
import { checkStack, type HealthIssue, type HealthReport } from '../lib/health'
import { clamp, cloneStack, createCard, createPart, uid } from '../lib/model'
import { describeScript } from '../lib/script'
import { downloadStack, removeStack, saveStack } from '../lib/storage'
import { SPRITES } from '../lib/sprites'
import { useFitScale } from '../hooks/useScale'
import { CardScreen, type ResizeHandle } from './CardScreen'
import { Dialog } from './Dialog'
import { PixelArt } from './PixelArt'
import { Player } from './Player'
import { ScreenFrame } from './Screen'
import { ScriptHelp } from './ScriptHelp'
import { ShareDialog } from './ShareDialog'

type Tone = 'info' | 'error' | 'success'

interface EditorProps {
  initialStack: Stack
  onExit: () => void
  notify: (message: string, tone?: Tone) => void
}

const PART_TOOLS: Array<{ type: PartType; label: string }> = [
  { type: 'button', label: 'Button' },
  { type: 'field', label: 'Field' },
  { type: 'text', label: 'Text' },
  { type: 'rect', label: 'Box' },
  { type: 'art', label: 'Art' },
]

const PART_GLYPHS: Record<PartType, string> = {
  button: 'B',
  field: 'F',
  text: 'T',
  rect: '□',
  art: '✦',
}

function uniqueCardName(cards: Card[], base: string): string {
  const names = new Set(cards.map((card) => card.name.toLowerCase()))
  if (!names.has(base.toLowerCase())) return base
  let index = 2
  while (names.has(`${base} ${index}`.toLowerCase())) index += 1
  return `${base} ${index}`
}

function uniquePartName(parts: Part[], base: string): string {
  const names = new Set(parts.map((part) => part.name.toLowerCase()))
  if (!names.has(base.toLowerCase())) return base
  let index = 2
  while (names.has(`${base} ${index}`.toLowerCase())) index += 1
  return `${base} ${index}`
}

function indentBlock(text: string): string {
  return text
    .split('\n')
    .map((line) => (line.trim() ? `  ${line}` : line))
    .join('\n')
}

interface DragState {
  kind: 'move' | 'resize'
  handle?: ResizeHandle
  cardId: string
  partId: string
  startX: number
  startY: number
  origin: { x: number; y: number; w: number; h: number }
  before: Stack
}

interface ConfirmState {
  title: string
  message: string
  confirmLabel: string
  action: () => void
}

export function Editor({ initialStack, onExit, notify }: EditorProps) {
  const [stack, setStack] = useState(() => cloneStack(initialStack))
  const [selectedCardId, setSelectedCardId] = useState(initialStack.startCardId)
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null)
  const [tab, setTab] = useState<'part' | 'card' | 'stack'>('card')
  const [undoStack, setUndoStack] = useState<Stack[]>([])
  const [redoStack, setRedoStack] = useState<Stack[]>([])
  const [dirty, setDirty] = useState(false)
  const [saved, setSaved] = useState(true)
  const [snap, setSnap] = useState(true)
  const [showGrid, setShowGrid] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [shareOpen, setShareOpen] = useState(false)
  const [helpOpen, setHelpOpen] = useState(false)
  const [confirmState, setConfirmState] = useState<ConfirmState | null>(null)
  const [dragging, setDragging] = useState(false)
  const [health, setHealth] = useState<HealthReport | null>(null)

  const stageRef = useRef<HTMLDivElement>(null)
  const scale = useFitScale(stageRef, CANVAS_WIDTH, CANVAS_HEIGHT, 2.2, 0.9)
  const stackRef = useRef(stack)
  const dirtyRef = useRef(dirty)
  const playingRef = useRef(playing)
  const scaleRef = useRef(scale)
  const snapRef = useRef(snap)
  const dragRef = useRef<DragState | null>(null)

  stackRef.current = stack
  dirtyRef.current = dirty
  playingRef.current = playing
  scaleRef.current = scale
  snapRef.current = snap

  const card = stack.cards.find((item) => item.id === selectedCardId) ?? stack.cards[0]
  const cardIndex = stack.cards.findIndex((item) => item.id === card?.id)
  const selectedPart = card?.parts.find((part) => part.id === selectedPartId) ?? null

  const duplicatePartName = selectedPart
    ? card.parts.filter((part) => part.name.trim().toLowerCase() === selectedPart.name.trim().toLowerCase())
        .length > 1
    : false
  const duplicateCardName =
    stack.cards.filter((item) => item.name.trim().toLowerCase() === card.name.trim().toLowerCase()).length > 1

  useEffect(() => {
    if (!dirty) return
    const timer = window.setTimeout(() => {
      saveStack(stackRef.current)
      setDirty(false)
      setSaved(true)
    }, 500)
    return () => window.clearTimeout(timer)
  }, [stack, dirty])

  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (!dirtyRef.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', onBeforeUnload)
    return () => window.removeEventListener('beforeunload', onBeforeUnload)
  }, [])

  useEffect(() => {
    if (!selectedPartId) return
    if (!card?.parts.some((part) => part.id === selectedPartId)) setSelectedPartId(null)
  }, [card, selectedPartId])

  function edit(mutator: (current: Stack) => Stack, history = true): void {
    const current = stackRef.current
    const next = mutator(current)
    if (next === current) return
    if (history) {
      setUndoStack((previous) => [...previous.slice(-49), current])
      setRedoStack([])
    }
    stackRef.current = next
    setStack(next)
    setDirty(true)
    setSaved(false)
  }

  function updateCard(cardId: string, mutator: (value: Card) => Card, history = true): void {
    edit(
      (current) => ({
        ...current,
        cards: current.cards.map((item) => (item.id === cardId ? mutator(item) : item)),
      }),
      history,
    )
  }

  function updatePart(part: Part, mutator: (value: Part) => Part, history = true): void {
    updateCard(
      card.id,
      (value) => ({ ...value, parts: value.parts.map((item) => (item.id === part.id ? mutator(item) : item)) }),
      history,
    )
  }

  function selectCard(cardId: string): void {
    setSelectedCardId(cardId)
    setSelectedPartId(null)
    setTab('card')
  }

  function addCard(): void {
    const created = createCard(uniqueCardName(stack.cards, `Card ${stack.cards.length + 1}`), stack.palette)
    edit((current) => {
      const index = current.cards.findIndex((item) => item.id === card.id)
      const cards = [...current.cards]
      cards.splice(index + 1, 0, created)
      return { ...current, cards }
    })
    setSelectedCardId(created.id)
    setSelectedPartId(null)
    setTab('card')
  }

  function duplicateCard(): void {
    const created = createCard(
      uniqueCardName(stack.cards, `${card.name} copy`),
      stack.palette,
      {
        background: card.background,
        script: card.script,
        parts: card.parts.map((part) => ({ ...part, id: uid('part-') })),
      },
    )
    edit((current) => {
      const index = current.cards.findIndex((item) => item.id === card.id)
      const cards = [...current.cards]
      cards.splice(index + 1, 0, created)
      return { ...current, cards }
    })
    setSelectedCardId(created.id)
    setSelectedPartId(null)
    setTab('card')
    notify('Card duplicated.', 'success')
  }

  function deleteCard(): void {
    if (stack.cards.length <= 1) {
      notify('A stack needs at least one card.', 'error')
      return
    }
    setConfirmState({
      title: 'DELETE THIS CARD?',
      message: `"${card.name}" and everything on it will be removed. You can undo this.`,
      confirmLabel: 'DELETE CARD',
      action: () => {
        const remaining = stackRef.current.cards.filter((item) => item.id !== card.id)
        edit((current) => ({
          ...current,
          cards: current.cards.filter((item) => item.id !== card.id),
          startCardId:
            current.startCardId === card.id ? remaining[0]?.id ?? current.startCardId : current.startCardId,
        }))
        setSelectedCardId(remaining[0]?.id ?? '')
        setSelectedPartId(null)
        notify('Card deleted. Undo is in the top bar.', 'info')
      },
    })
  }

  function moveCard(delta: number): void {
    const index = stack.cards.findIndex((item) => item.id === card.id)
    const target = index + delta
    if (target < 0 || target >= stack.cards.length) return
    edit((current) => {
      const cards = [...current.cards]
      const [item] = cards.splice(index, 1)
      cards.splice(target, 0, item)
      return { ...current, cards }
    })
  }

  function setStartCard(): void {
    edit((current) => ({ ...current, startCardId: card.id }))
    notify(`"${card.name}" is now the first card.`, 'success')
  }

  function addPart(type: PartType): void {
    const created = createPart(type, card.parts)
    updateCard(card.id, (value) => ({ ...value, parts: [...value.parts, created] }))
    setSelectedPartId(created.id)
    setTab('part')
  }

  function duplicatePart(): void {
    if (!selectedPart) return
    const copy: Part = {
      ...selectedPart,
      id: uid('part-'),
      name: uniquePartName(card.parts, `${selectedPart.name} copy`),
      x: clamp(selectedPart.x + 12, 0, CANVAS_WIDTH - selectedPart.w),
      y: clamp(selectedPart.y + 12, 0, CANVAS_HEIGHT - selectedPart.h),
    }
    updateCard(card.id, (value) => ({ ...value, parts: [...value.parts, copy] }))
    setSelectedPartId(copy.id)
    setTab('part')
  }

  function deletePart(): void {
    if (!selectedPart) return
    const name = selectedPart.name
    updateCard(card.id, (value) => ({
      ...value,
      parts: value.parts.filter((item) => item.id !== selectedPart.id),
    }))
    setSelectedPartId(null)
    notify(`"${name}" removed. Undo is in the top bar.`, 'info')
  }

  function reorderPart(delta: number): void {
    if (!selectedPart) return
    const index = card.parts.findIndex((part) => part.id === selectedPart.id)
    const target = index + delta
    if (target < 0 || target >= card.parts.length) return
    updateCard(card.id, (value) => {
      const parts = [...value.parts]
      const [item] = parts.splice(index, 1)
      parts.splice(target, 0, item)
      return { ...value, parts }
    })
  }

  function setFrame(patch: Partial<Pick<Part, 'x' | 'y' | 'w' | 'h'>>): void {
    if (!selectedPart) return
    updatePart(selectedPart, (part) => {
      const w = clamp(patch.w ?? part.w, 8, CANVAS_WIDTH)
      const h = clamp(patch.h ?? part.h, 8, CANVAS_HEIGHT)
      return {
        ...part,
        w,
        h,
        x: clamp(patch.x ?? part.x, 0, CANVAS_WIDTH - w),
        y: clamp(patch.y ?? part.y, 0, CANVAS_HEIGHT - h),
      }
    })
  }

  function updateStyle(patch: Partial<PartStyle>): void {
    if (!selectedPart) return
    updatePart(selectedPart, (part) => ({ ...part, style: { ...part.style, ...patch } }))
  }

  function undo(): void {
    if (undoStack.length === 0) return
    const previous = undoStack[undoStack.length - 1]
    setUndoStack(undoStack.slice(0, -1))
    setRedoStack([...redoStack, stackRef.current])
    stackRef.current = previous
    setStack(previous)
    setDirty(true)
    setSaved(false)
  }

  function redo(): void {
    if (redoStack.length === 0) return
    const next = redoStack[redoStack.length - 1]
    setRedoStack(redoStack.slice(0, -1))
    setUndoStack([...undoStack, stackRef.current])
    stackRef.current = next
    setStack(next)
    setDirty(true)
    setSaved(false)
  }

  function applyPartFrame(
    cardId: string,
    partId: string,
    frame: { x?: number; y?: number; w?: number; h?: number },
  ): void {
    setStack((current) => {
      const next = {
        ...current,
        cards: current.cards.map((item) =>
          item.id !== cardId
            ? item
            : {
                ...item,
                parts: item.parts.map((part) => (part.id === partId ? { ...part, ...frame } : part)),
              },
        ),
      }
      stackRef.current = next
      return next
    })
    setDirty(true)
    setSaved(false)
  }

  function beginDrag(
    event: ReactPointerEvent,
    part: Part,
    kind: 'move' | 'resize',
    handle?: ResizeHandle,
  ): void {
    if (playingRef.current) return
    event.preventDefault()
    dragRef.current = {
      kind,
      handle,
      cardId: card.id,
      partId: part.id,
      startX: event.clientX,
      startY: event.clientY,
      origin: { x: part.x, y: part.y, w: part.w, h: part.h },
      before: cloneStack(stackRef.current),
    }
    setDragging(true)
  }

  useEffect(() => {
    const onPointerMove = (event: PointerEvent) => {
      const drag = dragRef.current
      if (!drag) return
      const scaleValue = Math.max(scaleRef.current, 0.1)
      const dx = (event.clientX - drag.startX) / scaleValue
      const dy = (event.clientY - drag.startY) / scaleValue

      if (drag.kind === 'move') {
        let x = Math.round(drag.origin.x + dx)
        let y = Math.round(drag.origin.y + dy)
        if (snapRef.current) {
          x = Math.round(x / 8) * 8
          y = Math.round(y / 8) * 8
        }
        applyPartFrame(drag.cardId, drag.partId, {
          x: clamp(x, 0, CANVAS_WIDTH - drag.origin.w),
          y: clamp(y, 0, CANVAS_HEIGHT - drag.origin.h),
        })
        return
      }

      const handle = drag.handle ?? 'se'
      const right = drag.origin.x + drag.origin.w
      const bottom = drag.origin.y + drag.origin.h
      let { x, y, w, h } = drag.origin
      if (handle.includes('e')) w = clamp(Math.round(w + dx), 8, CANVAS_WIDTH - x)
      if (handle.includes('s')) h = clamp(Math.round(h + dy), 8, CANVAS_HEIGHT - y)
      if (handle.includes('w')) {
        const nextX = clamp(Math.round(x + dx), 0, right - 8)
        w = right - nextX
        x = nextX
      }
      if (handle.includes('n')) {
        const nextY = clamp(Math.round(y + dy), 0, bottom - 8)
        h = bottom - nextY
        y = nextY
      }
      applyPartFrame(drag.cardId, drag.partId, { x, y, w, h })
    }

    const onPointerUp = () => {
      const drag = dragRef.current
      if (!drag) return
      dragRef.current = null
      setDragging(false)
      setUndoStack((previous) => [...previous.slice(-49), drag.before])
      setRedoStack([])
      setDirty(true)
    }

    window.addEventListener('pointermove', onPointerMove)
    window.addEventListener('pointerup', onPointerUp)
    window.addEventListener('pointercancel', onPointerUp)
    return () => {
      window.removeEventListener('pointermove', onPointerMove)
      window.removeEventListener('pointerup', onPointerUp)
      window.removeEventListener('pointercancel', onPointerUp)
    }
  }, [])

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (playingRef.current) return
      if (document.querySelector('.dialog-backdrop')) return
      const target = event.target as HTMLElement | null
      const tag = target?.tagName
      const inField =
        tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable === true

      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'z') {
        event.preventDefault()
        if (event.shiftKey) redo()
        else undo()
        return
      }
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'y') {
        event.preventDefault()
        redo()
        return
      }
      if (inField) return
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'd') {
        event.preventDefault()
        duplicatePart()
        return
      }
      if (event.key === 'Delete' || event.key === 'Backspace') {
        if (selectedPartId) {
          event.preventDefault()
          deletePart()
        }
        return
      }
      if (event.key === 'Escape') {
        setSelectedPartId(null)
        return
      }
      if (!selectedPartId) return
      const step = event.shiftKey ? 8 : 1
      let dx = 0
      let dy = 0
      if (event.key === 'ArrowLeft') dx = -step
      if (event.key === 'ArrowRight') dx = step
      if (event.key === 'ArrowUp') dy = -step
      if (event.key === 'ArrowDown') dy = step
      if (dx === 0 && dy === 0) return
      event.preventDefault()
      if (!selectedPart) return
      updatePart(selectedPart, (part) => ({
        ...part,
        x: clamp(part.x + dx, 0, CANVAS_WIDTH - part.w),
        y: clamp(part.y + dy, 0, CANVAS_HEIGHT - part.h),
      }))
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const leave = () => {
    saveStack(stackRef.current)
    onExit()
  }

  const playtest = () => {
    saveStack(stackRef.current)
    setDirty(false)
    setSaved(true)
    setPlaying(true)
  }

  const exportStack = () => {
    downloadStack(stackRef.current)
    notify('Stack exported as JSON.', 'success')
  }

  const runHealthCheck = () => {
    setHealth(checkStack(stackRef.current))
  }

  const focusHealthIssue = (issue: HealthIssue) => {
    if (!issue.cardId) return
    setSelectedCardId(issue.cardId)
    setSelectedPartId(issue.partId ?? null)
    setTab(issue.partId ? 'part' : 'card')
  }
  const deleteStack = () => {
    setConfirmState({
      title: 'DELETE THIS STACK?',
      message: `"${stack.title}" will be removed from your library. This cannot be undone once you leave the editor.`,
      confirmLabel: 'DELETE STACK',
      action: () => {
        removeStack(stackRef.current.id)
        notify('Stack deleted.', 'info')
        onExit()
      },
    })
  }

  if (playing) {
    return (
      <Player
        stack={stack}
        isShared={false}
        onExit={() => setPlaying(false)}
        onEdit={() => setPlaying(false)}
        onSaveCopy={() => notify('This is a live playtest of the stack in the editor.', 'info')}
        notify={notify}
      />
    )
  }

  const cardNames = stack.cards.map((item) => item.name)
  const fieldNames = card.parts.filter((part) => part.type === 'field').map((part) => part.name)
  const partNames = card.parts.map((part) => part.name)

  return (
    <div className="editor">
      <header className="editor-topbar">
        <div className="editor-topbar-group">
          <button type="button" className="btn btn--small btn--ghost" onClick={leave}>
            ← LIBRARY
          </button>
          <div className="editor-title">
            <span className="editor-title-kicker">EDITING STACK</span>
            <h1>{stack.title || 'Untitled Haunting'}</h1>
          </div>
        </div>
        <span className={`editor-save-state ${dirty ? 'is-dirty' : ''}`}>
          <i aria-hidden="true" />
          {dirty ? 'UNSAVED' : saved ? 'SAVED' : 'READY'}
        </span>
        <div className="editor-topbar-actions">
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={undo}
            disabled={undoStack.length === 0}
            title="Undo (Ctrl+Z)"
          >
            UNDO
          </button>
          <button
            type="button"
            className="btn btn--small btn--ghost"
            onClick={redo}
            disabled={redoStack.length === 0}
            title="Redo (Ctrl+Shift+Z)"
          >
            REDO
          </button>
          <button type="button" className="btn btn--small" onClick={() => setShareOpen(true)}>
            SHARE
          </button>
          <button type="button" className="btn btn--small" onClick={exportStack}>
            EXPORT
          </button>
          <button type="button" className="btn btn--small btn--primary" onClick={playtest}>
            ▶ PLAYTEST
          </button>
        </div>
      </header>

      <div className="editor-body">
        <aside className="editor-rail">
          <section className="rail-section">
            <div className="rail-head">
              <span>CARDS</span>
              <button type="button" className="icon-btn" onClick={addCard} title="Add a card" aria-label="Add a card">
                +
              </button>
            </div>
            <ol className="card-list">
              {stack.cards.map((item, index) => (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`card-item ${item.id === card.id ? 'is-active' : ''}`}
                    onClick={() => selectCard(item.id)}
                  >
                    <span className="card-item-index">{String(index + 1).padStart(2, '0')}</span>
                    <span className="card-thumb" data-background={item.background} aria-hidden="true" />
                    <span className="card-item-name">{item.name}</span>
                    {item.id === stack.startCardId ? <span className="card-badge">START</span> : null}
                  </button>
                </li>
              ))}
            </ol>
            <div className="rail-actions">
              <button type="button" className="btn btn--tiny" onClick={duplicateCard}>
                DUPLICATE
              </button>
              <button
                type="button"
                className="btn btn--tiny"
                onClick={() => moveCard(-1)}
                disabled={cardIndex <= 0}
                title="Move card up"
              >
                ↑
              </button>
              <button
                type="button"
                className="btn btn--tiny"
                onClick={() => moveCard(1)}
                disabled={cardIndex >= stack.cards.length - 1}
                title="Move card down"
              >
                ↓
              </button>
              <button type="button" className="btn btn--tiny btn--danger" onClick={deleteCard}>
                DEL
              </button>
            </div>
          </section>

          <section className="rail-section rail-section--parts">
            <div className="rail-head">
              <span>PARTS · {card.parts.length}</span>
              <button
                type="button"
                className="icon-btn"
                onClick={() => setTab('part')}
                title="Open the part inspector"
                aria-label="Open the part inspector"
              >
                ⓘ
              </button>
            </div>
            {card.parts.length === 0 ? (
              <p className="rail-empty">Nothing on this card yet. Add a button, a field, or a ghost.</p>
            ) : (
              <ul className="part-list">
                {[...card.parts].reverse().map((part) => (
                  <li key={part.id}>
                    <button
                      type="button"
                      className={`part-item ${part.id === selectedPartId ? 'is-active' : ''}`}
                      onClick={() => {
                        setSelectedPartId(part.id)
                        setTab('part')
                      }}
                    >
                      <span className={`part-icon part-icon--${part.type}`}>{PART_GLYPHS[part.type]}</span>
                      <span className="part-item-name">{part.name}</span>
                      <span
                        className="part-eye"
                        role="button"
                        tabIndex={0}
                        aria-label={part.visible ? `Hide ${part.name}` : `Show ${part.name}`}
                        onClick={(event) => {
                          event.stopPropagation()
                          updatePart(part, (value) => ({ ...value, visible: !value.visible }))
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            event.stopPropagation()
                            updatePart(part, (value) => ({ ...value, visible: !value.visible }))
                          }
                        }}
                      >
                        {part.visible ? '◉' : '○'}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <div className="rail-foot">
            <span>512 × 342</span>
            <span>{card.parts.length} LAYERS</span>
          </div>
        </aside>

        <main className="editor-stage">
          <div className="editor-toolbar">
            <div className="tool-group">
              <span className="tool-label">ADD</span>
              {PART_TOOLS.map((tool) => (
                <button key={tool.type} type="button" className="tool-btn" onClick={() => addPart(tool.type)}>
                  + {tool.label.toUpperCase()}
                </button>
              ))}
            </div>
            <div className="tool-group">
              <button
                type="button"
                className={`tool-btn ${snap ? 'is-on' : ''}`}
                aria-pressed={snap}
                onClick={() => setSnap((value) => !value)}
              >
                SNAP 8PX
              </button>
              <button
                type="button"
                className={`tool-btn ${showGrid ? 'is-on' : ''}`}
                aria-pressed={showGrid}
                onClick={() => setShowGrid((value) => !value)}
              >
                GRID
              </button>
              <span className="zoom-readout">{Math.round(scale * 100)}%</span>
            </div>
          </div>

          <div className={`editor-canvas-wrap ${dragging ? 'is-dragging' : ''}`} ref={stageRef}>
            <div className="editor-canvas">
              <ScreenFrame scale={scale} className="editor-screen-frame">
                <CardScreen
                  stack={stack}
                  card={card}
                  mode="edit"
                  selectedPartId={selectedPartId}
                  onSelectPart={(part) => {
                    setSelectedPartId(part.id)
                    setTab('part')
                  }}
                  onMoveStart={(event, part) => beginDrag(event, part, 'move')}
                  onResizeStart={(event, part, handle) => beginDrag(event, part, 'resize', handle)}
                  onBackgroundPress={() => {
                    setSelectedPartId(null)
                    setTab('card')
                  }}
                />
                {showGrid ? <div className="editor-grid" aria-hidden="true" /> : null}
              </ScreenFrame>
            </div>
          </div>

          <div className="canvas-hint">
            <span>
              {selectedPart
                ? `${selectedPart.type.toUpperCase()} · ${selectedPart.name}`
                : 'SELECT A PART OR ADD ONE FROM THE TOOLBAR'}
            </span>
            <span>DRAG TO MOVE · ARROWS NUDGE · CTRL+D DUPLICATES · DEL REMOVES</span>
          </div>
        </main>

        <aside className="editor-inspector">
          <div className="inspector-tabs" role="tablist" aria-label="Inspector">
            {(['part', 'card', 'stack'] as const).map((item) => (
              <button
                key={item}
                type="button"
                role="tab"
                aria-selected={tab === item}
                className={`inspector-tab ${tab === item ? 'is-active' : ''}`}
                onClick={() => setTab(item)}
              >
                {item.toUpperCase()}
              </button>
            ))}
          </div>

          <div className="inspector-body">
            {tab === 'part' ? (
              selectedPart ? (
                <>
                  <div className="inspector-head">
                    <div>
                      <span className="inspector-kicker">{selectedPart.type.toUpperCase()}</span>
                      <h2>{selectedPart.name}</h2>
                    </div>
                    <div className="inspector-head-actions">
                      <button
                        type="button"
                        className={`icon-btn ${selectedPart.visible ? 'is-on' : ''}`}
                        title={selectedPart.visible ? 'Hide part' : 'Show part'}
                        aria-label={selectedPart.visible ? 'Hide part' : 'Show part'}
                        onClick={() =>
                          updatePart(selectedPart, (part) => ({ ...part, visible: !part.visible }))
                        }
                      >
                        {selectedPart.visible ? '◉' : '○'}
                      </button>
                      <button
                        type="button"
                        className={`icon-btn ${selectedPart.locked ? 'is-on' : ''}`}
                        title={selectedPart.locked ? 'Unlock part' : 'Lock part'}
                        aria-label={selectedPart.locked ? 'Unlock part' : 'Lock part'}
                        onClick={() => updatePart(selectedPart, (part) => ({ ...part, locked: !part.locked }))}
                      >
                        {selectedPart.locked ? '▣' : '▢'}
                      </button>
                    </div>
                  </div>

                  <section className="prop-group">
                    <h3>IDENTITY</h3>
                    <label className="field-label" htmlFor="part-name">
                      NAME
                    </label>
                    <input
                      id="part-name"
                      className="input"
                      value={selectedPart.name}
                      onChange={(event) =>
                        updatePart(selectedPart, (part) => ({ ...part, name: event.target.value }))
                      }
                    />
                    {duplicatePartName ? (
                      <p className="prop-warn">Another part on this card has the same name. Scripts will find the first one.</p>
                    ) : null}

                    {selectedPart.type === 'art' ? (
                      <>
                        <label className="field-label">SPRITE</label>
                        <div className="sprite-grid">
                          {SPRITES.map((sprite) => (
                            <button
                              key={sprite.id}
                              type="button"
                              className={`sprite-cell ${selectedPart.text === sprite.id ? 'is-active' : ''}`}
                              onClick={() =>
                                updatePart(selectedPart, (part) => ({ ...part, text: sprite.id }))
                              }
                              title={sprite.label}
                            >
                              <PixelArt spriteId={sprite.id} />
                              <span>{sprite.label}</span>
                            </button>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <label className="field-label" htmlFor="part-text">
                          {selectedPart.type === 'field'
                            ? 'STARTING TEXT'
                            : selectedPart.type === 'button'
                              ? 'BUTTON LABEL'
                              : 'TEXT'}
                        </label>
                        <textarea
                          id="part-text"
                          className="textarea"
                          rows={selectedPart.type === 'field' ? 2 : 3}
                          value={selectedPart.text}
                          onChange={(event) =>
                            updatePart(selectedPart, (part) => ({ ...part, text: event.target.value }))
                          }
                          placeholder={
                            selectedPart.type === 'field' ? 'The field starts empty.' : 'Say something.'
                          }
                        />
                        {selectedPart.type === 'field' ? (
                          <p className="prop-hint">
                            Fields hold typed text. Their value survives card changes for the whole session.
                          </p>
                        ) : null}
                      </>
                    )}
                  </section>

                  <section className="prop-group">
                    <h3>FRAME</h3>
                    <div className="prop-grid">
                      <label>
                        <span>X</span>
                        <input
                          className="input"
                          type="number"
                          value={Math.round(selectedPart.x)}
                          onChange={(event) => setFrame({ x: Number(event.target.value) })}
                        />
                      </label>
                      <label>
                        <span>Y</span>
                        <input
                          className="input"
                          type="number"
                          value={Math.round(selectedPart.y)}
                          onChange={(event) => setFrame({ y: Number(event.target.value) })}
                        />
                      </label>
                      <label>
                        <span>W</span>
                        <input
                          className="input"
                          type="number"
                          value={Math.round(selectedPart.w)}
                          onChange={(event) => setFrame({ w: Number(event.target.value) })}
                        />
                      </label>
                      <label>
                        <span>H</span>
                        <input
                          className="input"
                          type="number"
                          value={Math.round(selectedPart.h)}
                          onChange={(event) => setFrame({ h: Number(event.target.value) })}
                        />
                      </label>
                    </div>
                  </section>

                  <section className="prop-group">
                    <h3>STYLE</h3>
                    <div className="prop-grid prop-grid--two">
                      <label>
                        <span>FONT</span>
                        <select
                          className="input"
                          value={selectedPart.style.font}
                          onChange={(event) =>
                            updateStyle({ font: event.target.value as PartStyle['font'] })
                          }
                        >
                          <option value="display">Pixel display</option>
                          <option value="mono">Typewriter</option>
                        </select>
                      </label>
                      <label>
                        <span>SIZE</span>
                        <input
                          className="input"
                          type="number"
                          min={7}
                          max={72}
                          value={selectedPart.style.fontSize}
                          onChange={(event) =>
                            updateStyle({ fontSize: clamp(Number(event.target.value) || 12, 7, 72) })
                          }
                        />
                      </label>
                    </div>
                    <span className="field-label">ALIGN</span>
                    <div className="seg">
                      {(['left', 'center', 'right'] as const).map((align) => (
                        <button
                          key={align}
                          type="button"
                          className={`seg-btn ${selectedPart.style.align === align ? 'is-active' : ''}`}
                          onClick={() => updateStyle({ align })}
                        >
                          {align.toUpperCase()}
                        </button>
                      ))}
                    </div>
                    <span className="field-label">BORDER</span>
                    <div className="seg">
                      {(['none', 'single', 'double'] as const).map((border) => (
                        <button
                          key={border}
                          type="button"
                          className={`seg-btn ${selectedPart.style.border === border ? 'is-active' : ''}`}
                          onClick={() => updateStyle({ border })}
                        >
                          {border.toUpperCase()}
                        </button>
                      ))}
                    </div>
                    <div className="check-row">
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={selectedPart.style.bold}
                          onChange={(event) => updateStyle({ bold: event.target.checked })}
                        />
                        <span>BOLD</span>
                      </label>
                      <label className="check">
                        <input
                          type="checkbox"
                          checked={selectedPart.style.invert}
                          onChange={(event) => updateStyle({ invert: event.target.checked })}
                        />
                        <span>INVERT</span>
                      </label>
                    </div>
                  </section>

                  {selectedPart.type !== 'field' ? (
                    <section className="prop-group">
                      <h3>BEHAVIOR</h3>
                      <ScriptEditor
                        value={selectedPart.script}
                        onChange={(value) =>
                          updatePart(selectedPart, (part) => ({ ...part, script: value }))
                        }
                        kind="click"
                        cardNames={cardNames}
                        fieldNames={fieldNames}
                        partNames={partNames}
                        onHelp={() => setHelpOpen(true)}
                      />
                    </section>
                  ) : (
                    <section className="prop-group">
                      <h3>BEHAVIOR</h3>
                      <p className="prop-hint">
                        Fields collect text. Read them from a button or card script with{' '}
                        <code>put field "{selectedPart.name}" into guest</code>.
                      </p>
                    </section>
                  )}

                  <div className="inspector-footer">
                    <button type="button" className="btn btn--small" onClick={duplicatePart}>
                      DUPLICATE
                    </button>
                    <button type="button" className="btn btn--small" onClick={() => reorderPart(1)}>
                      FORWARD
                    </button>
                    <button type="button" className="btn btn--small" onClick={() => reorderPart(-1)}>
                      BACK
                    </button>
                    <button type="button" className="btn btn--small btn--danger" onClick={deletePart}>
                      DELETE
                    </button>
                  </div>
                </>
              ) : (
                <div className="inspector-empty">
                  <PixelArt spriteId="spider" className="inspector-empty-art" />
                  <h2>NOTHING SELECTED</h2>
                  <p>Pick a part on the canvas, or add something new to this card.</p>
                  <div className="inspector-empty-actions">
                    {PART_TOOLS.map((tool) => (
                      <button
                        key={tool.type}
                        type="button"
                        className="btn btn--small"
                        onClick={() => addPart(tool.type)}
                      >
                        + {tool.label.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
              )
            ) : null}

            {tab === 'card' ? (
              <>
                <div className="inspector-head">
                  <div>
                    <span className="inspector-kicker">
                      CARD {cardIndex + 1} OF {stack.cards.length}
                    </span>
                    <h2>{card.name}</h2>
                  </div>
                </div>

                <section className="prop-group">
                  <h3>IDENTITY</h3>
                  <label className="field-label" htmlFor="card-name">
                    CARD NAME
                  </label>
                  <input
                    id="card-name"
                    className="input"
                    value={card.name}
                    onChange={(event) =>
                      updateCard(card.id, (value) => ({ ...value, name: event.target.value }))
                    }
                  />
                  {duplicateCardName ? (
                    <p className="prop-warn">Another card has this name. <code>go to card</code> will find the first one.</p>
                  ) : null}
                  <button
                    type="button"
                    className="btn btn--small btn--wide"
                    onClick={setStartCard}
                    disabled={stack.startCardId === card.id}
                  >
                    {stack.startCardId === card.id ? 'THIS IS THE START CARD' : 'SET AS START CARD'}
                  </button>
                </section>

                <section className="prop-group">
                  <h3>BACKGROUND</h3>
                  <div className="swatch-grid">
                    {BACKGROUNDS.map((background) => (
                      <button
                        key={background.id}
                        type="button"
                        className={`bg-swatch ${card.background === background.id ? 'is-active' : ''}`}
                        data-background={background.id}
                        onClick={() =>
                          updateCard(card.id, (value) => ({ ...value, background: background.id }))
                        }
                        title={background.hint}
                      >
                        <span className="bg-swatch-name">{background.label}</span>
                      </button>
                    ))}
                  </div>
                  <p className="prop-hint">
                    {BACKGROUNDS.find((background) => background.id === card.background)?.hint}
                  </p>
                </section>

                <section className="prop-group">
                  <h3>CARD SCRIPT</h3>
                  <p className="prop-hint">Runs every time this card opens, including the first time.</p>
                  <ScriptEditor
                    value={card.script}
                    onChange={(value) => updateCard(card.id, (item) => ({ ...item, script: value }))}
                    kind="openCard"
                    cardNames={cardNames}
                    fieldNames={fieldNames}
                    partNames={partNames}
                    onHelp={() => setHelpOpen(true)}
                  />
                </section>

                <div className="inspector-footer">
                  <button type="button" className="btn btn--small" onClick={duplicateCard}>
                    DUPLICATE CARD
                  </button>
                  <button type="button" className="btn btn--small btn--danger" onClick={deleteCard}>
                    DELETE CARD
                  </button>
                </div>
              </>
            ) : null}

            {tab === 'stack' ? (
              <>
                <div className="inspector-head">
                  <div>
                    <span className="inspector-kicker">STACK</span>
                    <h2>{stack.title}</h2>
                  </div>
                </div>

                <section className="prop-group">
                  <h3>METADATA</h3>
                  <label className="field-label" htmlFor="stack-title">
                    TITLE
                  </label>
                  <input
                    id="stack-title"
                    className="input"
                    value={stack.title}
                    onChange={(event) => edit((current) => ({ ...current, title: event.target.value }))}
                  />
                  <label className="field-label" htmlFor="stack-author">
                    AUTHOR
                  </label>
                  <input
                    id="stack-author"
                    className="input"
                    value={stack.author}
                    placeholder="Anonymous"
                    onChange={(event) => edit((current) => ({ ...current, author: event.target.value }))}
                  />
                  <label className="field-label" htmlFor="stack-blurb">
                    BLURB
                  </label>
                  <textarea
                    id="stack-blurb"
                    className="textarea"
                    rows={3}
                    value={stack.blurb}
                    placeholder="What waits inside?"
                    onChange={(event) => edit((current) => ({ ...current, blurb: event.target.value }))}
                  />
                </section>

                <section className="prop-group">
                  <h3>INK</h3>
                  <div className="seg">
                    {(['midnight', 'bone'] as const).map((palette) => (
                      <button
                        key={palette}
                        type="button"
                        className={`seg-btn ${stack.palette === palette ? 'is-active' : ''}`}
                        onClick={() => edit((current) => ({ ...current, palette }))}
                      >
                        {palette === 'midnight' ? 'MIDNIGHT' : 'BONE'}
                      </button>
                    ))}
                  </div>
                  <p className="prop-hint">
                    Midnight is bone ink on black. Bone is black ink on aged paper. Your cards keep their own
                    background patterns.
                  </p>
                  <label className="field-label" htmlFor="start-card">
                    START CARD
                  </label>
                  <select
                    id="start-card"
                    className="input"
                    value={stack.startCardId}
                    onChange={(event) =>
                      edit((current) => ({ ...current, startCardId: event.target.value }))
                    }
                  >
                    {stack.cards.map((item) => (
                      <option key={item.id} value={item.id}>
                        {item.name}
                      </option>
                    ))}
                  </select>
                </section>

                <section className="prop-group">
                  <h3>DISTRIBUTION</h3>
                  <p className="prop-hint">
                    {stack.cards.length} cards ·{' '}
                    {stack.cards.reduce((total, item) => total + item.parts.length, 0)} parts. No server, no
                    account. The whole stack rides inside the share link.
                  </p>
                  <div className="stack-actions">
                    <button type="button" className="btn btn--small" onClick={() => setShareOpen(true)}>
                      SHARE LINK
                    </button>
                    <button type="button" className="btn btn--small" onClick={exportStack}>
                      EXPORT JSON
                    </button>
                  </div>
                </section>

                <section className="prop-group health-group">
                  <h3>HEALTH</h3>
                  <p className="prop-hint">Check structure, scripts, and navigation before you share.</p>
                  <button type="button" className="btn btn--small btn--wide" onClick={runHealthCheck}>
                    RUN CHECK
                  </button>
                  {health ? (
                    <div className="health-report">
                      <p className={`health-summary ${health.errors > 0 ? 'is-bad' : 'is-good'}`} role="status">
                        {health.errors} errors · {health.warnings} warnings
                      </p>
                      {health.issues.length === 0 ? (
                        <p className="health-empty">No issues found. This haunting is ready.</p>
                      ) : (
                        <ul className="health-list">
                          {health.issues.map((issue, index) => (
                            <li key={`-${index}`}>
                              <button
                                type="button"
                                className={`health-issue is-${issue.severity}`}
                                onClick={() => focusHealthIssue(issue)}
                                disabled={!issue.cardId}
                              >
                                <span className="health-severity">{issue.severity === 'error' ? 'ERR' : 'WARN'}</span>
                                <span className="health-text">
                                  {issue.message}
                                  {issue.cardName ? (
                                    <span className="health-context">
                                      {issue.cardName}
                                      {issue.partName ? ` › ${issue.partName}` : ''}
                                    </span>
                                  ) : null}
                                </span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>
                  ) : null}
                </section>
                <section className="prop-group prop-group--danger">
                  <h3>DANGER</h3>
                  <button type="button" className="btn btn--small btn--danger btn--wide" onClick={deleteStack}>
                    DELETE THIS STACK
                  </button>
                </section>
              </>
            ) : null}
          </div>
        </aside>
      </div>

      {shareOpen ? <ShareDialog stack={stack} onClose={() => setShareOpen(false)} notify={notify} /> : null}
      {helpOpen ? <ScriptHelp onClose={() => setHelpOpen(false)} /> : null}
      {confirmState ? (
        <Dialog
          title={confirmState.title}
          onClose={() => setConfirmState(null)}
          actions={
            <>
              <button type="button" className="btn" onClick={() => setConfirmState(null)}>
                CANCEL
              </button>
              <button
                type="button"
                className="btn btn--primary"
                onClick={() => {
                  confirmState.action()
                  setConfirmState(null)
                }}
              >
                {confirmState.confirmLabel}
              </button>
            </>
          }
        >
          <p className="confirm-copy">{confirmState.message}</p>
        </Dialog>
      ) : null}
    </div>
  )
}

interface ScriptEditorProps {
  value: string
  onChange: (value: string) => void
  kind: 'click' | 'openCard'
  cardNames: string[]
  fieldNames: string[]
  partNames: string[]
  onHelp: () => void
}

function ScriptEditor({
  value,
  onChange,
  kind,
  cardNames,
  fieldNames,
  partNames,
  onHelp,
}: ScriptEditorProps) {
  const parsed = useMemo(() => describeScript(value), [value])
  const eventName = kind === 'openCard' ? 'openCard' : 'click'
  const hasHandler = parsed.handlers.includes(eventName.toLowerCase())

  const snippets = useMemo(() => {
    const firstCard = cardNames[0] ?? 'Card 1'
    const secondCard = cardNames[1] ?? firstCard
    const firstField = fieldNames[0] ?? 'note'
    const firstPart = partNames[0] ?? 'title'
    return [
      {
        label: 'ANSWER',
        body: 'answer "The house is listening."',
      },
      {
        label: 'GO TO CARD',
        body: `go to card ${JSON.stringify(firstCard)}`,
      },
      {
        label: 'IF / ELSE',
        body: `if field ${JSON.stringify(firstField)} is "HOLLOW" then\n  go to card ${JSON.stringify(secondCard)}\nelse\n  answer "That was not the word."\nend if`,
      },
      {
        label: 'HIDE PART',
        body: `hide ${JSON.stringify(firstPart)}`,
      },
    ]
  }, [cardNames, fieldNames, partNames])

  const insert = (body: string) => {
    if (!value.trim()) {
      onChange(`on ${eventName}\n${indentBlock(body)}\nend ${eventName}`)
      return
    }
    const endPattern = new RegExp(`^end\\s+${eventName}\\s*$`, 'im')
    const match = endPattern.exec(value)
    if (match && !parsed.error) {
      const before = value.slice(0, match.index).replace(/\s+$/, '')
      const after = value.slice(match.index)
      onChange(`${before}\n${indentBlock(body)}\n${after}`)
      return
    }
    onChange(`${value.replace(/\s+$/, '')}\n\non ${eventName}\n${indentBlock(body)}\nend ${eventName}`)
  }

  return (
    <div className="script-editor">
      <div className="script-head">
        <span className={`script-status ${parsed.error ? 'is-error' : hasHandler ? 'is-ok' : 'is-idle'}`}>
          {parsed.error
            ? `ERROR · LINE ${parsed.error.line}`
            : hasHandler
              ? `ON ${eventName.toUpperCase()}`
              : `NO ${eventName.toUpperCase()} HANDLER`}
        </span>
        <button type="button" className="link-button" onClick={onHelp}>
          SYNTAX HELP
        </button>
      </div>
      <textarea
        className="script-textarea"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        spellCheck={false}
        rows={10}
        aria-label={`${eventName} script`}
        placeholder={`on ${eventName}\n  answer "Boo."\nend ${eventName}`}
      />
      {parsed.error ? <p className="script-error">{parsed.error.message}</p> : null}
      <div className="script-snippets">
        <span className="script-snippets-label">INSERT</span>
        {snippets.map((snippet) => (
          <button
            key={snippet.label}
            type="button"
            className="snippet-btn"
            onClick={() => insert(snippet.body)}
            title={snippet.body}
          >
            {snippet.label}
          </button>
        ))}
      </div>
      <p className="script-footnote">
        {hasHandler
          ? `The handler runs when this ${kind === 'openCard' ? 'card opens' : 'part is clicked'}.`
          : `Add an on ${eventName} handler to make this script run.`}
      </p>
    </div>
  )
}
