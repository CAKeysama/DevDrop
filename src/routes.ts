/**
 * Every route of the app except the landing page (which ships in the main bundle) and the
 * 404. One entry per page file in src/pages: App.tsx turns each into a lazily loaded route,
 * the build (vite.config.ts) preloads the page's chunk in that route's HTML and paints the
 * matching skeleton before any JavaScript runs.
 *
 * Plain data, no imports: vite.config.ts reads it at build time.
 */
export type SkeletonKind = 'landing' | 'catalog' | 'tool' | 'page'

export interface AppRoute {
  path: string
  /** File in src/pages, without extension. */
  page: string
  /** Placeholder shown while the page's chunk loads. */
  skeleton: SkeletonKind
}

const tool = (path: string, page: string): AppRoute => ({ path: `/tools/${path}`, page: `tools/${page}`, skeleton: 'tool' })

export const lazyRoutes: AppRoute[] = [
  { path: '/tools', page: 'ToolsPage', skeleton: 'catalog' },
  tool('json-formatter', 'JsonFormatterPage'),
  tool('xml-formatter', 'XmlFormatterPage'),
  tool('sql-formatter', 'SqlFormatterPage'),
  tool('base64', 'Base64Page'),
  tool('url-encoder', 'UrlEncoderPage'),
  tool('jwt-decoder', 'JwtDecoderPage'),
  tool('password-generator', 'PasswordGeneratorPage'),
  tool('password-strength', 'PasswordStrengthPage'),
  tool('character-counter', 'CharacterCounterPage'),
  tool('word-counter', 'WordCounterPage'),
  tool('case-converter', 'CaseConverterPage'),
  tool('percentage', 'PercentagePage'),
  tool('rule-of-three', 'RuleOfThreePage'),
  tool('uuid', 'UuidGeneratorPage'),
  tool('lorem-ipsum', 'LoremIpsumPage'),
  tool('hash-generator', 'HashGeneratorPage'),
  tool('cpf', 'CpfPage'),
  tool('cnpj', 'CnpjPage'),
  tool('css-shadow', 'CssShadowPage'),
  tool('css-gradient', 'CssGradientPage'),
  tool('css-border', 'CssBorderPage'),
  tool('text-reverser', 'TextReverserPage'),
  tool('remove-accents', 'RemoveAccentsPage'),
  tool('line-breaks', 'LineBreaksPage'),
  tool('text-splitter', 'TextSplitterPage'),
  tool('sort-lines', 'SortLinesPage'),
  tool('text-cutter', 'TextCutterPage'),
  tool('text-to-html', 'TextToHtmlPage'),
  tool('word-occurrences', 'WordOccurrencesPage'),
  tool('char-info', 'CharInfoPage'),
  tool('number-to-words', 'NumberToWordsPage'),
  tool('fancy-letters', 'FancyLettersPage'),
  tool('pis-pasep', 'PisPage'),
  tool('voter-id', 'VoterIdPage'),
  tool('renavam', 'RenavamPage'),
  tool('cnh', 'CnhPage'),
  { path: '/privacidade', page: 'PrivacyPage', skeleton: 'page' },
  { path: '/cookies', page: 'CookiesPage', skeleton: 'page' },
]

/** Shown for any other path (dist/404.html). */
export const notFoundRoute = { page: 'NotFoundPage', skeleton: 'page' } as const

/** Which skeleton a path's HTML starts with. */
export function skeletonFor(path: string | null): SkeletonKind {
  if (path === '/') return 'landing'
  return lazyRoutes.find((route) => route.path === path)?.skeleton ?? notFoundRoute.skeleton
}
