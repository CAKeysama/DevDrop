import { positionAt } from '../position'

/** What went wrong (`error`, a short title), how to fix it (`hint`) and where. */
export interface JsonProblem {
  error: string
  hint: string
  line: number
  column: number
}

interface Open {
  char: '{' | '['
  offset: number
}

class Stop {
  constructor(
    readonly error: string,
    readonly hint: string,
    readonly offset: number,
  ) {}
}

const BARE_WORDS: Record<string, { error: string; hint: string }> = {
  True: { error: 'Use `true` em minúsculas', hint: 'Em JSON, os valores lógicos são `true` e `false`, sempre em minúsculas.' },
  False: { error: 'Use `false` em minúsculas', hint: 'Em JSON, os valores lógicos são `true` e `false`, sempre em minúsculas.' },
  TRUE: { error: 'Use `true` em minúsculas', hint: 'Em JSON, os valores lógicos são `true` e `false`, sempre em minúsculas.' },
  FALSE: { error: 'Use `false` em minúsculas', hint: 'Em JSON, os valores lógicos são `true` e `false`, sempre em minúsculas.' },
  None: { error: '`None` não existe em JSON', hint: 'Para um valor vazio, use `null`.' },
  NULL: { error: 'Use `null` em minúsculas', hint: 'Em JSON, o valor vazio é `null`, sempre em minúsculas.' },
  Null: { error: 'Use `null` em minúsculas', hint: 'Em JSON, o valor vazio é `null`, sempre em minúsculas.' },
  undefined: { error: '`undefined` não existe em JSON', hint: 'Use `null` ou remova a chave.' },
  NaN: { error: '`NaN` não existe em JSON', hint: 'Use `null` ou um número.' },
  Infinity: { error: '`Infinity` não existe em JSON', hint: 'Use `null`, um número ou coloque o valor entre aspas.' },
}

const describe = (char: string) => (char === ' ' ? 'espaço' : `\`${char}\``)

/**
 * Finds the first syntax problem in a JSON text and explains it in Portuguese, with its
 * position in `text` as typed. Call it only after `JSON.parse` failed: it follows the same
 * grammar, but the browser stays the judge of what is valid. Returns null if it finds nothing.
 */
