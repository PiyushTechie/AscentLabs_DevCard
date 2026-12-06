import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.tsx'

try {
  const saved = localStorage.getItem('devcard-theme')
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
  const isDark =
    saved === 'dark' ? true : saved === 'light' ? false : prefersDark
  document.documentElement.classList.toggle('dark', isDark)
} catch {

}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
