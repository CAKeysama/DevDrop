import { XMLValidator } from 'fast-xml-parser'
import { untrimPosition } from '../position'
import type { FormatResult, ValidationResult } from './json'

export type XmlIndent = 2 | 4 | '\t'

export function validateXml(input: string): ValidationResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { isValid: false, error: 'A entrada está vazia', hint: 'Cole ou digite um XML para validar.' }
  }

  const result = XMLValidator.validate(trimmed, {
    allowBooleanAttributes: true,
  })

  if (result === true) {
    return { isValid: true }
  }

  const { line, col, msg } = result.err
  const startsWithText = line === 1 && col === 1 && result.err.code === 'InvalidChar'
  return {
    isValid: false,
    ...explainXmlError(startsWithText ? 'Start tag expected.' : msg),
    ...(line > 0 ? untrimPosition(input, line, col) : {}),
  }
}

type Explanation = { error: string; hint: string }

/** The validator's messages (fast-xml-parser), from its source, rewritten in Portuguese. */
const XML_MESSAGES: Array<[RegExp, (...groups: string[]) => Explanation]> = [
  [/^Invalid space after '<'/, () => ({
    error: 'Espaço logo depois de `<`',
    hint: 'O nome da tag vem colado no `<`, como `<item>`. Se o `<` faz parte do texto, escreva `&lt;`.',
  })],
  [/^Tag '(.*)' is an invalid name/, (name) => ({
    error: `Nome de tag inválido: \`${name}\``,
    hint: 'Nomes de tag começam com letra ou `_` e não têm espaços nem símbolos. Se o `<` faz parte do texto, escreva `&lt;`.',
  })],
  [/^Attributes for '(.*)' have open quote/, (name) => ({
    error: `Aspas abertas nos atributos de \`<${name}>\``,
    hint: 'Algum valor de atributo abre aspas e não fecha. Feche com a mesma aspa usada na abertura.',
  })],
  [/^Closing tag '(.*)' doesn't have proper closing/, (name) => ({
    error: `\`</${name}\` não termina com \`>\``,
    hint: `Feche a tag assim: \`</${name}>\`.`,
  })],
  [/^Closing tag '(.*)' can't have attributes/, (name) => ({
    error: `\`</${name}>\` tem algo além do nome`,
    hint: 'A tag de fechamento leva só o nome. Atributos ficam na tag de abertura.',
  })],
  [/^Closing tag '(.*)' has not been opened/, (name) => ({
    error: `\`</${name}>\` fecha uma tag que não foi aberta`,
    hint: `Apague essa tag de fechamento ou adicione \`<${name}>\` antes dela. Confira também maiúsculas e minúsculas.`,
  })],
  [/^Expected closing tag '(.*)' \(opened in line (\d+), col \d+\) instead of closing tag '(.*)'/, (open, line, close) => ({
    error: `Esperávamos \`</${open}>\`, mas veio \`</${close}>\``,
    hint: `A tag \`<${open}>\` aberta na linha ${line} precisa ser fechada antes de \`</${close}>\`.`,
  })],
  [/^Multiple possible root nodes/, () => ({
    error: 'Mais de um elemento raiz',
    hint: 'Um XML tem um único elemento no topo. Envolva tudo em uma tag, como `<raiz>…</raiz>`.',
  })],
  [/^char '&' is not expected/, () => ({
    error: '`&` solto no texto',
    hint: 'Para escrever & dentro de um XML, use `&amp;`.',
  })],
  [/^Extra text at the end/, () => ({
    error: 'Conteúdo depois do fim do XML',
    hint: 'O elemento raiz já foi fechado. Apague o que vem depois ou coloque dentro dele.',
  })],
  [/^char '(.*)' is not expected/, (char) => ({
    error: `Caractere inesperado: \`${char}\``,
    hint: 'Confira se esse texto está dentro de uma tag.',
  })],
  [/^Start tag expected/, () => ({
    error: 'O texto não começa com uma tag',
    hint: 'Um XML começa com `<`, como `<?xml version="1.0"?>` ou `<raiz>`.',
  })],
  [/^Unclosed tag '(.*)'/, (name) => ({
    error: `A tag \`<${name}>\` não foi fechada`,
    hint: `Adicione \`</${name}>\` no ponto certo, geralmente no final.`,
  })],
  [/^Invalid '\[(.*)\]' found/, (list) => {
    const names = [...list.matchAll(/"([^"]+)"/g)].map((match) => `\`<${match[1]}>\``)
    return {
      error: names.length > 1 ? 'Tags não fechadas' : 'Tag não fechada',
      hint: `Feche ${names.join(', ')} antes do fim do texto.`,
    }
  }],
  [/^XML declaration allowed only at the start/, () => ({
    error: 'A declaração `<?xml ?>` precisa vir no início',
    hint: 'Apague tudo o que vem antes dela, ou apague a declaração repetida.',
  })],
  [/^Attribute '(.*)' has no space in starting/, (name) => ({
    error: `Falta espaço antes do atributo \`${name}\``,
    hint: 'Separe os atributos com um espaço.',
  })],
  [/^(?:Attribute '(.*)' is without value|boolean attribute '(.*)' is not allowed|attribute (.*) has no value assigned)/, (a, b, c) => {
    const name = a || b || c
    return { error: `O atributo \`${name}\` está sem valor`, hint: `Em XML todo atributo tem valor entre aspas, como \`${name}="sim"\`.` }
  }],
  [/^Attribute '(.*)' is an invalid name/, (name) => ({
    error: `Nome de atributo inválido: \`${name}\``,
    hint: 'Nomes de atributo começam com letra ou `_` e não têm espaços nem símbolos.',
  })],
  [/^Attribute '(.*)' is repeated/, (name) => ({
    error: `O atributo \`${name}\` aparece duas vezes`,
    hint: 'Cada atributo aparece uma vez só por tag. Apague a repetição.',
  })],
]

