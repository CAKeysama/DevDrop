import { positionAt } from '../position'
import type { CodecResult } from './base64'

export type UrlEncodeType = 'component' | 'full'

/**
 * Encodes a URL string or query parameter component safely.
 */
export function encodeUrl(input: string, type: UrlEncodeType = 'component'): CodecResult {
  if (!input) {
    return { result: '', error: 'A entrada está vazia', hint: 'Digite ou cole uma URL ou texto para codificar.' }
  }

  try {
    const encoded = type === 'full' ? encodeURI(input) : encodeURIComponent(input)
    return { result: encoded }
  } catch {
    // URIError: a lone half of a surrogate pair, usually an emoji cut in half when copying.
    return {
      result: '',
      error: 'O texto tem um caractere incompleto',
      hint: 'Algum emoji ou símbolo foi cortado ao meio na cópia. Apague e digite de novo esse símbolo.',
    }
  }
}

/**
 * Decodes a percent-encoded URL string safely, intercepting URIError.
 */
export function decodeUrl(input: string, decodePlusAsSpace = true): CodecResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { result: '', error: 'A entrada está vazia', hint: 'Digite ou cole uma URL codificada para decodificar.' }
  }

  try {
    const normalized = decodePlusAsSpace ? trimmed.replace(/\+/g, '%20') : trimmed
    const decoded = decodeURIComponent(normalized)
    return { result: decoded }
  } catch {
    return { result: '', ...explainBadEscape(input) }
  }
}

/** Finds the escape that `decodeURIComponent` rejected and explains it, with its position. */
function explainBadEscape(input: string): Omit<CodecResult, 'result'> {
  const incomplete = /%(?![0-9A-Fa-f]{2})/.exec(input)
  const runs = [...input.matchAll(/(?:%[0-9A-Fa-f]{2})+/g)]
  const broken = runs.find((run) => {
    try {
      decodeURIComponent(run[0])
      return false
    } catch {
      return true
    }
  })

  // Report whichever comes first in the text.
  if (incomplete && (!broken || incomplete.index < (broken.index ?? 0))) {
    const shown = input.slice(incomplete.index, incomplete.index + 3)
    return {
      error: `Sequência incompleta: \`${shown}\``,
      hint: 'Depois do `%` vêm dois dígitos hexadecimais, como `%20`. Se o `%` faz parte do texto, ele deveria estar codificado como `%25`.',
      ...positionAt(input, incomplete.index),
    }
  }
  if (broken) {
    const shown = broken[0].length > 18 ? `${broken[0].slice(0, 18)}…` : broken[0]
    return {
      error: `\`${shown}\` não forma um caractere`,
      hint: 'A sequência parece cortada ou não está em UTF-8. Letras acentuadas usam duas sequências seguidas, como `%C3%A1` para á.',
      ...positionAt(input, broken.index ?? 0),
    }
  }
  return { error: 'URL codificada inválida', hint: 'Confira as sequências que começam com `%`.' }
}

export const URL_RAW_EXAMPLE = 'https://devdrop.com.br/busca?termo=desenvolvimento ágil & categoria=ferramentas#secao-1'
export const URL_ENCODED_EXAMPLE = 'https%3A%2F%2Fdevdrop.com.br%2Fbusca%3Ftermo%3Ddesenvolvimento%20%C3%A1gil%20%26%20categoria%3Dferramentas%23secao-1'
