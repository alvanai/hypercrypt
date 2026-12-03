import { useEffect, useReducer, useRef, useState } from 'react'
import type { Card, Part, ScriptServices, Stack } from '../types'
import { CANVAS_HEIGHT, CANVAS_WIDTH } from '../types'
import { useFitScale } from '../hooks/useScale'
import { executeScript } from '../lib/script'
import { playSound } from '../lib/sound'
import { CardScreen } from './CardScreen'
import { Dialog } from './Dialog'
import { PixelArt } from './PixelArt'
import { ScreenFrame } from './Screen'
import { ShareDialog } from './ShareDialog'

interface PlayerProps {
  stack: Stack
  isShared: boolean
  onExit: () => void
  onEdit: (id: string) => void
  onSaveCopy: () => void
  notify: (message: string, tone?: 'info' | 'error' | 'success') => void
}

const PARTICLE_POSITIONS = [
  { left: '12%', top: '22%', delay: '0s', duration: '11s' },
  { left: '28%', top: '68%', delay: '2s', duration: '14s' },
  { left: '46%', top: '12%', delay: '4s', duration: '12s' },
  { left: '64%', top: '78%', delay: '1s', duration: '16s' },
  { left: '78%', top: '32%', delay: '3s', duration: '13s' },
  { left: '88%', top: '60%', delay: '5s', duration: '15s' },
]

function fieldKey(cardId: string, name: string): string {
  return `${cardId}::${name.toLowerCase()}`
}

