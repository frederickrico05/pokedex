import { refresh } from './lib/fresh'
import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import './index.css'
import App from './App.tsx'
import { AuthProvider } from './lib/auth.tsx'

// Installable and offline on the web. The Android app already ships its files.
if (import.meta.env.PROD && 'serviceWorker' in navigator && !('Capacitor' in window))
  navigator.serviceWorker.register('/sw.js')

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <QueryClientProvider client={new QueryClient()}>
      <AuthProvider>
        <App />
      </AuthProvider>
      </QueryClientProvider>
    </BrowserRouter>
  </StrictMode>,
)

refresh()

// A tab left open keeps running the version it loaded. When you come back and a newer build is live, reload into it.
// ponytail: reloads without asking, so unsaved typing is lost; add a "new version" banner if that bites.
if (import.meta.env.PROD && !('Capacitor' in window)) {
  const running = document.querySelector<HTMLScriptElement>('script[src*="/assets/index-"]')?.src
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !running) return
    try {
      const html = await (await fetch('/', { cache: 'no-store' })).text()
      const live = html.match(/\/assets\/index-[\w-]+\.js/)?.[0]
      if (live && !running.endsWith(live)) location.reload()
    } catch { /* offline: stay on this version */ }
  })
}