export function explainXmlError(message: string): Explanation {
  for (const [pattern, explain] of XML_MESSAGES) {
    const match = pattern.exec(message)
    if (match) return explain(...match.slice(1).map((group) => group ?? ''))
  }
  return { error: 'XML inválido', hint: 'Confira se toda tag aberta foi fechada e se os atributos estão entre aspas.' }
}

export function minifyXml(input: string): FormatResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { result: '', error: 'A entrada está vazia', hint: 'Cole ou digite um XML para minificar.' }
  }

  const validation = validateXml(trimmed)
  if (!validation.isValid) {
    const { error, hint, line, column } = validation
    return { result: '', error, hint, line, column }
  }

  // Minify while preserving CDATA blocks
  const cdataPlaceholders: string[] = []
  let processed = trimmed.replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, (match) => {
    cdataPlaceholders.push(match)
    return `___CDATA_${cdataPlaceholders.length - 1}___`
  })

  // Strip whitespaces between tags
  processed = processed
    .replace(/>\s+</g, '><')
    .replace(/\s+/g, ' ')
    .replace(/>\s+([^\s<])/g, '>$1')
    .replace(/([^\s>])\s+</g, '$1<')
    .trim()

  // Restore CDATA
  processed = processed.replace(/___CDATA_(\d+)___/g, (_, index) => cdataPlaceholders[Number(index)])

  return { result: processed }
}

export function formatXml(input: string, indent: XmlIndent = 2): FormatResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { result: '', error: 'A entrada está vazia', hint: 'Cole ou digite um XML para formatar.' }
  }

  const validation = validateXml(trimmed)
  if (!validation.isValid) {
    const { error, hint, line, column } = validation
    return { result: '', error, hint, line, column }
  }

  const indentStr = indent === '\t' ? '\t' : ' '.repeat(indent)

  // Tokenize preserving comments and CDATA
  const tokens: string[] = []
  // Matches CDATA, comments, declarations, processing instructions, tags, or text
  const regex = /(<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<!DOCTYPE[\s\S]*?>|<\/?[a-zA-Z0-9_:-]+(?:\s+[^<>]*?)?\/?>|[^<]+)/g
  let match: RegExpExecArray | null

  while ((match = regex.exec(trimmed)) !== null) {
    const token = match[0].trim()
    if (token) {
      tokens.push(token)
    }
  }

  const lines: string[] = []
  let depth = 0

  for (let i = 0; i < tokens.length; i++) {
    const token = tokens[i]

    if (token.startsWith('<?') || token.startsWith('<!DOCTYPE')) {
      // Declarations and doctype: level 0
      lines.push(token)
    } else if (token.startsWith('<!--') || token.startsWith('<![CDATA[')) {
      // Comments & CDATA: current depth
      lines.push(`${indentStr.repeat(depth)}${token}`)
    } else if (token.startsWith('</')) {
      // Closing tag: decrease depth first
      depth = Math.max(0, depth - 1)
      lines.push(`${indentStr.repeat(depth)}${token}`)
    } else if (token.startsWith('<') && (token.endsWith('/>') || token.endsWith('/ >'))) {
      // Self-closing tag: stays at current depth
      lines.push(`${indentStr.repeat(depth)}${token}`)
    } else if (token.startsWith('<')) {
      // Opening tag
      // Check if immediate next token is text and token after is the corresponding closing tag: <tag>text</tag>
      const nextToken = tokens[i + 1]
      const afterNextToken = tokens[i + 2]

      const tagNameMatch = /^<([a-zA-Z0-9_:-]+)/.exec(token)
      const tagName = tagNameMatch ? tagNameMatch[1] : ''

      if (
        nextToken &&
        !nextToken.startsWith('<') &&
        afterNextToken === `</${tagName}>`
      ) {
        // Render simple element inline
        lines.push(`${indentStr.repeat(depth)}${token}${nextToken}${afterNextToken}`)
        i += 2 // Skip next two tokens
      } else {
        lines.push(`${indentStr.repeat(depth)}${token}`)
        depth++
      }
    } else {
      // Loose text node inside an element
      lines.push(`${indentStr.repeat(depth)}${token}`)
    }
  }

  return { result: lines.join('\n') }
}

export const XML_EXAMPLE = `<?xml version="1.0" encoding="UTF-8"?>
<hub nome="DevDrop" versao="1.0">
  <!-- Ferramentas de desenvolvimento -->
  <categoria id="developer" titulo="Desenvolvimento">
    <ferramenta id="json-formatter" status="available">
      <nome>Formatador JSON</nome>
      <descricao>Formata, valida e minifica JSON.</descricao>
    </ferramenta>
    <ferramenta id="xml-formatter" status="available">
      <nome>Formatador XML</nome>
      <descricao>Formata, valida e minifica XML.</descricao>
    </ferramenta>
    <ferramenta id="sql-formatter" status="available">
      <nome>Formatador SQL</nome>
      <descricao>Formata consultas SQL com dialetos.</descricao>
    </ferramenta>
  </categoria>
  <metadados>
    <autor>DevDrop Team</autor>
    <compatibilidade>
      <navegador>Modern Browsers</navegador>
      <licenca>MIT</licenca>
    </compatibilidade>
  </metadados>
</hub>`
