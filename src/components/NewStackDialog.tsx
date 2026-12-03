import { useState } from 'react'
import type { Palette, Stack } from '../types'
import { createStack } from '../lib/model'
import { Dialog } from './Dialog'

interface NewStackDialogProps {
  onClose: () => void
  onCreate: (stack: Stack) => void
}

export function NewStackDialog({ onClose, onCreate }: NewStackDialogProps) {
  const [title, setTitle] = useState('')
  const [author, setAuthor] = useState('')
  const [palette, setPalette] = useState<Palette>('midnight')

  const create = () => {
    const stack = createStack(title || 'Untitled Haunting', author)
    stack.palette = palette
    stack.cards[0].background = palette === 'midnight' ? 'stars' : 'dots'
    onCreate(stack)
  }

  return (
    <Dialog
      title="RAISE A NEW STACK"
      kicker="One blank card, 512×342, and whatever is already waiting inside your head."
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            CANCEL
          </button>
          <button type="submit" form="new-stack-form" className="btn btn--primary">
            CREATE STACK
          </button>
        </>
      }
    >
      <form
        id="new-stack-form"
        onSubmit={(event) => {
          event.preventDefault()
          create()
        }}
      >
        <label className="field-label" htmlFor="new-stack-title">
          STACK TITLE
        </label>
        <input
          id="new-stack-title"
          className="input input--large"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="The House That Waited"
          autoFocus
          maxLength={80}
        />
        <label className="field-label" htmlFor="new-stack-author">
          AUTHOR
        </label>
        <input
          id="new-stack-author"
          className="input"
          value={author}
          onChange={(event) => setAuthor(event.target.value)}
          placeholder="Anonymous"
          maxLength={60}
        />
        <span className="field-label">INK</span>
        <div className="seg">
          {(['midnight', 'bone'] as const).map((option) => (
            <button
              key={option}
              type="button"
              className={`seg-btn ${palette === option ? 'is-active' : ''}`}
              onClick={() => setPalette(option)}
            >
              {option === 'midnight' ? 'MIDNIGHT' : 'BONE'}
            </button>
          ))}
        </div>
        <p className="prop-hint">
          Midnight is bone ink on black. Bone is black ink on aged paper. You can change it later, along with
          every card, part, and line of script.
        </p>
      </form>
    </Dialog>
  )
}
