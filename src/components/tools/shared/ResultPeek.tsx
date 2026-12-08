import { useEffect, useState, type RefObject } from 'react'
import { ArrowDown, CheckCircle2 } from 'lucide-react'
import { useReducedMotion } from 'motion/react'
import { CopyButton } from './CopyButton'

interface ResultPeekProps {
  /** The result card. The pill only shows while it is off screen. */
  targetRef: RefObject<HTMLElement | null>
  /** The field to focus after scrolling, for keyboard and screen reader users. */
  focusRef?: RefObject<HTMLElement | null>
  value: string
}

/**
 * On phones the tools stack the result under the input, below the fold, so a new result
 * looked like nothing happened. When the result changes while its card is off screen, a pill
 * at the bottom says it is ready, with "Ver" and "Copiar". It goes away once the card is seen,
 * and only comes back for a newer result. Hidden from `lg`, where both cards sit side by side.
 */
export function ResultPeek({ targetRef, focusRef, value }: ResultPeekProps) {
  const reduceMotion = useReducedMotion()
  const [inView, setInView] = useState(true)
  /** The last result the person had on screen. */
  const [seen, setSeen] = useState(value)

  useEffect(() => {
    const target = targetRef.current
    if (!target || typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting), { threshold: 0.2 })
    observer.observe(target)
    return () => observer.disconnect()
  }, [targetRef])

  // Adjusting state while rendering (not in an effect): the result on screen counts as seen.
  if (inView && seen !== value) setSeen(value)

  if (!value || inView || seen === value) return null

  function reveal() {
    targetRef.current?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' })
    focusRef?.current?.focus({ preventScroll: true })
  }

  return (
    <div className="pointer-events-none fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-50 flex justify-center lg:hidden">
      <div className="rise pointer-events-auto flex items-center gap-1 rounded-full border border-slate-200/60 bg-white/95 py-1.5 pl-4 pr-1.5 shadow-[0_12px_40px_rgba(0,0,0,0.14)] backdrop-blur-xl">
        <CheckCircle2 aria-hidden="true" className="size-4 shrink-0 text-emerald-600" />
        <span className="mr-2 ml-1.5 text-[13px] font-semibold text-ink">Resultado pronto</span>
        <button
          type="button"
          onClick={reveal}
          className="inline-flex min-h-10 cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13px] font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-ink"
        >
          <ArrowDown aria-hidden="true" className="size-3.5" />
          Ver
        </button>
        <CopyButton text={value} variant="primary" className="min-h-10 px-4 text-[13px]" />
      </div>
    </div>
  )
}
