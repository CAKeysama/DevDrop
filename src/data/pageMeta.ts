import { categories, getAvailableTools, type Tool } from './tools'

/**
 * Title, description and address of every page, in one place. The React pages read it at
 * runtime (components/layout/PageMeta.tsx) and the build writes it into one static HTML file
 * per route (vite.config.ts, lib/prerender.ts), so a crawler or a link preview sees the same
 * title the visitor does without running JavaScript.
 */
export interface PageMeta {
  /** Route path. Null for pages that are not indexed (404). */
  path: string | null
  title: string
  description: string
  /** Decides the structured data (schema.org) written into the static HTML. */
  kind: 'home' | 'catalog' | 'legal' | 'tool' | 'not-found'
  tool?: Tool
}

export const SITE_NAME = 'DevDrop'

const suffix = (title: string) => `${title} — ${SITE_NAME}`

export function homeMeta(): PageMeta {
  return {
    path: '/',
    title: `${SITE_NAME} — Utilitários online para desenvolvedores e para o dia a dia`,
    description: `${getAvailableTools().length} ferramentas grátis no navegador: formatadores de JSON, XML e SQL, Base64, URL e JWT, geradores de senha, UUID, hash, CPF e CNPJ, calculadoras e utilitários de texto e CSS. Sem cadastro e sem enviar seus dados.`,
    kind: 'home',
  }
}

export function catalogMeta(): PageMeta {
  return {
    path: '/tools',
    title: suffix('Todas as ferramentas'),
    description: `Catálogo do ${SITE_NAME}: ${getAvailableTools().length} ferramentas em ${categories.length} categorias. Formatadores, geradores de dados, CSS, segurança, texto e calculadoras, direto no navegador e sem cadastro.`,
    kind: 'catalog',
  }
}

export const privacyMeta: PageMeta = {
  path: '/privacidade',
  title: suffix('Política de Privacidade'),
  description:
    'Como o DevDrop trata dados: sem cadastro, sem cookies, estatísticas anônimas e ferramentas que rodam no seu navegador.',
  kind: 'legal',
}

export const cookiesMeta: PageMeta = {
  path: '/cookies',
  title: suffix('Política de Cookies'),
  description: 'O DevDrop não usa cookies. Saiba o que fica guardado no seu navegador e como apagar.',
  kind: 'legal',
}

export const notFoundMeta: PageMeta = {
  path: null,
  title: suffix('Página não encontrada'),
  description: 'Essa página não existe. Procure a ferramenta que você precisa no catálogo do DevDrop.',
  kind: 'not-found',
}

export function toolMeta(tool: Tool): PageMeta {
  return {
    path: tool.path ?? null,
    title: suffix(tool.name),
    description:
      tool.metaDescription ?? `${tool.name}: ${tool.description} Grátis, sem cadastro e direto no navegador.`,
    kind: 'tool',
    tool,
  }
}

/** Every indexable page: what goes in the sitemap and gets its own static HTML. */
export function indexablePages(): PageMeta[] {
  return [homeMeta(), catalogMeta(), ...getAvailableTools().map(toolMeta), privacyMeta, cookiesMeta].filter(
    (page) => page.path !== null,
  )
}
