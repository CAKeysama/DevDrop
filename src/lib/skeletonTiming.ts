/**
 * When a skeleton may show, so a fast load never flashes one:
 *
 * - It stays invisible for SKELETON_DELAY_MS (a CSS animation delay, see `.skeleton-reveal`
 *   in styles/index.css). A page that arrives sooner replaces it before it is ever seen.
 * - Once seen, it stays at least SKELETON_MIN_MS, so it never blinks on and off.
 *
 * The delay is longer than React's own 300 ms throttle on revealing suspended content, so a
 * skeleton is never seen only because React held the page back.
 *
 * Only one skeleton is on screen at a time (one per page), so this is module state.
 */
export const SKELETON_DELAY_MS = 400
export const SKELETON_MIN_MS = 500
/** A skeleton due to show in less than this is treated as already seen. */
const ABOUT_TO_SHOW_MS = 50

/** When the current skeleton became (or will become) visible; null when there is none. */
let visibleAt: number | null = null

const now = () => performance.now()

/** A skeleton was mounted. `alreadyVisible` when it takes over one already on screen. */
export function skeletonMounted(alreadyVisible = false) {
  if (alreadyVisible && visibleAt !== null && visibleAt <= now()) return
  visibleAt = alreadyVisible ? now() : now() + SKELETON_DELAY_MS
}

export function skeletonUnmounted() {
  visibleAt = null
}

/** How long the page must still wait so the skeleton on screen meets its minimum time. */
export function skeletonHoldMs(): number {
  if (visibleAt === null) return 0
  const t = now()
  if (visibleAt - t > ABOUT_TO_SHOW_MS) return 0 // never seen: let the page in right away
  return Math.max(0, visibleAt + SKELETON_MIN_MS - t)
}

/** Resolves once the skeleton on screen (if any) has had its minimum time. */
export function waitForSkeleton(): Promise<void> {
  const ms = skeletonHoldMs()
  return ms > 0 ? new Promise((resolve) => setTimeout(resolve, ms)) : Promise.resolve()
}

/**
 * The prerendered HTML paints a skeleton before any JavaScript runs (same delay, in CSS).
 * Called once at startup: if it is already visible, the app takes it over instead of
 * restarting the delay, and the first page waits out its minimum time.
 */
export function adoptStaticSkeleton(root: HTMLElement): boolean {
  const skeleton = root.querySelector<HTMLElement>('[data-skeleton]')
  if (!skeleton) return false
  const visible = Number.parseFloat(getComputedStyle(skeleton).opacity) > 0
  if (visible) {
    visibleAt = now()
    staticVisible = true
  }
  return visible
}

let staticVisible = false

/**
 * During the app's first render: whether it replaces a skeleton already on screen. Then the
 * first fallback shows without the reveal delay and the page skips its entrance fade, so the
 * hand-over from the static skeleton is seamless.
 */
export function takingOverStaticSkeleton(): boolean {
  return staticVisible
}

/** The app's first render is on screen: later skeletons start hidden as usual. */
export function firstRenderDone() {
  staticVisible = false
}

/** For tests. */
export function resetSkeletonTiming() {
  visibleAt = null
  staticVisible = false
}
