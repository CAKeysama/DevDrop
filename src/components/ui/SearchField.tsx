import type { InputHTMLAttributes, Ref } from 'react'
import { Search } from 'lucide-react'
import { cn } from '../../lib/cn'

interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
  wrapperClassName?: string
  ref?: Ref<HTMLInputElement>
  /** Shows the `/` key hint at the end of the field (desktop only); pair with useSlashShortcut and
   *  leave room for it with `md:pr-*`. */
  shortcutHint?: boolean
  /** Position of the hint, when something else sits at the end of the field. */
  shortcutClassName?: string
}

/** Pill search input with an accessible (visually hidden) label. */
export function SearchField({
  label,
  id = 'tool-search',
  wrapperClassName,
  className,
  shortcutHint = false,
  shortcutClassName = 'right-5',
  ...props
}: SearchFieldProps) {
  return (
    <div className={cn('relative', wrapperClassName)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute left-5 top-1/2 size-4 -translate-y-1/2 text-muted" />
      <input
        id={id}
        type="search"
        autoComplete="off"
        spellCheck={false}
        aria-keyshortcuts={shortcutHint ? '/' : undefined}
        className={cn(
          'h-14 w-full rounded-full border border-line-strong bg-white pl-12 pr-5 text-[15px] text-ink shadow-sm placeholder:text-subtle transition-colors hover:border-ink [&::-webkit-search-cancel-button]:appearance-none',
          className,
        )}
        {...props}
      />
      {shortcutHint && (
        <kbd
          aria-hidden="true"
          title="Atalho: tecle / para buscar"
          className={cn(
            'pointer-events-none absolute top-1/2 hidden size-6 -translate-y-1/2 items-center justify-center rounded-md border border-line-strong bg-slate-50 font-sans text-[12px] font-semibold text-muted md:flex',
            shortcutClassName,
          )}
        >
          /
        </kbd>
      )}
    </div>
  )
}