export function diagnoseJson(text: string): JsonProblem | null {
  let i = 0
  const stack: Open[] = []
  /** Offset of the last comma between items, to point at it when it turns out to be trailing. */
  let lastComma = 0
  const where = (offset: number) => positionAt(text, offset)

  const isSpace = (c: string) => c === ' ' || c === '\t' || c === '\n' || c === '\r' || c === '﻿'

  function skipSpace() {
    while (i < text.length) {
      const c = text[i]
      if (isSpace(c)) {
        i++
      } else if (c === '/' && (text[i + 1] === '/' || text[i + 1] === '*')) {
        throw new Stop('Comentários não são permitidos em JSON', 'Apague o comentário: JSON não aceita `//` nem `/* */`.', i)
      } else {
        return
      }
    }
  }

  function endOfInput(): never {
    const open = stack[stack.length - 1]
    if (open) {
      const closer = open.char === '{' ? '}' : ']'
      throw new Stop(
        `Falta fechar ${describe(open.char)}`,
        `O ${describe(open.char)} desta linha nunca é fechado. Adicione ${describe(closer)} no ponto certo, geralmente no final.`,
        open.offset,
      )
    }
    throw new Stop('O JSON termina antes da hora', 'Falta um valor no final. Confira se o texto foi colado inteiro.', text.length)
  }

  function word(): string {
    const match = /^[A-Za-z_$][\w$]*/.exec(text.slice(i))
    return match ? match[0] : ''
  }

  function parseString(): void {
    const start = i
    i++ // opening quote
    while (i < text.length) {
      const c = text[i]
      if (c === '"') {
        i++
        return
      }
      if (c === '\\') {
        const next = text[i + 1]
        if (next === 'u') {
          if (!/^[0-9a-fA-F]{4}$/.test(text.slice(i + 2, i + 6))) {
            throw new Stop('Escape `\\u` incompleto', 'Depois de `\\u` vêm 4 dígitos hexadecimais, como `\\u00e1` para á.', i)
          }
          i += 6
          continue
        }
        if (next !== undefined && '"\\/bfnrt'.includes(next)) {
          i += 2
          continue
        }
        throw new Stop(
          `Barra invertida inválida: \`\\${next ?? ''}\``,
          'Dentro de textos, a `\\` começa um escape. Para escrever a própria barra, use `\\\\` (comum em caminhos do Windows).',
          i,
        )
      }
      if (c === '\n' || c === '\r') {
        throw new Stop(
          'Aspas não fechadas',
          `O texto aberto na linha ${where(start).line} não fecha as aspas antes da quebra de linha. Feche com \`"\` ou, se a quebra faz parte do texto, use \`\\n\`.`,
          start,
        )
      }
      if (c === '\t') {
        throw new Stop('Tabulação dentro de um texto', 'JSON não aceita a tecla Tab dentro de aspas. Troque por `\\t` ou por espaços.', i)
      }
      if (c < ' ') {
        throw new Stop('Caractere invisível dentro de um texto', 'Apague esse caractere de controle ou escreva como `\\uXXXX`.', i)
      }
      i++
    }
    throw new Stop('Aspas não fechadas', 'Este texto abre aspas e não fecha. Adicione `"` no final dele.', start)
  }

  function parseNumber(): void {
    const start = i
    if (text[i] === '-') i++
    if (text[i] === '0' && /[0-9]/.test(text[i + 1] ?? '')) {
      throw new Stop(
        'Número com zero à esquerda',
        'JSON não aceita zeros à esquerda, como `007`. Use `7` ou, se for um código, coloque entre aspas: `"007"`.',
        start,
      )
    }
    if (!/[0-9]/.test(text[i] ?? '')) {
      throw new Stop('Número incompleto', 'Depois do `-` precisa vir um número.', start)
    }
    while (/[0-9]/.test(text[i] ?? '')) i++
    if (text[i] === '.') {
      i++
      if (!/[0-9]/.test(text[i] ?? '')) {
        throw new Stop('Número incompleto', 'Depois do ponto decimal precisa vir pelo menos um dígito, como `1.0`.', start)
      }
      while (/[0-9]/.test(text[i] ?? '')) i++
    }
    if (text[i] === 'e' || text[i] === 'E') {
      i++
      if (text[i] === '+' || text[i] === '-') i++
      if (!/[0-9]/.test(text[i] ?? '')) {
        throw new Stop('Número incompleto', 'O expoente (`e`) precisa de dígitos depois, como `1e10`.', start)
      }
      while (/[0-9]/.test(text[i] ?? '')) i++
    }
  }

  function parseValue(): void {
    skipSpace()
    if (i >= text.length) endOfInput()
    const c = text[i]

    if (c === '{') return parseObject()
    if (c === '[') return parseArray()
    if (c === '"') return parseString()
    if (c === '-' || (c >= '0' && c <= '9')) return parseNumber()
    if (c === "'") {
      throw new Stop('Texto entre aspas simples', 'Em JSON, textos usam aspas duplas: troque `\'assim\'` por `"assim"`.', i)
    }
    if (c === '+') {
      throw new Stop('Sinal de `+` antes do número', 'JSON não aceita `+` antes de números. Apague o sinal.', i)
    }
    if (c === '.') {
      throw new Stop('Número começando com ponto', 'Escreva o zero antes do ponto: `0.5` em vez de `.5`.', i)
    }

    const bare = word()
    if (bare === 'true' || bare === 'false' || bare === 'null') {
      i += bare.length
      return
    }
    if (bare) {
      const known = BARE_WORDS[bare]
      if (known) throw new Stop(known.error, known.hint, i)
      throw new Stop(
        `Texto sem aspas: \`${bare}\``,
        'Textos precisam estar entre aspas duplas. Sem aspas, só números, `true`, `false` e `null`.',
        i,
      )
    }
    if (c === ',') {
      throw new Stop('Vírgula no lugar de um valor', 'Há uma vírgula a mais ou um valor faltando antes dela.', i)
    }
    if (c === '}' || c === ']') {
      throw new Stop(`Falta um valor antes de ${describe(c)}`, 'Escreva o valor ou apague o que sobrou antes dele (como `:` ou `,`).', i)
    }
    throw new Stop(`Caractere inesperado: ${describe(c)}`, 'Esse caractere não pode estar aqui. Confira se ele faz parte de um texto que ficou sem aspas.', i)
  }

  function expectAfterItem(closer: '}' | ']', open: Open): 'next' | 'end' {
    skipSpace()
    if (i >= text.length) endOfInput()
    const c = text[i]
    if (c === ',') return 'next'
    if (c === closer) return 'end'
    if (c === '}' || c === ']') {
      throw new Stop(
        `Esperávamos ${describe(closer)}, mas veio ${describe(c)}`,
        `O ${describe(open.char)} aberto na linha ${where(open.offset).line} precisa ser fechado com ${describe(closer)}.`,
        i,
      )
    }
    if (c === ':' && closer === ']') {
      throw new Stop('Dois-pontos dentro de uma lista', 'Pares `"chave": valor` ficam entre `{ }`, não entre `[ ]`.', i)
    }
    throw new Stop('Falta uma vírgula', 'Separe os itens com vírgula. Ela faltou logo antes deste ponto.', i)
  }

  function parseObject(): void {
    const open: Open = { char: '{', offset: i }
    stack.push(open)
    i++
    skipSpace()
    if (text[i] === '}') {
      i++
      stack.pop()
      return
    }

    for (;;) {
      skipSpace()
      if (i >= text.length) endOfInput()
      const c = text[i]
      if (c === '}') {
        // Only reachable right after a comma.
        throw new Stop('Vírgula sobrando antes de `}`', 'Apague a vírgula depois do último item: JSON não aceita vírgula no final.', lastComma)
      }
      if (c === "'") {
        throw new Stop('Chave entre aspas simples', 'Em JSON, as chaves usam aspas duplas: troque `\'nome\'` por `"nome"`.', i)
      }
      if (c !== '"') {
        const bare = word()
        if (bare) {
          throw new Stop(`Chave sem aspas: \`${bare}\``, `Coloque a chave entre aspas duplas: \`"${bare}"\`.`, i)
        }
        throw new Stop(`Caractere inesperado: ${describe(c)}`, 'Aqui deveria começar uma chave entre aspas duplas, como `"nome"`.', i)
      }
      const keyStart = i
      parseString()
      skipSpace()
      if (i >= text.length) endOfInput()
      if (text[i] !== ':') {
        const key = text.slice(keyStart, i).trim()
        throw new Stop(`Faltam os dois-pontos depois de \`${key}\``, `Separe a chave do valor com \`:\`, como em \`${key}: "valor"\`.`, i)
      }
      i++
      parseValue()
      if (expectAfterItem('}', open) === 'end') {
        i++
        stack.pop()
        return
      }
      lastComma = i
      i++
    }
  }

  function parseArray(): void {
    const open: Open = { char: '[', offset: i }
    stack.push(open)
    i++
    skipSpace()
    if (text[i] === ']') {
      i++
      stack.pop()
      return
    }

    for (;;) {
      skipSpace()
      if (text[i] === ']') {
        throw new Stop('Vírgula sobrando antes de `]`', 'Apague a vírgula depois do último item: JSON não aceita vírgula no final.', lastComma)
      }
      parseValue()
      if (expectAfterItem(']', open) === 'end') {
        i++
        stack.pop()
        return
      }
      lastComma = i
      i++
    }
  }

  try {
    parseValue()
    skipSpace()
    if (i < text.length) {
      const extra = text[i]
      throw new Stop(
        'Conteúdo depois do fim do JSON',
        extra === ',' || extra === '{' || extra === '['
          ? 'Parece haver mais de um JSON colado. Envolva todos em `[ ]`, separados por vírgula, ou apague o que sobrou.'
          : 'O JSON já tinha terminado antes deste ponto. Apague o que vem depois.',
        i,
      )
    }
    return null
  } catch (stop) {
    if (!(stop instanceof Stop)) throw stop
    return { error: stop.error, hint: stop.hint, ...where(stop.offset) }
  }
}
