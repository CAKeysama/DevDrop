import { categories } from '../data/tools'
import { SITE_NAME, type PageMeta } from '../data/pageMeta'

/**
 * Turns the built index.html into the static HTML of one page: its own title, description,
 * canonical, link-preview tags and structured data. The body stays the same (the app renders
 * it), so this only touches <head>. Used at build time by vite.config.ts.
 */

const escapeAttr = (value: string) =>
  value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

const escapeText = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

/** Replaces the content of one <meta>, failing loudly if index.html no longer has it. */
function setMeta(html: string, attr: 'name' | 'property', key: string, content: string) {
  const pattern = new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`)
  if (!pattern.test(html)) throw new Error(`index.html sem <meta ${attr}="${key}">`)
  return html.replace(pattern, (_, start: string, end: string) => `${start}${escapeAttr(content)}${end}`)
}

export function absoluteUrl(siteUrl: string, path: string) {
  return path === '/' ? `${siteUrl}/` : `${siteUrl}${path}`
}

/** schema.org data for search results: the site on the home page, an app + breadcrumb per tool. */
export function structuredData(meta: PageMeta, siteUrl: string): object | null {
  if (meta.path === null) return null
  const url = absoluteUrl(siteUrl, meta.path)
  const home = { '@type': 'ListItem', position: 1, name: SITE_NAME, item: `${siteUrl}/` }

  if (meta.kind === 'home') {
    return {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE_NAME,
      url,
      description: meta.description,
      inLanguage: 'pt-BR',
    }
  }

  if (meta.kind === 'tool' && meta.tool) {
    const tool = meta.tool
    const category = categories.find((c) => c.id === tool.categoryId)
    return {
      '@context': 'https://schema.org',
      '@graph': [
        {
          '@type': 'WebApplication',
          name: tool.name,
          description: meta.description,
          url,
          applicationCategory: tool.categoryId === 'calculators' || tool.categoryId === 'text' ? 'UtilitiesApplication' : 'DeveloperApplication',
          operatingSystem: 'Any',
          browserRequirements: 'Requires JavaScript',
          inLanguage: 'pt-BR',
          isAccessibleForFree: true,
          offers: { '@type': 'Offer', price: '0', priceCurrency: 'BRL' },
        },
        {
          '@type': 'BreadcrumbList',
          itemListElement: [
            home,
            { '@type': 'ListItem', position: 2, name: 'Ferramentas', item: `${siteUrl}/tools` },
            ...(category
              ? [{ '@type': 'ListItem', position: 3, name: category.name, item: `${siteUrl}/tools?category=${category.id}` }]
              : []),
            { '@type': 'ListItem', position: category ? 4 : 3, name: tool.name, item: url },
          ],
        },
      ],
    }
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [home, { '@type': 'ListItem', position: 2, name: meta.title.split(' — ')[0], item: url }],
  }
}

export function renderPageHtml(template: string, meta: PageMeta, siteUrl: string): string {
  let html = template.replace(/<title>[\s\S]*?<\/title>/, `<title>${escapeText(meta.title)}</title>`)
  html = setMeta(html, 'name', 'description', meta.description)
  html = setMeta(html, 'property', 'og:title', meta.title)
  // The home page keeps the shorter link-preview text written for it in index.html.
  if (meta.kind !== 'home') html = setMeta(html, 'property', 'og:description', meta.description)

  const canonical = /<link\s+rel="canonical"\s+href="[^"]*"\s*\/>/
  if (!canonical.test(html)) throw new Error('index.html sem <link rel="canonical">')

  if (meta.path === null) {
    // Not found: nothing to point at, and nothing to index.
    html = html.replace(canonical, '<meta name="robots" content="noindex" />')
    html = html.replace(/\s*<meta\s+property="og:url"\s+content="[^"]*"\s*\/>/, '')
    return html
  }

  const url = absoluteUrl(siteUrl, meta.path)
  html = html.replace(canonical, `<link rel="canonical" href="${escapeAttr(url)}" />`)
  html = setMeta(html, 'property', 'og:url', url)

  const data = structuredData(meta, siteUrl)
  if (data) {
    // Not executed, so the CSP does not apply to it; "<" escaped so the JSON cannot close the tag.
    const json = JSON.stringify(data).replaceAll('<', '\\u003c')
    html = html.replace('</head>', `    <script type="application/ld+json">${json}</script>\n  </head>`)
  }
  return html
}

/** Where a page's HTML goes in dist/: "/tools/cpf" → "tools/cpf.html", served as /tools/cpf (cleanUrls). */
export function outputFile(path: string) {
  return path === '/' ? 'index.html' : `${path.slice(1)}.html`
}

/** Puts markup in the empty #root, painted before any JavaScript runs (the route's skeleton). */
export function withRootContent(html: string, markup: string): string {
  const root = '<div id="root"></div>'
  if (!html.includes(root)) throw new Error('index.html sem <div id="root"></div>')
  return html.replace(root, `<div id="root">${markup}</div>`)
}

/**
 * Asks the browser for the page's own chunks while it is still parsing the HTML, instead of
 * after the main bundle ran and the router picked the page (one round trip less). Files the
 * HTML already loads are skipped.
 */
export function withModulePreloads(html: string, files: string[]): string {
  const links = files
    .filter((file) => !html.includes(`"/${file}"`))
    .map((file) => `    <link rel="modulepreload" crossorigin href="/${escapeAttr(file)}">\n`)
    .join('')
  return links ? html.replace('</head>', `${links}  </head>`) : html
}
