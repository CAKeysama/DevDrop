import { Fragment } from 'react'
import { AlertCircle } from 'lucide-react'
import { cn } from '../../../lib/cn'

interface ErrorMessageProps {
  /** Lets a field point at this message with `aria-describedby`. */
  id?: string
  /** What to do about it: the body of the message. */
  error?: string | null
  /** What happened, in a few words. */
  title?: string
  line?: number
  column?: number
  /** Shows the position as a button that takes the cursor there. */
  onJump?: () => void
  className?: string
}

/** Renders `code` spans written between backticks, so messages can quote characters like `}`. */
export function RichText({ text }: { text: string }) {
  return text.split('`').map((part, index) =>
    index % 2 === 1 ? (
      <code key={index} className="rounded bg-rose-100/80 px-1 py-px font-mono text-[0.92em] text-rose-950">
        {part}
      </code>
    ) : (
      <Fragment key={index}>{part}</Fragment>
    ),
  )
}

export function ErrorMessage({
  id,
  error,
  title = 'Erro de sintaxe',
  line,
  column,
  onJump,
  className,
}: ErrorMessageProps) {
  if (!error) return null

  const hasPosition = typeof line === 'number' && line > 0
  const position = hasPosition
    ? `Linha ${line}${typeof column === 'number' && column > 0 ? `, coluna ${column}` : ''}`
    : ''

  return (
    <div
      id={id}
      role="status"
      aria-live="polite"
      className={cn(
        'flex items-start gap-3 rounded-2xl border border-rose-200/90 bg-rose-50/70 p-4 text-[13px] text-rose-900',
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0 text-rose-600" aria-hidden="true" />
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="font-semibold text-rose-950">
            <RichText text={title} />
          </span>
          {hasPosition &&
            (onJump ? (
              <button
                type="button"
                onClick={onJump}
                className="inline-flex min-h-7 cursor-pointer items-center rounded-md bg-rose-100 px-2 py-0.5 font-mono text-[11px] font-medium text-rose-800 underline decoration-rose-300 underline-offset-2 transition-colors hover:bg-rose-200/70 hover:text-rose-950"
              >
                {position}
                <span className="sr-only">: levar o cursor até lá</span>
              </button>
            ) : (
              <span className="inline-flex items-center rounded-md bg-rose-100 px-2 py-0.5 font-mono text-[11px] font-medium text-rose-800">
                {position}
              </span>
            ))}
        </div>
        <p className="leading-relaxed break-words text-rose-900/90 whitespace-pre-wrap">
          <RichText text={error} />
        </p>
      </div>
    </div>
  )
}
