import { useMemo, useRef } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { Link, useSearchParams } from 'react-router-dom'
import { PageMeta } from '../components/layout/PageMeta'
import { SiteFooter } from '../components/layout/SiteFooter'
import { SiteHeader } from '../components/layout/SiteHeader'
import { CategoryPills } from '../components/tools/CategoryPills'
import { categoryIcons } from '../components/tools/categoryIcons'
import { SearchField } from '../components/ui/SearchField'
import { categories, formatToolCount, getAvailableTools, isCategoryId, searchToolsTolerant, type CategoryId, type Tool } from '../data/tools'
import { catalogMeta } from '../data/pageMeta'
import { useSlashShortcut } from '../hooks/useSlashShortcut'
import { links } from '../lib/links'
import { easeOut, listItem, listItemTransition, staggerDelay } from '../lib/motion'

function buildHref(category: CategoryId | null, query: string) {
  const params = new URLSearchParams()
  if (category) params.set('category', category)
  if (query) params.set('q', query)
  const search = params.toString()
  return search ? `${links.tools}?${search}` : links.tools
}

const suggestedQueries = ['json', 'base64', 'jwt', 'url']

function ToolCard({ tool }: { tool: Tool }) {
  // A tool only becomes a link once it has a real route.
  if (tool.status === 'available' && tool.path) {
    return (
      <Link
        to={tool.path}
        className="block h-full rounded-3xl border border-slate-200/60 bg-white p-5 shadow-card transition-colors hover:border-slate-300"
      >
        <h3 className="font-display text-[18px] font-medium tracking-tight text-ink">{tool.name}</h3>
        <p className="mt-2 text-[14px] leading-relaxed text-muted">{tool.description}</p>
      </Link>
    )
  }

  return (
    <div className="block h-full rounded-3xl border border-dashed border-slate-300 bg-canvas p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-display text-[18px] font-medium tracking-tight text-muted">{tool.name}</h3>
        <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-[11px] font-semibold text-muted ring-1 ring-slate-300">
          Em breve
        </span>
      </div>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">{tool.description}</p>
    </div>
  )
}

