import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'
import { applyPaletteConfigToDocument, loadPaletteConfig } from './lib/palette-config'

applyPaletteConfigToDocument(loadPaletteConfig())

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
