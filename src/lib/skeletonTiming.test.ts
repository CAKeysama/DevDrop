import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  SKELETON_DELAY_MS,
  SKELETON_MIN_MS,
  resetSkeletonTiming,
  skeletonHoldMs,
  skeletonMounted,
  skeletonUnmounted,
} from './skeletonTiming'

let clock = 0
beforeEach(() => {
  clock = 1_000
  vi.spyOn(performance, 'now').mockImplementation(() => clock)
  resetSkeletonTiming()
})
afterEach(() => vi.restoreAllMocks())

describe('skeleton timing', () => {
  it('lets a page that loads before the reveal in right away (the skeleton is never seen)', () => {
    skeletonMounted()
    clock += SKELETON_DELAY_MS - 100
    expect(skeletonHoldMs()).toBe(0)
  })

  it('keeps a skeleton that was seen on screen for its minimum time', () => {
    skeletonMounted()
    clock += SKELETON_DELAY_MS + 100
    expect(skeletonHoldMs()).toBe(SKELETON_MIN_MS - 100)
    clock += SKELETON_MIN_MS
    expect(skeletonHoldMs()).toBe(0)
  })

  it('treats a skeleton about to appear as seen, so it does not show for a few frames', () => {
    skeletonMounted()
    clock += SKELETON_DELAY_MS - 10
    expect(skeletonHoldMs()).toBe(SKELETON_MIN_MS + 10)
  })

  it('takes over a skeleton already on screen without restarting its clock', () => {
    skeletonMounted(true)
    clock += 300
    skeletonMounted(true)
    expect(skeletonHoldMs()).toBe(SKELETON_MIN_MS - 300)
  })

  it('holds nothing once the skeleton is gone', () => {
    skeletonMounted(true)
    skeletonUnmounted()
    expect(skeletonHoldMs()).toBe(0)
  })
})

describe('skeleton CSS', () => {
  const css = readFileSync(resolve(process.cwd(), 'src/styles/index.css'), 'utf8')

  it('reveals the skeleton after the same delay the code assumes', () => {
    expect(css).toMatch(new RegExp(`\\.skeleton-reveal \\{\\s*animation: skeleton-reveal \\d+ms [^;]* ${SKELETON_DELAY_MS}ms backwards;`))
  })

  it('stops the shimmer for people who ask for reduced motion', () => {
    const reduced = css.slice(css.lastIndexOf('@media (prefers-reduced-motion: reduce)'))
    expect(reduced).toMatch(/\.skeleton-bone \{\s*animation: none;/)
  })
})
