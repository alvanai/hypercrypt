interface ToastProps {
  message: string
  tone?: 'info' | 'error' | 'success'
  onDismiss: () => void
}

export function Toast({ message, tone = 'info', onDismiss }: ToastProps) {
  return (
    <div className={`toast toast--${tone}`} role="status">
      <span className="toast-mark" aria-hidden="true">
        {tone === 'error' ? '!' : tone === 'success' ? '✓' : 'i'}
      </span>
      <span>{message}</span>
      <button type="button" onClick={onDismiss} aria-label="Dismiss notification">
        ×
      </button>
    </div>
  )
}
