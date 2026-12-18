import { lazy, Suspense, useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { LiquidGlassLogo } from './components/liquid-glass-logo'
import './styles.css'
import './app-chrome.css'

const motionQuery = typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null
const syncMotionAttribute = (reduced: boolean) => {
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'
}
syncMotionAttribute(Boolean(motionQuery?.matches))
motionQuery?.addEventListener('change', (event) => syncMotionAttribute(event.matches))

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => { void navigator.serviceWorker.register('/service-worker.js') })
}

const App = lazy(() => import('./App'))

function shouldSkipSplash() {
  if (motionQuery?.matches) return true
  try {
    return window.sessionStorage.getItem('srt-sidecar-splash-seen') === '1'
  } catch {
    return false
  }
}

function Root() {
  const [skipSplash] = useState(shouldSkipSplash)
  const [minimumElapsed, setMinimumElapsed] = useState(skipSplash)
  const [appReady, setAppReady] = useState(false)
  const [showSplash, setShowSplash] = useState(!skipSplash)
  const [leaving, setLeaving] = useState(false)

  useEffect(() => {
    if (skipSplash) return
    const timer = window.setTimeout(() => setMinimumElapsed(true), 2000)
    return () => window.clearTimeout(timer)
  }, [skipSplash])

  useEffect(() => {
    if (!minimumElapsed || !appReady || !showSplash) return
    setLeaving(true)
    const timer = window.setTimeout(() => {
      setShowSplash(false)
      try { window.sessionStorage.setItem('srt-sidecar-splash-seen', '1') } catch { /* Ignore storage errors */ }
    }, 220)
    return () => window.clearTimeout(timer)
  }, [minimumElapsed, appReady, showSplash])

  useEffect(() => {
    if (!showSplash) {
      document.documentElement.dataset.loaderComplete = 'true'
      window.dispatchEvent(new Event('sidecar-loader-complete'))
    }
  }, [showSplash])

  const handleAppReady = useCallback(() => {
    setAppReady(true)
  }, [])

  return <>
    <Suspense fallback={null}><App onReady={handleAppReady} /></Suspense>
    {showSplash && <div className={`loading-splash${leaving ? ' loading-splash-leaving' : ''}`} aria-hidden="true">
      <LiquidGlassLogo
        logo="/brand-logo.png"
        logoColor="original"
        ending="logo"
        theme="light"
        style={{ height: '100dvh', width: '100vw', margin: 'auto' }}
        aria-label="SRT Sidecar"
      />
    </div>}
  </>
}

createRoot(document.getElementById('root')!).render(<Root />)