export default function ToolsPage() {
  const [params, setParams] = useSearchParams()
  const searchRef = useRef<HTMLInputElement>(null)
  useSlashShortcut(searchRef)
  const query = params.get('q') ?? ''
  const categoryParam = params.get('category')
  const category = isCategoryId(categoryParam) ? categoryParam : null

  const { tools: results, correctedQuery } = useMemo(() => searchToolsTolerant(query, category), [query, category])
  const groups = useMemo(
    () =>
      // Groups follow the ranking: the category of the best result comes first.
      categories
        .map((item) => ({ category: item, tools: results.filter((tool) => tool.categoryId === item.id) }))
        .filter((group) => group.tools.length > 0)
        .sort((a, b) => results.indexOf(a.tools[0]) - results.indexOf(b.tools[0])),
    [results],
  )
  /** Position of each tool in the results, so cards cascade in reading order across groups. */
  const order = useMemo(() => new Map(results.map((tool, index) => [tool.id, index])), [results])

  function handleQueryChange(value: string) {
    const next = new URLSearchParams(params)
    if (value) next.set('q', value)
    else next.delete('q')
    setParams(next, { replace: true })
  }

  return (
    <div className="px-3 pt-3 sm:px-6 sm:pt-6">
      <PageMeta meta={catalogMeta()} />
      <SiteHeader />

      <main className="mx-auto w-full max-w-page px-2">
        <div className="pt-10 md:pt-16">
          <h1 className="font-display text-[36px] font-medium leading-[1.08] tracking-tight text-ink md:text-[52px]">Todas as ferramentas</h1>
          <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted">
            {formatToolCount()} em {categories.length} categorias. Todas funcionam direto no navegador, sem
            cadastro.
          </p>
        </div>

        <div className="mt-8 flex flex-col gap-4">
          <form role="search" onSubmit={(event) => event.preventDefault()} className="max-w-xl">
            <SearchField
              ref={searchRef}
              shortcutHint
              className="md:pr-14"
              label="Buscar ferramentas"
              placeholder="Buscar ferramenta: JSON, senha, CPF…"
              value={query}
              onChange={(event) => handleQueryChange(event.target.value)}
            />
          </form>
          <CategoryPills active={category} showAll hrefFor={(id) => buildHref(id, query)} />
        </div>

        <p aria-live="polite" className="mt-8 text-[13px] font-medium text-slate-500">
          {correctedQuery ? (
            <>
              Nada para “{query}”. Você quis dizer{' '}
              <Link
                to={buildHref(category, correctedQuery)}
                replace
                className="font-semibold text-ink underline underline-offset-2"
              >
                {correctedQuery}
              </Link>
              ? {formatToolCount(results)} abaixo.
            </>
          ) : (
            <>
              {results.length === 0 ? 'Nenhuma ferramenta' : formatToolCount(results)}
              {query && <> para “{query}”</>}
            </>
          )}
        </p>

        {/* popLayout: what leaves is taken out of the flow at once, so the rest slides into
            place while it fades instead of waiting for it. */}
        <div className="relative">
          <AnimatePresence mode="popLayout" initial={false}>
            {groups.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, transition: { duration: 0.15, ease: easeOut } }}
                transition={{ duration: 0.2, ease: easeOut }}
                className="mt-4 rounded-card border border-slate-200/60 bg-white p-8 text-center shadow-card sm:p-12"
              >
                <p className="font-display text-[22px] font-medium tracking-tight text-ink">Nenhuma ferramenta encontrada</p>
                <p className="mt-2 text-[14px] text-muted">
                  Tente buscar pelo formato ({suggestedQueries.map((q, i) => (
                    <span key={q}>
                      {i > 0 && ', '}
                      <Link to={buildHref(null, q)} className="font-semibold text-ink underline underline-offset-2">
                        {q}
                      </Link>
                    </span>
                  ))}) ou abra uma das ferramentas disponíveis:
                </p>
                <ul className="mt-5 flex flex-wrap justify-center gap-2">
                  {getAvailableTools().map((tool) => (
                    <li key={tool.id}>
                      <Link
                        to={tool.path!}
                        className="inline-flex rounded-full border border-slate-300 bg-white px-3.5 py-2 text-[13px] font-semibold text-ink hover:border-ink"
                      >
                        {tool.name}
                      </Link>
                    </li>
                  ))}
                </ul>
                <div className="mt-6 flex flex-wrap justify-center gap-3">
                  <Link
                    to={links.tools}
                    className="inline-flex rounded-full bg-navy px-6 py-3 text-[14px] font-semibold text-white"
                  >
                    Limpar filtros
                  </Link>
                  <a
                    href={links.suggest}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex rounded-full border border-slate-300 bg-white px-6 py-3 text-[14px] font-semibold text-ink"
                  >
                    Sugerir esta ferramenta<span className="sr-only"> (abre em nova aba)</span>
                  </a>
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="results"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0, transition: { duration: 0.15, ease: easeOut } }}
                transition={{ duration: 0.2, ease: easeOut }}
                className="relative mt-4 space-y-12"
              >
                <AnimatePresence mode="popLayout" initial={false}>
                  {groups.map(({ category: group, tools: groupTools }) => {
                    const Icon = categoryIcons[group.id]
                    return (
                      // layout="position": groups change height as cards come and go; animating
                      // their size would stretch the cards inside.
                      <motion.section
                        key={group.id}
                        layout="position"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0, transition: { duration: 0.15, ease: easeOut } }}
                        transition={listItemTransition}
                        aria-labelledby={`category-${group.id}`}
                      >
                        <div className="flex items-center gap-3">
                          <span className="flex size-10 items-center justify-center rounded-full border border-slate-200/70 bg-white text-ink">
                            <Icon aria-hidden="true" className="size-[18px]" />
                          </span>
                          <div>
                            <h2 id={`category-${group.id}`} className="font-display text-[22px] font-medium tracking-tight text-ink">
                              {group.name}
                            </h2>
                          </div>
                        </div>
                        <p className="mt-2 text-[14px] text-muted">{group.description}</p>
                        <ul className="relative mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                          <AnimatePresence mode="popLayout">
                            {groupTools.map((tool) => (
                              <motion.li
                                key={tool.id}
                                layout="position"
                                {...listItem}
                                transition={{ ...listItemTransition, delay: staggerDelay(order.get(tool.id) ?? 0) }}
                              >
                                <ToolCard tool={tool} />
                              </motion.li>
                            ))}
                          </AnimatePresence>
                        </ul>
                      </motion.section>
                    )
                  })}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </main>

      <SiteFooter />
    </div>
  )
}
