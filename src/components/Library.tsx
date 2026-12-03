import { useRef } from 'react'
import type { Stack } from '../types'
import { CardScreen } from './CardScreen'
import { PixelArt } from './PixelArt'
import { ScaledPreview } from './Screen'
import { SiteFooter, SiteHeader } from './SiteChrome'

interface LibraryProps {
  stacks: Stack[]
  onPlay: (id: string) => void
  onEdit: (id: string) => void
  onNew: () => void
  onImport: (file: File) => void
  onRestoreSamples: () => void
}

export function Library({ stacks, onPlay, onEdit, onNew, onImport, onRestoreSamples }: LibraryProps) {
  const fileRef = useRef<HTMLInputElement>(null)
  const featured = stacks.find((stack) => stack.id === 'sample-hollow-house') ?? stacks[0]
  const featuredCard = featured?.cards[0]

  return (
    <div className="library">
      <SiteHeader onNew={onNew} />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <p className="eyebrow">
              <span className="blink-dot" aria-hidden="true" />
              A 1-BIT HAUNTING FOR THE MODERN WEB
            </p>
            <h1 className="hero-title">
              <span>DEAD TECH.</span>
              <span className="hero-title-invert">LIVING STORIES.</span>
            </h1>
            <p className="hero-lede">
              HyperCard died in 2004. We dug it back up. Build stacks of 512×342 cards, wire them with a
              tiny HyperTalk interpreter, and send the whole haunting to someone with one link.
            </p>
            <div className="hero-actions">
              {featured ? (
                <button type="button" className="btn btn--primary btn--large" onClick={() => onPlay(featured.id)}>
                  PLAY THE HOLLOW HOUSE
                </button>
              ) : null}
              <button type="button" className="btn btn--large" onClick={onNew}>
                START A STACK
              </button>
            </div>
            <ul className="spec-row" aria-label="Technical specifications">
              <li>512 × 342</li>
              <li>1-BIT</li>
              <li>HYPERTALK</li>
              <li>NO SERVER</li>
            </ul>
            <p className="hero-footnote">
              <span className="hand-drawn-arrow" aria-hidden="true">↳</span> An entry for Kiroween 2026 · Resurrection
            </p>
          </div>

          <div className="hero-art" aria-label="Featured stack preview">
            <span className="floating-tag floating-tag--top">NOW HAUNTING</span>
            <div className="hero-monitor">
              <div className="monitor-top">
                <span>HYPERCRYPT 512K</span>
                <span className="monitor-led" aria-hidden="true" />
              </div>
              <div className="monitor-screen">
                {featured && featuredCard ? (
                  <ScaledPreview>
                    <CardScreen stack={featured} card={featuredCard} mode="preview" />
                  </ScaledPreview>
                ) : (
                  <div className="monitor-empty">NO STACK INSERTED</div>
                )}
              </div>
              <div className="monitor-bottom">
                <span>EXTERNAL HAUNTING DRIVE</span>
                <span aria-hidden="true">▮▮▮</span>
              </div>
            </div>
            <span className="floating-tag floating-tag--bottom">DRAG · SCRIPT · SHARE</span>
            <span className="hero-ghost" aria-hidden="true">
              <PixelArt spriteId="ghost" />
            </span>
            <span className="hero-bat" aria-hidden="true">
              <PixelArt spriteId="bat" />
            </span>
            <span className="hero-sticker" aria-hidden="true">
              1-BIT
              <br />
              FOREVER
            </span>
          </div>
        </section>

        <div className="ticker" aria-hidden="true">
          <div className="ticker-track">
            <span>HYPERCARD 1987—2004</span>
            <span>RAISED 2026</span>
            <span>NO ACCOUNT</span>
            <span>NO SERVER</span>
            <span>PROPERTY-TESTED HYPERTALK</span>
            <span>512 × 342</span>
            <span>SHARE BY LINK</span>
            <span>HYPERCARD 1987—2004</span>
            <span>RAISED 2026</span>
            <span>NO ACCOUNT</span>
            <span>NO SERVER</span>
            <span>PROPERTY-TESTED HYPERTALK</span>
            <span>512 × 342</span>
            <span>SHARE BY LINK</span>
          </div>
        </div>

        <section className="section" id="stacks">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE LIBRARY</p>
              <h2>STACKS TO RAISE</h2>
            </div>
            <div className="section-heading-actions">
              <span className="count-badge">{stacks.length} STACK{stacks.length === 1 ? '' : 'S'}</span>
              <button type="button" className="btn btn--small" onClick={() => fileRef.current?.click()}>
                IMPORT .JSON
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="application/json,.json"
                hidden
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) onImport(file)
                  event.currentTarget.value = ''
                }}
              />
            </div>
          </div>

          {stacks.length === 0 ? (
            <div className="empty-library">
              <PixelArt spriteId="spider" className="empty-art" />
              <h3>THE LIBRARY IS EMPTY</h3>
              <p>Every haunting starts with one card. Raise a new stack, or bring the samples back.</p>
              <div className="empty-actions">
                <button type="button" className="btn btn--primary" onClick={onNew}>
                  NEW STACK
                </button>
                <button type="button" className="btn" onClick={onRestoreSamples}>
                  RESTORE SAMPLES
                </button>
              </div>
            </div>
          ) : (
            <div className="stack-grid">
              {stacks.map((stack) => (
                <StackCard key={stack.id} stack={stack} onPlay={onPlay} onEdit={onEdit} />
              ))}
              <button type="button" className="new-stack-card" onClick={onNew}>
                <span className="new-stack-plus" aria-hidden="true">+</span>
                <span className="new-stack-label">NEW STACK</span>
                <span className="new-stack-hint">A blank card. A fresh grave.</span>
              </button>
            </div>
          )}

          {stacks.length > 0 ? (
            <p className="library-restore">
              Deleted a sample?{' '}
              <button type="button" className="link-button" onClick={onRestoreSamples}>
                Restore the original stacks
              </button>
              .
            </p>
          ) : null}
        </section>

        <section className="section how-section" id="how">
          <div className="section-heading">
            <div>
              <p className="eyebrow">THE RITUAL</p>
              <h2>THREE STEPS TO A HAUNTING</h2>
            </div>
          </div>
          <div className="how-grid">
            <article className="how-card">
              <span className="how-number">01</span>
              <PixelArt spriteId="candle" className="how-art" />
              <h3>DRAW A CARD</h3>
              <p>Drag buttons, fields, text, boxes, and 1-bit art onto a 512×342 card. Snap it to the grid or don't.</p>
            </article>
            <article className="how-card">
              <span className="how-number">02</span>
              <PixelArt spriteId="raven" className="how-art" />
              <h3>WIRE A SPELL</h3>
              <p>Write HyperTalk on a button or card. Fields remember. Variables persist. One interpreter, no build step.</p>
            </article>
            <article className="how-card">
              <span className="how-number">03</span>
              <PixelArt spriteId="key" className="how-art" />
              <h3>SHARE THE HAUNTING</h3>
              <p>Compress the entire stack into a URL. Send it. It opens in a player, no account and no server.</p>
            </article>
          </div>
        </section>

        <section className="story-section" id="story">
          <div className="story-copy">
            <p className="eyebrow">RESURRECTION, FILE #1987</p>
            <h2>
              HYPERCARD DIED.
              <br />
              WE DIDN'T LET IT.
            </h2>
            <p>
              In 1987, Apple shipped HyperCard: a stack of cards, a simple scripting language, and a promise
              that anyone could build software. It inspired a generation of creators, then quietly vanished.
            </p>
            <p>
              HyperCrypt keeps the good part — the card, the field, the button, the little script that makes
              the whole thing breathe — and gives it a modern body: React, TypeScript, URL-encoded stacks, and
              a HyperTalk interpreter checked with property-based tests.
            </p>
            <a className="text-link" href="https://github.com/alvanai/hypercrypt" target="_blank" rel="noreferrer">
              READ THE SOURCE →
            </a>
          </div>
          <div className="ledger" aria-label="Then and now">
            <div className="ledger-row ledger-head">
              <span>THEN</span>
              <span>NOW</span>
            </div>
            <div className="ledger-row">
              <span>Macintosh 512K</span>
              <span>Any browser</span>
            </div>
            <div className="ledger-row">
              <span>HyperTalk</span>
              <span>HyperTalk-lite, PBT-checked</span>
            </div>
            <div className="ledger-row">
              <span>Floppy disk</span>
              <span>A link in the URL</span>
            </div>
            <div className="ledger-row">
              <span>1-bit black &amp; white</span>
              <span>Somehow still 1-bit</span>
            </div>
            <div className="ledger-row">
              <span>1987</span>
              <span>2026</span>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

