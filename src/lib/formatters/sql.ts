import { untrimPosition } from '../position'
import type { FormatResult } from './json'

export type SqlDialect = 'sql' | 'postgresql' | 'mysql' | 'sqlite' | 'transactsql' | 'mariadb' | 'bigquery'

export type SqlIndent = 2 | 4 | '\t'

export type SqlKeywordCase = 'upper' | 'lower' | 'preserve'

export interface SqlFormatOptions {
  dialect?: SqlDialect
  indent?: SqlIndent
  keywordCase?: SqlKeywordCase
}

export const SQL_DIALECT_OPTIONS: { id: SqlDialect; label: string }[] = [
  { id: 'sql', label: 'SQL Padrão' },
  { id: 'postgresql', label: 'PostgreSQL' },
  { id: 'mysql', label: 'MySQL' },
  { id: 'sqlite', label: 'SQLite' },
  { id: 'transactsql', label: 'T-SQL (SQL Server)' },
  { id: 'mariadb', label: 'MariaDB' },
  { id: 'bigquery', label: 'Google BigQuery' },
]

/**
 * Formats SQL queries dynamically loading `sql-formatter` on demand.
 * This guarantees the primary application bundle remains lean.
 */
export async function formatSql(input: string, options: SqlFormatOptions = {}): Promise<FormatResult> {
  const trimmed = input.trim()
  if (!trimmed) {
    return { result: '', error: 'A entrada está vazia', hint: 'Cole ou digite uma consulta SQL para formatar.' }
  }

  const formatter = await import('sql-formatter').catch(() => null)
  if (!formatter) {
    return {
      result: '',
      error: 'Não foi possível carregar o formatador',
      hint: 'Confira sua conexão e recarregue a página.',
    }
  }

  try {
    const { format } = formatter

    const formatted = format(trimmed, {
      language: options.dialect ?? 'sql',
      tabWidth: options.indent === '\t' ? 2 : (options.indent ?? 2),
      useTabs: options.indent === '\t',
      keywordCase: options.keywordCase ?? 'upper',
      linesBetweenQueries: 2,
      indentStyle: 'standard',
    })

    return { result: formatted }
  } catch (err) {
    return { result: '', ...explainSqlError(err instanceof Error ? err.message : String(err), input) }
  }
}

/**
 * sql-formatter fails with a long English message (a parser trace) whose first line is either
 * `Parse error: Unexpected "x" at line L column C.` or `Parse error at token: x at line L column C`.
 */
export function explainSqlError(message: string, input: string): Omit<FormatResult, 'result'> {
  const first = message.split('\n')[0]
  const at = /at line (\d+) column (\d+)/.exec(first)
  const position = at ? untrimPosition(input, Number(at[1]), Number(at[2])) : {}

  const unexpected = /^Parse error: Unexpected "(.*?)" at line/.exec(first)
  if (unexpected) {
    const snippet = unexpected[1].split(/\s/)[0] || unexpected[1]
    if (/^['"`]/.test(snippet)) {
      return {
        error: 'Aspas não fechadas',
        hint: `O texto que começa com ${snippet[0] === '`' ? 'crase' : 'aspas'} aqui não fecha. Feche com o mesmo caractere.`,
        ...position,
      }
    }
    return {
      error: `Trecho não reconhecido: \`${snippet}\``,
      hint: 'Confira se há um caractere a mais aqui ou se o dialeto escolhido é o do seu banco.',
      ...position,
    }
  }

  const token = /^Parse error at token: (.*?) at line/.exec(first)
  if (token) {
    if (token[1] === '«EOF»') {
      return {
        error: 'A consulta termina antes da hora',
        hint: 'Falta fechar algo: um parêntese `(`, um `CASE` sem `END` ou uma cláusula incompleta.',
        ...position,
      }
    }
    if (token[1] === ')') {
      return { error: 'Parêntese `)` sem par', hint: 'Há um `)` a mais ou faltou o `(` correspondente.', ...position }
    }
    return {
      error: `Trecho inesperado: \`${token[1]}\``,
      hint: 'Confira parênteses e vírgulas por perto, e se o dialeto escolhido é o do seu banco.',
      ...position,
    }
  }

  return {
    error: 'Não foi possível formatar o SQL',
    hint: 'Confira parênteses, aspas e se o dialeto escolhido é o do seu banco.',
    ...position,
  }
}

export function compactSql(input: string): FormatResult {
  const trimmed = input.trim()
  if (!trimmed) {
    return { result: '', error: 'A entrada está vazia', hint: 'Cole ou digite uma consulta SQL para compactar.' }
  }

  const withoutComments = trimmed
    .replace(/--.*$/gm, '')
    .replace(/\/\*[\s\S]*?\*\//g, '')

  const compacted = withoutComments.replace(/\s+/g, ' ').trim()
  return { result: compacted }
}

export const SQL_SEMANTIC_NOTICE =
  'Nota: O formatador organiza a sintaxe, palavras-chave e quebras de linha da query. Ele não executa validação semântica de esquemas, tabelas ou colunas.'

export const SQL_EXAMPLE = `SELECT
  u.id AS user_id,
  u.name AS user_name,
  u.email,
  COUNT(o.id) AS total_orders,
  SUM(o.total_amount) AS total_spent,
  MAX(o.created_at) AS last_order_date
FROM users u
INNER JOIN orders o ON o.user_id = u.id
LEFT JOIN order_items oi ON oi.order_id = o.id
WHERE u.active = 1
  AND u.status IN ('verified', 'premium')
  AND o.created_at >= '2025-01-01'
GROUP BY u.id, u.name, u.email
HAVING COUNT(o.id) > 2 AND SUM(o.total_amount) >= 150.00
ORDER BY total_spent DESC, last_order_date DESC
LIMIT 50;`
