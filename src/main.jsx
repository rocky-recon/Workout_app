import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { applySettings, loadSettings } from './lib/settings.js'

// Apply saved display settings before the first paint, so the page doesn't flash
// the wrong theme or text size. (Done here instead of an inline <script> so a strict
// Content-Security-Policy can block all inline scripts.)
applySettings(loadSettings())

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
