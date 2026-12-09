import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/geist/wght.css'
import '@fontsource-variable/bricolage-grotesque/wght.css'
import './styles/index.css'
import App from './App'
import { reloadForNewVersion } from './lib/staleBuild'
import { adoptStaticSkeleton, waitForSkeleton } from './lib/skeletonTiming'

// A page chunk from a previous deploy failed to load: reload once to get the current build.
// preventDefault keeps Vite from throwing; if it already reloaded, the error reaches
// AppErrorBoundary, which shows a message instead of a blank page.
window.addEventListener('vite:preloadError', (event) => {
  if (reloadForNewVersion()) event.preventDefault()
})

const root = document.getElementById('root')!

// The page's HTML already paints a skeleton (vite.config.ts). If it is on screen, the app
// waits out its minimum time before replacing it, so it never blinks; otherwise it renders
// right away and the skeleton is never seen.
const skeletonOnScreen = adoptStaticSkeleton(root)

function render() {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  )
}

if (skeletonOnScreen) void waitForSkeleton().then(render)
else render()
