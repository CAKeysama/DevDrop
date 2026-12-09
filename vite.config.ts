import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { defineConfig, type Plugin, type Rollup } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { tools } from './src/data/tools'
import { indexablePages, notFoundMeta } from './src/data/pageMeta'
import { outputFile, renderPageHtml, withModulePreloads, withRootContent } from './src/lib/prerender'
import { lazyRoutes, notFoundRoute, skeletonFor } from './src/routes'
import { RouteSkeleton } from './src/components/layout/RouteSkeleton'

/** A page's chunk and every chunk it imports statically, from the bundle Rollup wrote. */
function pageChunks(bundle: Rollup.OutputBundle, page: string): string[] {
  const id = resolve(`src/pages/${page}.tsx`)
  const entry = Object.values(bundle).find((file) => file.type === 'chunk' && file.facadeModuleId === id)
  if (!entry || entry.type !== 'chunk') throw new Error(`Chunk de src/pages/${page}.tsx não encontrado no build`)
  const files = new Set<string>()
  const visit = (fileName: string) => {
    if (files.has(fileName)) return
    files.add(fileName)
    const chunk = bundle[fileName]
    if (chunk?.type === 'chunk') chunk.imports.forEach(visit)
  }
  visit(entry.fileName)
  return [...files]
}

/**
 * Public address of the site, used where URLs must be absolute (sitemap, robots, link
 * previews). On Vercel it comes from VERCEL_PROJECT_PRODUCTION_URL, the production domain
 * (custom domain once one is attached, the vercel.app one before that). SITE_URL overrides.
 */
function siteUrl() {
  const explicit = process.env.SITE_URL
  if (explicit) return explicit.replace(/\/$/, '')
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL
  return vercel ? `https://${vercel}` : 'http://localhost:4173'
}

/**
 * robots.txt, sitemap.xml, the absolute URLs in index.html and one static HTML file per page
 * (src/data/pageMeta.ts), generated at build time. Every page gets its own title, description,
 * canonical and structured data in the HTML itself; dist/404.html (noindex) is what Vercel
 * serves, with status 404, for any other path.
 */
function seo(): Plugin {
  const url = siteUrl()
  return {
    name: 'devdrop-seo',
    transformIndexHtml: (html) =>
      html.replaceAll('%SITE_URL%', url).replaceAll('%TOOL_COUNT%', String(tools.filter((tool) => tool.status === 'available').length)),
    generateBundle() {
      const today = new Date().toISOString().slice(0, 10)
      const entries = indexablePages()
        .map(({ path }) => `  <url>\n    <loc>${url}${path}</loc>\n    <lastmod>${today}</lastmod>\n  </url>`)
        .join('\n')
      this.emitFile({
        type: 'asset',
        fileName: 'sitemap.xml',
        source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`,
      })
      this.emitFile({
        type: 'asset',
        fileName: 'robots.txt',
        source: `User-agent: *\nAllow: /\n\nSitemap: ${url}/sitemap.xml\n`,
      })
    },
    writeBundle(options, bundle) {
      const dir = options.dir ?? 'dist'
      const template = readFileSync(join(dir, 'index.html'), 'utf8')
      const write = (file: string, html: string) => {
        mkdirSync(dirname(join(dir, file)), { recursive: true })
        writeFileSync(join(dir, file), html)
      }
      const chunksByPath = new Map<string | null, string[]>(lazyRoutes.map((route) => [route.path, pageChunks(bundle, route.page)]))
      chunksByPath.set(null, pageChunks(bundle, notFoundRoute.page))
      // Each page's HTML: its own head, its skeleton in #root, and its chunks preloaded.
      const page = (meta: typeof notFoundMeta) => {
        const skeleton = renderToStaticMarkup(createElement(RouteSkeleton, { kind: skeletonFor(meta.path) }))
        const html = withRootContent(renderPageHtml(template, meta, url), skeleton)
        return withModulePreloads(html, chunksByPath.get(meta.path) ?? [])
      }
      for (const meta of indexablePages()) write(outputFile(meta.path!), page(meta))
      write('404.html', page(notFoundMeta))
    },
  }
}

/**
 * The site-wide headers from vercel.json (CSP and friends), so `npm run preview` behaves
 * like production: a CSP violation shows up locally, not after the deploy.
 */
function productionHeaders(): Record<string, string> {
  const config = JSON.parse(readFileSync(new URL('./vercel.json', import.meta.url), 'utf8')) as {
    headers: Array<{ source: string; headers: Array<{ key: string; value: string }> }>
  }
  const global = config.headers.find((rule) => rule.source === '/(.*)')?.headers ?? []
  return Object.fromEntries(global.map(({ key, value }) => [key, value]))
}

export default defineConfig({
  plugins: [react(), tailwindcss(), seo()],
  define: {
    // Analytics only in the production deploy (VERCEL_ENV is a Vercel system variable).
    __ANALYTICS__: JSON.stringify(process.env.VERCEL_ENV === 'production'),
    __SITE_URL__: JSON.stringify(siteUrl()),
  },
  preview: { headers: productionHeaders() },
})
