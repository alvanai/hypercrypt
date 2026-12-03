import { useMemo, useState } from 'react'
import type { Stack } from '../types'
import { shareUrl } from '../lib/share'
import { Dialog } from './Dialog'

interface ShareDialogProps {
  stack: Stack
  onClose: () => void
  notify: (message: string, tone?: 'info' | 'error' | 'success') => void
}

export function ShareDialog({ stack, onClose, notify }: ShareDialogProps) {
  const url = useMemo(() => shareUrl(stack), [stack])
  const [copied, setCopied] = useState(false)
  const tooLong = url.length > 100_000

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      notify('Share link copied. The whole stack travels in the URL.', 'success')
    } catch {
      notify('Clipboard blocked. Select the link and copy it manually.', 'error')
    }
  }

  return (
    <Dialog
      title="SHARE THIS HAUNTING"
      kicker="The entire stack is compressed into the link. No server, no account, no tracking."
      onClose={onClose}
      actions={
        <>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            CLOSE
          </button>
          <button
            type="button"
            className="btn btn--primary"
            onClick={() => {
              window.open(url, '_blank', 'noopener')
            }}
          >
            OPEN IN NEW TAB
          </button>
        </>
      }
    >
      <label className="field-label" htmlFor="share-url">
        SHARE LINK
      </label>
      <textarea id="share-url" className="share-url" readOnly value={url} rows={4} />
      <div className="share-meta">
        <span>{url.length.toLocaleString()} characters</span>
        {tooLong ? <span className="warn">This link is enormous. Consider exporting the stack instead.</span> : null}
      </div>
      <button type="button" className="btn btn--wide" onClick={() => void copy()}>
        {copied ? 'COPIED ✓' : 'COPY LINK'}
      </button>
    </Dialog>
  )
}
