/** True only in Vercel production builds (vite.config.ts): no analytics in dev, preview or tests. */
declare const __ANALYTICS__: boolean
/** Public address of the site, no trailing slash (vite.config.ts): canonical and og:url. */
declare const __SITE_URL__: string
