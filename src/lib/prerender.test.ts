// @vitest-environment jsdom
import { readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'
import { catalogMeta, homeMeta, indexablePages, notFoundMeta, toolMeta } from '../data/pageMeta'
import { getTool } from '../data/tools'
import { outputFile, renderPageHtml, withModulePreloads, withRootContent } from './prerender'
import { lazyRoutes, notFoundRoute } from '../routes'

const SITE = 'https://devdrop-tools.vercel.app'
const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf8')
const template = read('index.html').replaceAll('%SITE_URL%', SITE)

const head = (html: string) => new DOMParser().parseFromString(html, 'text/html')
const attr = (doc: Document, selector: string, name: string) => doc.querySelector(selector)?.getAttribute(name)
const jsonLd = (doc: Document) =>
  JSON.parse(doc.querySelector('script[type="application/ld+json"]')?.textContent ?? 'null') as Record<string, unknown> | null

describe('renderPageHtml', () => {
  it('gives a tool page its own title, description, canonical and link preview', () => {
    const meta = toolMeta(getTool('jwt-decoder'))
    const doc = head(renderPageHtml(template, meta, SITE))
    expect(doc.title).toBe('Decodificador JWT — DevDrop')
    expect(attr(doc, 'meta[name="description"]', 'content')).toBe(meta.description)
    expect(attr(doc, 'link[rel="canonical"]', 'href')).toBe(`${SITE}/tools/jwt-decoder`)
    expect(attr(doc, 'meta[property="og:url"]', 'content')).toBe(`${SITE}/tools/jwt-decoder`)
    expect(attr(doc, 'meta[property="og:title"]', 'content')).toBe('Decodificador JWT — DevDrop')
    expect(attr(doc, 'meta[property="og:description"]', 'content')).toBe(meta.description)
    expect(doc.querySelectorAll('meta[name="description"]')).toHaveLength(1)
  })

  it('adds structured data for the tool and its breadcrumb', () => {
    const doc = head(renderPageHtml(template, toolMeta(getTool('cpf')), SITE))
    const graph = jsonLd(doc)!['@graph'] as Array<Record<string, unknown>>
    expect(graph[0]).toMatchObject({ '@type': 'WebApplication', name: 'CPF', url: `${SITE}/tools/cpf` })
    expect(graph[1]['@type']).toBe('BreadcrumbList')
  })

  it('keeps the home page link preview text and describes the site', () => {
    const doc = head(renderPageHtml(template, homeMeta(), SITE))
    expect(attr(doc, 'link[rel="canonical"]', 'href')).toBe(`${SITE}/`)
    expect(attr(doc, 'meta[property="og:description"]', 'content')).toMatch(/Formate JSON/)
    expect(jsonLd(doc)).toMatchObject({ '@type': 'WebSite', url: `${SITE}/` })
    expect(doc.title).not.toMatch(/%/)
  })

  it('marks the 404 page noindex, with no canonical or og:url', () => {
    const doc = head(renderPageHtml(template, notFoundMeta, SITE))
    expect(attr(doc, 'meta[name="robots"]', 'content')).toBe('noindex')
    expect(doc.querySelector('link[rel="canonical"]')).toBeNull()
    expect(doc.querySelector('meta[property="og:url"]')).toBeNull()
    expect(jsonLd(doc)).toBeNull()
  })

  it('escapes text so a title or description cannot break the HTML', () => {
    const meta = { ...catalogMeta(), title: 'A & B <x>', description: 'diz "oi" </script>' }
    const doc = head(renderPageHtml(template, meta, SITE))
    expect(doc.title).toBe('A & B <x>')
    expect(attr(doc, 'meta[name="description"]', 'content')).toBe('diz "oi" </script>')
    expect(doc.querySelector('script[type="application/ld+json"]')?.textContent).not.toContain('</script>')
  })

  it('keeps the inline theme script untouched, so its CSP hash still matches', () => {
    const script = (html: string) => html.match(/<script>([\s\S]*?)<\/script>/)?.[1]
    expect(script(renderPageHtml(template, toolMeta(getTool('uuid')), SITE))).toBe(script(template))
  })
})

describe('indexable pages', () => {
  it('cover every route of the app, so no route answers 404 on reload', () => {
    // vercel.json has no catch-all rewrite: a route without a prerendered file is a 404.
    const routes = ['/', ...lazyRoutes.map((route) => route.path)]
    expect(routes.length).toBeGreaterThan(10)
    expect(indexablePages().map((page) => page.path).sort()).toEqual([...new Set(routes)].sort())
  })

  it('have a unique title and description each', () => {
    const pages = indexablePages()
    expect(new Set(pages.map((page) => page.title)).size).toBe(pages.length)
    expect(new Set(pages.map((page) => page.description)).size).toBe(pages.length)
  })

  it('are written as clean-URL files', () => {
    expect(outputFile('/')).toBe('index.html')
    expect(outputFile('/tools')).toBe('tools.html')
    expect(outputFile('/tools/cpf')).toBe('tools/cpf.html')
  })
})

describe('static body and preloads', () => {
  it('puts the skeleton in #root and preloads only chunks the HTML does not load yet', () => {
    const base = '<head>\n<link rel="modulepreload" crossorigin href="/assets/main.js">\n  </head><body><div id="root"></div></body>'
    const html = withModulePreloads(withRootContent(base, '<div data-skeleton="tool"></div>'), ['assets/main.js', 'assets/CpfPage.js'])
    expect(html).toContain('<div id="root"><div data-skeleton="tool"></div></div>')
    expect(html.match(/assets\/main\.js/g)).toHaveLength(1)
    expect(html).toContain('<link rel="modulepreload" crossorigin href="/assets/CpfPage.js">')
  })
})

describe('routes', () => {
  it('give every page file in src/pages a route, and every route a page file', () => {
    const files = [...readdirSync(resolve(process.cwd(), 'src/pages')), ...readdirSync(resolve(process.cwd(), 'src/pages/tools')).map((f) => `tools/${f}`)]
      .filter((file) => /Page\.tsx$/.test(file))
      .map((file) => file.replace(/\.tsx$/, ''))
    const routed = ['LandingPage', notFoundRoute.page, ...lazyRoutes.map((route) => route.page)]
    expect(new Set(routed).size).toBe(routed.length)
    expect([...routed].sort()).toEqual(files.sort())
  })
})