function StackCard({
  stack,
  onPlay,
  onEdit,
}: {
  stack: Stack
  onPlay: (id: string) => void
  onEdit: (id: string) => void
}) {
  const card = stack.cards[0]
  return (
    <article className="stack-card">
      <button
        type="button"
        className="stack-cover"
        onClick={() => onPlay(stack.id)}
        aria-label={`Play ${stack.title}`}
      >
        {card ? (
          <ScaledPreview>
            <CardScreen stack={stack} card={card} mode="preview" />
          </ScaledPreview>
        ) : null}
        <span className="stack-cover-glare" aria-hidden="true" />
        <span className="stack-play-badge">PLAY</span>
      </button>
      <div className="stack-card-body">
        <div className="stack-title-row">
          <h3>{stack.title}</h3>
          <span>{stack.cards.length} CARDS</span>
        </div>
        <p>{stack.blurb || 'A stack with no description. The mystery is the point.'}</p>
        <div className="stack-actions">
          <button type="button" className="btn btn--small btn--primary" onClick={() => onPlay(stack.id)}>
            PLAY
          </button>
          <button type="button" className="btn btn--small" onClick={() => onEdit(stack.id)}>
            EDIT
          </button>
          <span className="stack-author">BY {stack.author || 'ANONYMOUS'}</span>
        </div>
      </div>
    </article>
  )
}
