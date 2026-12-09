import { useLayoutEffect, useState, type CSSProperties, type JSX } from 'react'
import type { SkeletonKind } from '../../routes'
import { cn } from '../../lib/cn'
import { skeletonMounted, skeletonUnmounted, takingOverStaticSkeleton } from '../../lib/skeletonTiming'

/**
 * Grey placeholders shaped like the page that is loading, so nothing jumps when it arrives.
 * Rendered twice: into each page's static HTML at build time (vite.config.ts), and by React
 * while a page's chunk loads. Pure markup, no router or icons, so both work.
 *
 * It only becomes visible after a delay (`.skeleton-reveal`) and, once seen, stays a minimum
 * time: see lib/skeletonTiming.ts.
 */

function Bone({ className, style }: { className?: string; style?: CSSProperties }) {
  // Pills by default; a bone that sets its own radius keeps it (the two would conflict).
  return <span className={cn('skeleton-bone block', !className?.includes('rounded') && 'rounded-full', className)} style={style} />
}

/** Same footprint as SiteHeader. */
function HeaderBones() {
  return (
    <div className="mx-auto flex w-full max-w-page items-center justify-between gap-2 px-2 py-2">
      <div className="flex items-center gap-2 sm:gap-3">
        <Bone className="size-9" />
        <Bone className="h-4 w-20" />
      </div>
      <div className="flex items-center gap-2">
        <Bone className="h-4 w-20 max-sm:hidden" />
        <Bone className="size-9" />
        <Bone className="h-9 w-24" />
      </div>
    </div>
  )
}

/** Same layout as ToolShell: breadcrumb, icon and title, description, then the work area. */
function ToolBones() {
  return (
    <>
      <HeaderBones />
      <div className="mx-auto w-full max-w-page px-2">
        <Bone className="mt-4 h-3 w-48 sm:mt-6" />
        <div className="mt-4 flex items-center gap-3">
          <Bone className="size-10 rounded-xl" />
          <Bone className="h-8 w-56 sm:h-10 sm:w-72" />
        </div>
        <Bone className="mt-5 h-4 w-full max-w-xl" />
        <Bone className="mt-4 h-3 w-72 max-w-full" />
        <div className="mt-8 grid gap-4 lg:grid-cols-2">
          <Bone className="h-72 rounded-3xl" />
          <Bone className="h-72 rounded-3xl" />
        </div>
      </div>
    </>
  )
}

/** Same layout as ToolsPage: heading, search, category pills and a grid of cards. */
function CatalogBones() {
  return (
    <>
      <HeaderBones />
      <div className="mx-auto w-full max-w-page px-2">
        <Bone className="mt-10 h-10 w-64 sm:h-12 sm:w-96" />
        <Bone className="mt-4 h-4 w-full max-w-lg" />
        <Bone className="mt-8 h-12 w-full max-w-2xl" />
        <div className="mt-6 flex flex-wrap gap-2">
          {[20, 28, 24, 20, 32, 24].map((width, i) => (
            <Bone key={i} className="h-9" style={{ width: `${width / 4}rem` }} />
          ))}
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <Bone key={i} className="h-32 rounded-3xl" />
          ))}
        </div>
      </div>
    </>
  )
}

/** Text pages (privacy, cookies, 404): heading and a few paragraphs. */
function PageBones() {
  return (
    <>
      <HeaderBones />
      <div className="mx-auto w-full max-w-page px-2">
        <Bone className="mt-16 h-3 w-28" />
        <Bone className="mt-4 h-10 w-full max-w-md sm:h-12" />
        {[100, 92, 96, 70].map((width, i) => (
          <Bone key={i} className={cn('h-4 max-w-2xl', i === 0 ? 'mt-8' : 'mt-4')} style={{ width: `${width}%` }} />
        ))}
      </div>
    </>
  )
}

/** Same footprint as the landing hero, so the first paint already has its shape. */
function LandingBones() {
  return (
    <div className="mx-auto w-full max-w-[1400px]">
      <Bone className="h-[540px] w-full rounded-[32px] md:h-[600px] md:rounded-[48px]" />
    </div>
  )
}

const bones: Record<SkeletonKind, () => JSX.Element> = {
  landing: LandingBones,
  catalog: CatalogBones,
  tool: ToolBones,
  page: PageBones,
}

interface RouteSkeletonProps {
  kind: SkeletonKind
  /** Skip the reveal delay: it takes over a skeleton that is already on screen. */
  visible?: boolean
}

export function RouteSkeleton({ kind, visible = false }: RouteSkeletonProps) {
  const Bones = bones[kind]
  return (
    <div
      data-skeleton={kind}
      aria-busy="true"
      className={cn('px-3 pt-3 sm:px-6 sm:pt-6', !visible && 'skeleton-reveal')}
    >
      <span className="sr-only">Carregando a página…</span>
      <div aria-hidden="true">
        <Bones />
      </div>
    </div>
  )
}

/** Suspense fallback of a route: the skeleton, with its timing tracked. */
export function SkeletonFallback({ kind }: { kind: SkeletonKind }) {
  const [visible] = useState(takingOverStaticSkeleton)
  useLayoutEffect(() => {
    skeletonMounted(visible)
    return skeletonUnmounted
  }, [visible])
  return <RouteSkeleton kind={kind} visible={visible} />
}
