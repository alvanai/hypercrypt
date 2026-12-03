import { useEffect, type ReactNode } from 'react'

interface DialogProps {
  title: string
  kicker?: string
  children: ReactNode
  actions?: ReactNode
  onClose: () => void
  wide?: boolean
}

export function Dialog({ title, kicker, children, actions, onClose, wide }: DialogProps) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <div
      className="dialog-backdrop"
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <div className={`dialog ${wide ? 'dialog--wide' : ''}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="dialog-titlebar">
          <span className="dialog-dots" aria-hidden="true">
            <i />
            <i />
            <i />
          </span>
          <h2>{title}</h2>
          <button type="button" className="dialog-close" onClick={onClose} aria-label="Close dialog">
            ×
          </button>
        </div>
        <div className="dialog-body">
          {kicker ? <p className="dialog-kicker">{kicker}</p> : null}
          {children}
        </div>
        {actions ? <div className="dialog-actions">{actions}</div> : null}
      </div>
    </div>
  )
}
