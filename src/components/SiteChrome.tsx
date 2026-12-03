import { PixelArt } from './PixelArt'

export function SiteHeader({ onNew }: { onNew: () => void }) {
  return (
    <header className="site-header">
      <a className="brand" href="#/" aria-label="HyperCrypt home">
        <span className="brand-mark" aria-hidden="true">
          <PixelArt spriteId="ghost" />
        </span>
        <span className="brand-word">HYPERCRYPT</span>
        <span className="brand-version">1.0</span>
      </a>
      <nav className="site-nav" aria-label="Main">
        <a href="#stacks">STACKS</a>
        <a href="#how">HOW IT WORKS</a>
        <a href="#story">THE DEAD TECH</a>
        <a href="https://github.com/alvanai/hypercrypt" target="_blank" rel="noreferrer">
          GITHUB
        </a>
      </nav>
      <div className="site-header-actions">
        <button type="button" className="btn btn--small btn--primary" onClick={onNew}>
          NEW STACK
        </button>
      </div>
    </header>
  )
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <span className="brand-mark" aria-hidden="true">
          <PixelArt spriteId="ghost" />
        </span>
        <div>
          <strong>HYPERCRYPT</strong>
          <span>HyperCard, raised from the dead.</span>
        </div>
      </div>
      <p className="footer-note">
        Built for <a href="https://kiro.dev" target="_blank" rel="noreferrer">Kiroween 2026</a> with Kiro. Open source under MIT.
        No servers, no accounts, no tracking. Just a 512×342 haunting.
      </p>
      <div className="footer-links">
        <a href="https://github.com/alvanai/hypercrypt" target="_blank" rel="noreferrer">SOURCE</a>
        <a href="https://github.com/alvanai/hypercrypt/blob/main/LICENSE" target="_blank" rel="noreferrer">LICENSE</a>
        <a href="#/">LIBRARY</a>
      </div>
    </footer>
  )
}
