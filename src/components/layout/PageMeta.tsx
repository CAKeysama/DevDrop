import { useEffect } from 'react'
import type { PageMeta as Meta } from '../../data/pageMeta'
import { absoluteUrl } from '../../lib/prerender'

/** Sets a tag's attribute, creating the tag in <head> if the page did not ship with it. */
function upsert(selector: string, create: () => HTMLElement, attr: string, value: string) {
  let element = document.head.querySelector<HTMLElement>(selector)
  if (!element) {
    element = create()
    document.head.appendChild(element)
  }
  element.setAttribute(attr, value)
}

function meta(attr: 'name' | 'property', key: string) {
  return () => {
    const element = document.createElement('meta')
    element.setAttribute(attr, key)
    return element
  }
}

/**
 * Keeps <head> in step with the page after client-side navigation. The first load already has
 * the right tags (written at build time from the same data/pageMeta.ts), and these update them
 * in place rather than adding a second description or canonical next to the old one.
 */
export function PageMeta({ meta: page }: { meta: Meta }) {
  const { path, title, description, kind } = page
  useEffect(() => {
    upsert('meta[name="description"]', meta('name', 'description'), 'content', description)
    upsert('meta[property="og:title"]', meta('property', 'og:title'), 'content', title)
    if (kind !== 'home') {
      upsert('meta[property="og:description"]', meta('property', 'og:description'), 'content', description)
    }

    const canonical = document.head.querySelector('link[rel="canonical"]')
    const robots = document.head.querySelector('meta[name="robots"]')
    if (path === null) {
      canonical?.remove()
      if (!robots) document.head.appendChild(Object.assign(meta('name', 'robots')(), { content: 'noindex' }))
      return
    }
    robots?.remove()
    const url = absoluteUrl(__SITE_URL__, path)
    upsert(
      'link[rel="canonical"]',
      () => Object.assign(document.createElement('link'), { rel: 'canonical' }),
      'href',
      url,
    )
    upsert('meta[property="og:url"]', meta('property', 'og:url'), 'content', url)
  }, [path, title, description, kind])

  return <title>{title}</title>
}