export function Player({ stack, isShared, onExit, onEdit, onSaveCopy, notify }: PlayerProps) {
  const [currentCardId, setCurrentCardId] = useState(stack.startCardId || stack.cards[0]?.id || '')
  const card = stack.cards.find((item) => item.id === currentCardId) ?? stack.cards[0]
  const [, forceRender] = useReducer((value: number) => value + 1, 0)

  const fieldsRef = useRef(new Map<string, string>())
  const varsRef = useRef(new Map<string, string>())
  const hiddenRef = useRef(new Set<string>())
  const lastOpenedRef = useRef<string | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const scale = useFitScale(stageRef, CANVAS_WIDTH, CANVAS_HEIGHT, 1.6, 0.9)

  const [alertMessage, setAlertMessage] = useState<string | null>(null)
  const [shareOpen, setShareOpen] = useState(false)
  const [messageOpen, setMessageOpen] = useState(false)
  const [messageText, setMessageText] = useState('')
  const [messageLog, setMessageLog] = useState<string[]>([])
  const [soundOn, setSoundOn] = useState(true)
  const [crtOn, setCrtOn] = useState(true)
  const [transitioning, setTransitioning] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    const onChange = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', onChange)
    return () => document.removeEventListener('fullscreenchange', onChange)
  }, [])

  useEffect(() => {
    setTransitioning(true)
    const timer = window.setTimeout(() => setTransitioning(false), 260)
    return () => window.clearTimeout(timer)
  }, [currentCardId])

  const makeServices = (forCard: Card): ScriptServices => ({
    card: forCard,
    stack,
    getField(name) {
      const part = forCard.parts.find(
        (item) => item.type === 'field' && item.name.toLowerCase() === name.toLowerCase(),
      )
      if (!part) return ''
      return fieldsRef.current.get(fieldKey(forCard.id, part.name)) ?? part.text
    },
    setField(name, value) {
      const part = forCard.parts.find(
        (item) => item.type === 'field' && item.name.toLowerCase() === name.toLowerCase(),
      )
      if (!part) return
      fieldsRef.current.set(fieldKey(forCard.id, part.name), value)
      forceRender()
    },
    getVar(name) {
      return varsRef.current.get(name.toLowerCase()) ?? ''
    },
    setVar(name, value) {
      varsRef.current.set(name.toLowerCase(), value)
      forceRender()
    },
    setPartVisible(name, visible) {
      const part = forCard.parts.find((item) => item.name.toLowerCase() === name.toLowerCase())
      if (!part) return
      const key = fieldKey(forCard.id, part.name)
      if (visible) hiddenRef.current.delete(key)
      else hiddenRef.current.add(key)
      forceRender()
    },
    go(target) {
      const next = stack.cards.find((item) => item.id === target || item.name.toLowerCase() === target.toLowerCase())
      if (next && next.id !== currentCardId) {
        setCurrentCardId(next.id)
        if (soundOn) playSound('nav')
      }
    },
    answer(message) {
      setAlertMessage(message)
    },
    play(sound) {
      if (soundOn) playSound(sound as Parameters<typeof playSound>[0])
    },
  })

  useEffect(() => {
    if (!card) return
    if (lastOpenedRef.current === card.id) return
    lastOpenedRef.current = card.id
    const result = executeScript(card.script, 'openCard', makeServices(card))
    if (!result.ok && result.errors[0]) {
      setAlertMessage(result.errors[0].message)
      if (soundOn) playSound('error')
    }
    // The handler is intentionally run once per entered card.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card?.id])

  if (!card) {
    return (
      <div className="player player--error">
        <p>This stack has no cards. It is truly dead.</p>
        <button type="button" className="btn" onClick={onExit}>
          BACK TO LIBRARY
        </button>
      </div>
    )
  }

  const hiddenForCard = (part: Part) => !hiddenRef.current.has(fieldKey(card.id, part.name))
  const valueForPart = (part: Part) => fieldsRef.current.get(fieldKey(card.id, part.name)) ?? part.text

  const handleButton = (part: Part) => {
    if (soundOn) playSound('click')
    const result = executeScript(part.script, 'click', makeServices(card))
    if (!result.ok && result.errors[0]) {
      setAlertMessage(result.errors[0].message)
      if (soundOn) playSound('error')
    }
  }

  const handleFieldChange = (part: Part, value: string) => {
    fieldsRef.current.set(fieldKey(card.id, part.name), value)
    forceRender()
  }

  const move = (delta: number) => {
    const index = stack.cards.findIndex((item) => item.id === card.id)
    const next = stack.cards[index + delta]
    if (next) {
      setCurrentCardId(next.id)
      if (soundOn) playSound('nav')
    }
  }

  const runMessage = () => {
    const source = messageText.trim()
    if (!source) return
    const result = executeScript(source, 'run', makeServices(card))
    if (result.ok) {
      setMessageLog((previous) => [...previous.slice(-3), 'OK.'])
    } else {
      const message = result.errors[0]?.message ?? 'The message box is empty.'
      setMessageLog((previous) => [...previous.slice(-3), message])
      if (soundOn) playSound('error')
    }
    setMessageText('')
  }

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (alertMessage) setAlertMessage(null)
        else if (shareOpen) setShareOpen(false)
        else if (messageOpen) setMessageOpen(false)
        return
      }
      if (alertMessage || shareOpen) return
      const target = event.target as HTMLElement | null
      const inInput = target?.tagName === 'INPUT' || target?.tagName === 'TEXTAREA'
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'm') {
        event.preventDefault()
        setMessageOpen((open) => !open)
        return
      }
      if (inInput) return
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        move(1)
      }
      if (event.key === 'ArrowLeft') {
        event.preventDefault()
        move(-1)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  const toggleFullscreen = () => {
    if (document.fullscreenElement) void document.exitFullscreen()
    else void document.documentElement.requestFullscreen?.()
  }

  return (
    <div className="player">
      <header className="player-bar">
        <button type="button" className="player-back" onClick={onExit}>
          ← LIBRARY
        </button>
        <div className="player-title">
          <span className="player-title-name">{stack.title}</span>
          <span className="player-byline">BY {stack.author || 'ANONYMOUS'}</span>
        </div>
        <div className="player-controls">
          {isShared ? (
            <button type="button" className="btn btn--small btn--primary" onClick={onSaveCopy}>
              SAVE A COPY
            </button>
          ) : (
            <button type="button" className="btn btn--small" onClick={() => onEdit(stack.id)}>
              EDIT
            </button>
          )}
          <button type="button" className="btn btn--small" onClick={() => setShareOpen(true)}>
            SHARE
          </button>
          <button
            type="button"
            className="btn btn--small player-toggle"
            aria-pressed={soundOn}
            onClick={() => setSoundOn((value) => !value)}
          >
            SOUND {soundOn ? 'ON' : 'OFF'}
          </button>
          <button
            type="button"
            className="btn btn--small player-toggle"
            aria-pressed={crtOn}
            onClick={() => setCrtOn((value) => !value)}
          >
            CRT {crtOn ? 'ON' : 'OFF'}
          </button>
          <button type="button" className="btn btn--small player-toggle" onClick={toggleFullscreen}>
            {fullscreen ? 'EXIT FULL' : 'FULLSCREEN'}
          </button>
        </div>
      </header>

      {isShared ? (
        <div className="shared-banner">
          <span>YOU ARE PLAYING A SHARED STACK. IT LIVES ENTIRELY IN THIS LINK.</span>
          <button type="button" className="link-button" onClick={onSaveCopy}>
            SAVE IT TO YOUR LIBRARY
          </button>
        </div>
      ) : null}

      <main className="player-stage" ref={stageRef}>
        <div className="player-room" aria-hidden="true">
          {PARTICLE_POSITIONS.map((particle, index) => (
            <span
              key={index}
              className="dust"
              style={{
                left: particle.left,
                top: particle.top,
                animationDelay: particle.delay,
                animationDuration: particle.duration,
              }}
            />
          ))}
        </div>

        <div className="player-monitor">
          <div className="monitor-top">
            <span>HYPERCRYPT 512K</span>
            <span className="monitor-led" aria-hidden="true" />
          </div>
          <div className={`player-screen ${crtOn ? 'is-crt' : ''}`}>
            <ScreenFrame scale={scale}>
              <div key={card.id} className={`card-swap ${transitioning ? 'is-swapping' : ''}`}>
                <CardScreen
                  stack={stack}
                  card={card}
                  mode="play"
                  getFieldValue={valueForPart}
                  isPartVisible={hiddenForCard}
                  onFieldChange={handleFieldChange}
                  onButtonPress={handleButton}
                />
              </div>
            </ScreenFrame>
            <div className="crt-overlay" aria-hidden="true" />
            {messageOpen ? (
              <div className="messagebox">
                <div className="messagebox-head">
                  <span>MESSAGE BOX</span>
                  <button type="button" onClick={() => setMessageOpen(false)} aria-label="Close message box">
                    ×
                  </button>
                </div>
                <div className="messagebox-log">
                  {messageLog.length === 0 ? <span className="muted">Try: put "candle" into inventory</span> : null}
                  {messageLog.map((line, index) => (
                    <div key={index}>{line}</div>
                  ))}
                </div>
                <div className="messagebox-input">
                  <span aria-hidden="true">&gt;</span>
                  <input
                    value={messageText}
                    onChange={(event) => setMessageText(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') runMessage()
                    }}
                    placeholder="speak HyperTalk…"
                    aria-label="HyperTalk message"
                    autoFocus
                  />
                  <button type="button" onClick={runMessage}>
                    RUN
                  </button>
                </div>
              </div>
            ) : null}
          </div>
          <div className="monitor-bottom">
            <span>CARD {stack.cards.findIndex((item) => item.id === card.id) + 1} / {stack.cards.length}</span>
            <span className="monitor-brand">HYPERCRYPT</span>
            <button type="button" className="messagebox-toggle" onClick={() => setMessageOpen((open) => !open)}>
              {messageOpen ? 'CLOSE MSGBOX' : 'MESSAGE BOX'}
            </button>
          </div>
        </div>

        <div className="player-under">
          <button type="button" className="nav-arrow" onClick={() => move(-1)} aria-label="Previous card">
            ←
          </button>
          <div className="card-dots" role="tablist" aria-label="Cards">
            {stack.cards.map((item, index) => (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={item.id === card.id}
                aria-label={`Card ${index + 1}: ${item.name}`}
                className={`card-dot ${item.id === card.id ? 'is-active' : ''}`}
                onClick={() => setCurrentCardId(item.id)}
                title={item.name}
              />
            ))}
          </div>
          <button type="button" className="nav-arrow" onClick={() => move(1)} aria-label="Next card">
            →
          </button>
          <span className="player-hint">CLICK THE BUTTONS · TYPE IN THE FIELDS · CTRL+M FOR THE MESSAGE BOX</span>
        </div>
      </main>

      {shareOpen ? <ShareDialog stack={stack} onClose={() => setShareOpen(false)} notify={notify} /> : null}

      {alertMessage ? (
        <Dialog
          title="A NOTE FROM THE OTHER SIDE"
          onClose={() => setAlertMessage(null)}
          actions={
            <button type="button" className="btn btn--primary" onClick={() => setAlertMessage(null)}>
              OK
            </button>
          }
        >
          <div className="alert-row">
            <PixelArt spriteId="skull" className="alert-icon" />
            <p className="alert-copy">{alertMessage}</p>
          </div>
        </Dialog>
      ) : null}
    </div>
  )
}
