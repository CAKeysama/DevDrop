import { Suspense, useEffect, type ComponentType } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { MotionConfig } from 'motion/react'
import { AppErrorBoundary } from './components/layout/AppErrorBoundary'
import { PageTransition } from './components/layout/PageTransition'
import { SkeletonFallback } from './components/layout/RouteSkeleton'
import { SiteAnalytics } from './components/layout/SiteAnalytics'
import { ScrollManager } from './components/layout/ScrollManager'
import { lazyRoute, type LazyRoute } from './lib/lazyRoute'
import { firstRenderDone } from './lib/skeletonTiming'
import { lazyRoutes, notFoundRoute, type AppRoute } from './routes'
import LandingPage from './pages/LandingPage'

// Every page but the landing is its own chunk, so the landing page ships the minimum
// JavaScript. Which file serves which path lives in src/routes.ts.
const pageModules = import.meta.glob<{ default: ComponentType }>(['./pages/*Page.tsx', './pages/tools/*Page.tsx', '!./pages/LandingPage.tsx'])

function load(page: string) {
  const loader = pageModules[`./pages/${page}.tsx`]
  if (!loader) throw new Error(`src/routes.ts aponta para src/pages/${page}.tsx, que não existe`)
  return lazyRoute(loader)
}

const routes = lazyRoutes.map((route) => ({ ...route, ...load(route.page) }))
const notFound = { ...notFoundRoute, ...load(notFoundRoute.page) }
const byPath = new Map<string, LazyRoute>(routes.map((route) => [route.path, route]))

function element({ Page, skeleton }: LazyRoute & Pick<AppRoute, 'skeleton'>) {
  // One boundary per page, inside PageTransition (keyed by path), so a page whose chunk is
  // still loading shows its own skeleton instead of keeping the previous page frozen.
  return (
    <Suspense fallback={<SkeletonFallback kind={skeleton} />}>
      <Page />
    </Suspense>
  )
}

/**
 * Fetches a page's chunk as soon as a link to it is hovered, focused or touched, usually
 * 100–300 ms before the click: by then the page is ready and opens with no skeleton at all.
 */
function usePrefetchOnIntent() {
  useEffect(() => {
    const onIntent = (event: Event) => {
      const anchor = (event.target as Element | null)?.closest?.('a[href]')
      if (!(anchor instanceof HTMLAnchorElement) || anchor.origin !== window.location.origin) return
      const route = byPath.get(anchor.pathname.replace(/\/$/, '') || '/')
      route?.preload().catch(() => undefined) // a failed prefetch is retried by the visit itself
    }
    const options = { passive: true, capture: true }
    for (const type of ['pointerover', 'focusin', 'touchstart'] as const) document.addEventListener(type, onIntent, options)
    return () => {
      for (const type of ['pointerover', 'focusin', 'touchstart'] as const) document.removeEventListener(type, onIntent, options)
    }
  }, [])
}

export default function App() {
  usePrefetchOnIntent()
  useEffect(firstRenderDone, [])

  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <ScrollManager />
        <SiteAnalytics />
        <PageTransition>
          <AppErrorBoundary>
            <Routes>
              <Route path="/" element={<LandingPage />} />
              {routes.map((route) => (
                <Route key={route.path} path={route.path} element={element(route)} />
              ))}
              <Route path="*" element={element(notFound)} />
            </Routes>
          </AppErrorBoundary>
        </PageTransition>
      </BrowserRouter>
    </MotionConfig>
  )
}
