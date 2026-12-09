import { lazy, type ComponentType } from 'react'
import { waitForSkeleton } from './skeletonTiming'

type PageModule = { default: ComponentType }

export interface LazyRoute {
  Page: ComponentType
  /** Starts downloading the page's chunk; safe to call any number of times. */
  preload: () => Promise<unknown>
}

/**
 * Like React.lazy, with two differences:
 * - `preload()` fetches the chunk ahead of time (a link being hovered or focused), and once
 *   it arrived the page renders straight away, without suspending even for a tick, so a
 *   prefetched page never shows its skeleton.
 * - The page waits for the skeleton on screen, if any, to have its minimum time
 *   (lib/skeletonTiming.ts), so a skeleton never blinks.
 */
export function lazyRoute(load: () => Promise<PageModule>): LazyRoute {
  let loaded: ComponentType | undefined
  let pending: Promise<ComponentType> | undefined

  function fetchModule(): Promise<ComponentType> {
    pending ??= load().then(
      (module) => module.default,
      (error: unknown) => {
        pending = undefined // a later visit may try again (e.g. after the network comes back)
        throw error
      },
    )
    return pending
  }

  let shown: Promise<ComponentType> | undefined
  function whenReady(): Promise<ComponentType> {
    shown ??= fetchModule().then(
      async (component) => {
        await waitForSkeleton()
        loaded = component
        return component
      },
      (error: unknown) => {
        shown = undefined
        throw error
      },
    )
    return shown
  }

  // React.lazy does the suspending; `loaded` skips it once the chunk is in.
  const Lazy = lazy(() => whenReady().then((component) => ({ default: component })))

  function Page() {
    const Component = loaded ?? Lazy
    return <Component />
  }

  return {
    Page,
    preload: () =>
      fetchModule().then((component) => {
        loaded ??= component
      }),
  }
}
