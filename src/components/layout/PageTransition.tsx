import { useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import { takingOverStaticSkeleton } from '../../lib/skeletonTiming'

/**
 * Fades each page in when the route changes (see `.page-enter` in styles/index.css).
 * Keyed by pathname only: typing in the catalog changes the query string, not the page,
 * so it never replays. A CSS animation rather than Motion because it plays while the next
 * page's chunk is loading, and CSS keeps running off the main thread.
 *
 * No fade when the first render replaces a skeleton already on screen: the skeleton would
 * vanish and fade back in.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const { pathname } = useLocation()
  const [takenOver] = useState(() => (takingOverStaticSkeleton() ? pathname : null))

  return (
    <div key={pathname} className={pathname === takenOver ? undefined : 'page-enter'}>
      {children}
    </div>
  )
}
