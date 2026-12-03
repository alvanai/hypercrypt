import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/pixelify-sans'
import '@fontsource/silkscreen/400.css'
import '@fontsource/silkscreen/700.css'
import '@fontsource/ibm-plex-mono/400.css'
import '@fontsource/ibm-plex-mono/600.css'
import './index.css'
import App from './App'

const root = document.getElementById('root')
if (!root) throw new Error('HyperCrypt could not find its mount point.')

createRoot(root).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
