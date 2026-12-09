import { useRef, useState, type FormEvent } from 'react'
import { ArrowRight } from 'lucide-react'
import { useNavigate } from 'react-router-dom'
import { useSlashShortcut } from '../../hooks/useSlashShortcut'
import { cn } from '../../lib/cn'
import { links } from '../../lib/links'
import { SearchField } from '../ui/SearchField'

interface ToolSearchProps {
  id?: string
  /** Focus the field with `/`. Only one search per page should claim it. */
  shortcut?: boolean
  className?: string
}

/** Sends the visitor to the catalog with the query applied — the catalog owns the search. */
export function ToolSearch({ id = 'landing-tool-search', shortcut = false, className }: ToolSearchProps) {
  const [query, setQuery] = useState('')
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  useSlashShortcut(inputRef, shortcut)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const q = query.trim()
    navigate(q ? `${links.tools}?q=${encodeURIComponent(q)}` : links.tools)
  }

  return (
    <form role="search" onSubmit={handleSubmit} className={cn('relative w-full', className)}>
      <SearchField
        ref={inputRef}
        id={id}
        label="Buscar ferramentas"
        placeholder="Buscar: JSON, senha, CPF…"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        enterKeyHint="search"
        shortcutHint={shortcut}
        shortcutClassName="right-16"
        className={shortcut ? 'pr-16 md:pr-24' : 'pr-16'}
      />
      <button
        type="submit"
        aria-label="Buscar"
        className="absolute right-2 top-1/2 flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full bg-navy text-white transition-[scale] duration-150 ease-out hover:scale-105 active:scale-[0.97]"
      >
        <ArrowRight aria-hidden="true" className="size-4" />
      </button>
    </form>
  )
}
