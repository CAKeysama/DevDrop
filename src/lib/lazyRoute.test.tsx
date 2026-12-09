// @vitest-environment jsdom
import { Suspense, type ComponentType } from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { SkeletonFallback } from '../components/layout/RouteSkeleton'
import { lazyRoute } from './lazyRoute'
import { SKELETON_DELAY_MS, SKELETON_MIN_MS, resetSkeletonTiming } from './skeletonTiming'

const Page: ComponentType = () => <p>Página pronta</p>

function deferred() {
  let resolve!: (module: { default: ComponentType }) => void
  const promise = new Promise<{ default: ComponentType }>((r) => (resolve = r))
  return { promise, resolve: () => resolve({ default: Page }) }
}

function renderRoute(PageComponent: ComponentType) {
  return render(
    <Suspense fallback={<SkeletonFallback kind="tool" />}>
      <PageComponent />
    </Suspense>,
  )
}

beforeEach(() => resetSkeletonTiming())
afterEach(() => {
  cleanup()
  vi.useRealTimers()
})

describe('lazyRoute', () => {
  it('renders a preloaded page at once, without a skeleton', async () => {
    const route = lazyRoute(() => Promise.resolve({ default: Page }))
    await route.preload()
    renderRoute(route.Page)
    expect(screen.getByText('Página pronta')).toBeTruthy()
    expect(document.querySelector('[data-skeleton]')).toBeNull()
  })

  it('shows the page before the skeleton is revealed when the chunk is fast', async () => {
    // Real timers: React throttles revealing suspended content, and that must stay shorter
    // than the skeleton delay, or a fast load would still flash it.
    const route = lazyRoute(() => new Promise((resolve) => setTimeout(() => resolve({ default: Page }), 20)))
    const started = performance.now()
    renderRoute(route.Page)
    expect(document.querySelector('[data-skeleton]')?.classList.contains('skeleton-reveal')).toBe(true)
    await screen.findByText('Página pronta', undefined, { timeout: 2_000 })
    expect(performance.now() - started).toBeLessThan(SKELETON_DELAY_MS)
  })

  it('keeps a skeleton that became visible on screen for its minimum time', async () => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'performance'] })
    const chunk = deferred()
    const route = lazyRoute(() => chunk.promise)
    renderRoute(route.Page)

    await act(async () => {
      vi.advanceTimersByTime(SKELETON_DELAY_MS + 50) // skeleton now visible
      chunk.resolve()
    })
    await act(async () => vi.advanceTimersByTime(SKELETON_MIN_MS - 100))
    expect(screen.queryByText('Página pronta')).toBeNull()
    expect(document.querySelector('[data-skeleton]')).not.toBeNull()

    await act(async () => vi.advanceTimersByTime(500))
    expect(screen.getByText('Página pronta')).toBeTruthy()
  })

  it('lets a failed chunk reach the error boundary and be retried later', async () => {
    let attempt = 0
    const route = lazyRoute(() => (++attempt === 1 ? Promise.reject(new Error('offline')) : Promise.resolve({ default: Page })))
    await expect(route.preload()).rejects.toThrow('offline')
    await route.preload()
    expect(attempt).toBe(2)
  })
})
