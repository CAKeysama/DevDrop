import { diagnoseJson } from './jsonDiagnose'

/**
 * On failure, `error` says what happened (a short title) and `hint` what to do about it.
 * `line` and `column` point into the input as typed, untrimmed.
 */
export interface ValidationResult {
  isValid: boolean
  error?: string
  hint?: string
  line?: number
  column?: number
}

export interface FormatResult {
  result: string
  error?: string
  hint?: string
  line?: number
  column?: number
}

export type JsonIndent = 2 | 4 | '\t'

export function validateJson(input: string): ValidationResult {
  if (!input.trim()) {
    return { isValid: false, error: 'A entrada está vazia', hint: 'Cole ou digite um JSON para validar.' }
  }

  try {
    JSON.parse(input.trim())
    return { isValid: true }
  } catch {
    // The engine's message is in English and its position varies by browser, so the
    // explanation comes from our own reading of the text.
    const problem = diagnoseJson(input)
    if (problem) return { isValid: false, ...problem }
    return {
      isValid: false,
      error: 'JSON inválido',
      hint: 'Não conseguimos apontar o ponto exato. Confira aspas, vírgulas e se todo `{` e `[` foi fechado.',
    }
  }
}

function transform(input: string, emptyHint: string, indent: JsonIndent | undefined): FormatResult {
  if (!input.trim()) {
    return { result: '', error: 'A entrada está vazia', hint: emptyHint }
  }

  const validation = validateJson(input)
  if (!validation.isValid) {
    const { error, hint, line, column } = validation
    return { result: '', error, hint, line, column }
  }

  return { result: reindent(input.trim(), indent) }
}

const BARE = /[^\s{}[\],:"]+/y

/** Tokens of a JSON text already known to be valid: strings, punctuation and bare values. */
function tokenize(text: string): string[] {
  const tokens: string[] = []
  let i = 0
  while (i < text.length) {
    const c = text[i]
    if (c === '"') {
      let end = i + 1
      while (text[end] !== '"') end += text[end] === '\\' ? 2 : 1
      tokens.push(text.slice(i, end + 1))
      i = end + 1
    } else if ('{}[],:'.includes(c)) {
      tokens.push(c)
      i++
    } else if (/\s|\uFEFF/.test(c)) {
      i++
    } else {
      BARE.lastIndex = i
      const bare = BARE.exec(text)?.[0] ?? c
      tokens.push(bare)
      i += bare.length
    }
  }
  return tokens
}

/**
 * Rewrites only the whitespace, token by token, instead of parsing and serializing:
 * `JSON.parse` would round big numbers (12345678901234567890) and move keys that look like
 * numbers to the front. The layout matches `JSON.stringify(value, null, indent)`.
 */
function reindent(text: string, indent: JsonIndent | undefined): string {
  const tokens = tokenize(text)
  if (indent === undefined) return tokens.join('')

  const unit = indent === '\t' ? '\t' : ' '.repeat(indent)
  let depth = 0
  let out = ''
  for (let t = 0; t < tokens.length; t++) {
    const token = tokens[t]
    if (token === '{' || token === '[') {
      const closer = token === '{' ? '}' : ']'
      if (tokens[t + 1] === closer) {
        out += token + closer
        t++
      } else {
        depth++
        out += token + '\n' + unit.repeat(depth)
      }
    } else if (token === '}' || token === ']') {
      depth--
      out += '\n' + unit.repeat(depth) + token
    } else if (token === ',') {
      out += ',\n' + unit.repeat(depth)
    } else if (token === ':') {
      out += ': '
    } else {
      out += token
    }
  }
  return out
}

export function formatJson(input: string, indent: JsonIndent = 2): FormatResult {
  return transform(input, 'Cole ou digite um JSON para formatar.', indent)
}

export function minifyJson(input: string): FormatResult {
  return transform(input, 'Cole ou digite um JSON para minificar.', undefined)
}

export const JSON_EXAMPLE = `{
  "projeto": "DevDrop",
  "versao": "0.1.0",
  "ativo": true,
  "ferramentas": [
    {
      "id": "json-formatter",
      "nome": "Formatador JSON",
      "categoria": "developer",
      "tags": ["json", "formatter", "format"]
    },
    {
      "id": "xml-formatter",
      "nome": "Formatador XML",
      "categoria": "developer",
      "tags": ["xml", "formatter"]
    },
    {
      "id": "sql-formatter",
      "nome": "Formatador SQL",
      "categoria": "developer",
      "tags": ["sql", "query"]
    }
  ],
  "configuracoes": {
    "tema": "dark",
    "maxItens": 50,
    "notificacoes": null
  }
}`
