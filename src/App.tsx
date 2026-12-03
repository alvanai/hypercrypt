import { useCallback, useEffect, useState } from 'react'
import type { Stack } from './types'
import { samples } from './data/samples'
import { ensureSeeded, importStack, readStacks, restoreSamples, saveStack } from './lib/storage'
import { navigate, parseRoute, type Route } from './lib/share'
import { Editor } from './components/Editor'
import { Library } from './components/Library'
import { NewStackDialog } from './components/NewStackDialog'
import { PixelArt } from './components/PixelArt'
import { Player } from './components/Player'
import { Toast } from './components/Toast'

interface ToastState {
  message: string
  tone: 'info' | 'error' | 'success'
}

export default function App() {
  const [route, setRoute] = useState<Route>(() => parseRoute())
  const [stacks, setStacks] = useState<Stack[]>(() => ensureSeeded(samples))
  const [newOpen, setNewOpen] = useState(false)
  const [toast, setToast] = useState<ToastState | null>(null)

  const notify = useCallback((message: string, tone: 'info' | 'error' | 'success' = 'info') => {
    setToast({ message, tone })
  }, [])

  useEffect(() => {
    const onHashChange = () => setRoute(parseRoute())
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  useEffect(() => {
    window.scrollTo({ top: 0 })
    if (route.name === 'library' || route.name === 'play') setStacks(readStacks())
  }, [route])

  useEffect(() => {
    if (!toast) return
    const timer = window.setTimeout(() => setToast(null), 4200)
    return () => window.clearTimeout(timer)
  }, [toast])

  const goLibrary = () => navigate({ name: 'library' })

  const handleCreate = (stack: Stack) => {
    saveStack(stack)
    setStacks(readStacks())
    setNewOpen(false)
    navigate({ name: 'edit', id: stack.id })
  }

  const handleImport = async (file: File) => {
    try {
      const text = await file.text()
      let raw: unknown
      try {
        raw = JSON.parse(text) as unknown
      } catch {
        notify('That file is not valid JSON.', 'error')
        return
      }
      const result = importStack(raw)
      if (!result.stack) {
        notify(result.error ?? 'That stack could not be imported.', 'error')
        return
      }
      saveStack(result.stack)
      setStacks(readStacks())
      notify(`"${result.stack.title}" imported.`, 'success')
      navigate({ name: 'edit', id: result.stack.id })
    } catch {
      notify('That file could not be read.', 'error')
    }
  }

  const restoreOriginals = () => {
    const merged = restoreSamples(samples)
    setStacks(merged)
    notify('The original stacks are back.', 'success')
  }

  if (route.name === 'edit') {
    const editing = stacks.find((stack) => stack.id === route.id)
    if (!editing) {
      return (
        <>
          <LostPage
            message="That stack is not in this browser's library. It may have been created somewhere else, or deleted."
            onHome={goLibrary}
            onNew={() => setNewOpen(true)}
          />
          {newOpen ? <NewStackDialog onClose={() => setNewOpen(false)} onCreate={handleCreate} /> : null}
          {toast ? (
            <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />
          ) : null}
        </>
      )
    }
    return (
      <>
        <Editor
          key={editing.id}
          initialStack={editing}
          onExit={() => {
            setStacks(readStacks())
            goLibrary()
          }}
          notify={notify}
        />
        {toast ? <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} /> : null}
      </>
    )
  }

  if (route.name === 'play') {
    const playing = stacks.find((stack) => stack.id === route.id)
    if (!playing) {
      return (
        <>
          <LostPage
            message="This stack is not in the library. Open it from a share link, or raise a new one."
            onHome={goLibrary}
            onNew={() => setNewOpen(true)}
          />
          {newOpen ? <NewStackDialog onClose={() => setNewOpen(false)} onCreate={handleCreate} /> : null}
          {toast ? (
            <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />
          ) : null}
        </>
      )
    }
    return (
      <>
        <Player
          stack={playing}
          isShared={false}
          onExit={goLibrary}
          onEdit={(id) => navigate({ name: 'edit', id })}
          onSaveCopy={() => notify('This stack is already in your library.', 'info')}
          notify={notify}
        />
        {toast ? <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} /> : null}
      </>
    )
  }

  if (route.name === 'share') {
    if (!route.stack) {
      return (
        <>
          <LostPage
            message={route.error ?? 'This share link could not be raised. The stack inside it may be damaged.'}
            onHome={goLibrary}
            onNew={() => setNewOpen(true)}
          />
          {newOpen ? <NewStackDialog onClose={() => setNewOpen(false)} onCreate={handleCreate} /> : null}
          {toast ? (
            <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} />
          ) : null}
        </>
      )
    }
    const shared = route.stack
    return (
      <>
        <Player
          stack={shared}
          isShared
          onExit={goLibrary}
          onEdit={(id) => navigate({ name: 'edit', id })}
          onSaveCopy={() => {
            saveStack(shared)
            setStacks(readStacks())
            notify('Saved to your library. The link still works on its own.', 'success')
          }}
          notify={notify}
        />
        {toast ? <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} /> : null}
      </>
    )
  }

  return (
    <>
      <Library
        stacks={stacks}
        onPlay={(id) => navigate({ name: 'play', id })}
        onEdit={(id) => navigate({ name: 'edit', id })}
        onNew={() => setNewOpen(true)}
        onImport={(file) => void handleImport(file)}
        onRestoreSamples={restoreOriginals}
      />
      {newOpen ? <NewStackDialog onClose={() => setNewOpen(false)} onCreate={handleCreate} /> : null}
      {toast ? <Toast message={toast.message} tone={toast.tone} onDismiss={() => setToast(null)} /> : null}
    </>
  )
}

function LostPage({
  message,
  onHome,
  onNew,
}: {
  message: string
  onHome: () => void
  onNew: () => void
}) {
  return (
    <main className="lost-page">
      <div className="lost-card">
        <PixelArt spriteId="ghost" className="lost-art" />
        <p className="eyebrow">404 · COLD SPOT</p>
        <h1>
          THIS HAUNTING
          <br />
          HAS VANISHED.
        </h1>
        <p>{message}</p>
        <div className="lost-actions">
          <button type="button" className="btn btn--primary" onClick={onHome}>
            BACK TO LIBRARY
          </button>
          <button type="button" className="btn" onClick={onNew}>
            RAISE A NEW STACK
          </button>
        </div>
      </div>
    </main>
  )
}
