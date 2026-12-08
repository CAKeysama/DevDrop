/**
 * Robust UTF-8 Base64 encoding and decoding with full Unicode support.
 */

import { positionAt } from '../position'

/** On failure, `error` says what happened (a short title) and `hint` what to do about it. */
export interface CodecResult {
  result: string
  error?: string
  hint?: string
  line?: number
  column?: number
}

/**
 * Encodes a UTF-8 string to Base64 safely without breaking on multi-byte characters.
 */
export function encodeBase64(input: string): CodecResult {
  if (!input) {
    return { result: '', error: 'A entrada está vazia', hint: 'Digite ou cole um texto para codificar.' }
  }

  try {
    const encoder = new TextEncoder()
    const bytes = encoder.encode(input)
    let binary = ''
    const len = bytes.byteLength
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i])
    }
    return { result: btoa(binary) }
  } catch {
    return {
      result: '',
      error: 'Não foi possível codificar este texto',
      hint: 'Ele pode ter um emoji ou símbolo cortado ao meio na cópia. Apague e digite de novo o último símbolo.',
    }
  }
}

/**
 * Decodes a Base64 string back to UTF-8 text. Validates syntax and padding.
 */
export function decodeBase64(input: string): CodecResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { result: '', error: 'A entrada está vazia', hint: 'Digite ou cole um Base64 para decodificar.' }
  }

  // Basic regex check for Base64 (standard and URL-safe)
  // Allows valid base64 chars + padding
  const sanitized = trimmed.replace(/\s+/g, '')
  const base64Regex = /^[A-Za-z0-9+/_-]+={0,2}$/
  if (!base64Regex.test(sanitized)) {
    return { result: '', ...explainInvalidBase64(input) }
  }

  try {
    // Normalise url-safe base64
    let normalized = sanitized.replace(/-/g, '+').replace(/_/g, '/')
    while (normalized.length % 4 !== 0) {
      normalized += '='
    }

    const binary = atob(normalized)
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i)
    }

    const decoder = new TextDecoder('utf-8', { fatal: true })
    const decoded = decoder.decode(bytes)
    return { result: decoded }
  } catch (err) {
    if (err instanceof TypeError) {
      // TextDecoder with `fatal`: the bytes are not UTF-8 text.
      return {
        result: '',
        error: 'Isso não decodifica para texto',
        hint: 'O conteúdo parece binário (uma imagem, um arquivo compactado…) ou não está em UTF-8, então não dá para mostrar como texto.',
      }
    }
    return {
      result: '',
      error: 'Base64 incompleto',
      hint: 'Parece faltar um pedaço no final. Confira se o texto foi copiado inteiro.',
    }
  }
}

/** Points at the first character that cannot be in Base64, in the input as typed. */
function explainInvalidBase64(input: string): Omit<CodecResult, 'result'> {
  const body = input.trimEnd().replace(/=+$/, '')
  const offset = body.search(/[^A-Za-z0-9+/_\-\s]/)
  if (offset === -1) {
    return { error: 'Base64 inválido', hint: 'Confira se o texto foi copiado inteiro e sem nada a mais.' }
  }
  const char = body[offset]
  if (char === '=') {
    return {
      error: '`=` no meio do Base64',
      hint: 'O `=` só aparece no final, como preenchimento. Talvez sejam dois Base64 colados juntos: decodifique um de cada vez.',
      ...positionAt(input, offset),
    }
  }
  return {
    error: `Caractere que não existe em Base64: \`${char}\``,
    hint: 'Base64 só tem letras sem acento, números, `+` `/` (ou `-` `_`) e `=` no final. Apague esse caractere ou confira se colou o texto certo.',
    ...positionAt(input, offset),
  }
}

export const BASE64_TEXT_EXAMPLE = 'DevDrop: Utilitários online para desenvolvedores modernos! 🚀 🇧🇷'
export const BASE64_ENCODED_EXAMPLE = 'RGV2RHJvcDogVXRpbGl0w6FyaW9zIG9ubGluZSBwYXJhIGRlc2Vudm9sdmVkb3JlcyBtb2Rlcm5vcyEg8J+agCDwn4en8J+Htw=='
