import { describe, expect, it } from 'vitest'
import { formatJson, JSON_EXAMPLE, minifyJson, validateJson } from './json'

describe('JSON Formatter lib', () => {
  it('formats valid JSON with default 2 spaces indentation', () => {
    const raw = '{"name":"DevDrop","tags":["dev","tools"]}'
    const formatted = formatJson(raw)
    expect(formatted.error).toBeUndefined()
    expect(formatted.result).toBe(`{\n  "name": "DevDrop",\n  "tags": [\n    "dev",\n    "tools"\n  ]\n}`)
  })

  it('formats valid JSON with 4 spaces and tabs', () => {
    const raw = '{"a":1}'
    expect(formatJson(raw, 4).result).toBe(`{\n    "a": 1\n}`)
    expect(formatJson(raw, '\t').result).toBe(`{\n\t"a": 1\n}`)
  })

  it('minifies valid JSON correctly', () => {
    const raw = `{\n  "a": 1,\n  "b": [2, 3]\n}`
    const minified = minifyJson(raw)
    expect(minified.error).toBeUndefined()
    expect(minified.result).toBe('{"a":1,"b":[2,3]}')
  })

  it('validates valid JSON successfully', () => {
    const val = validateJson(JSON_EXAMPLE)
    expect(val.isValid).toBe(true)
    expect(val.error).toBeUndefined()
  })

  it('reports error on invalid JSON with line and column', () => {
    const invalid = '{\n  "name": "DevDrop",,\n}'
    const val = validateJson(invalid)
    expect(val.isValid).toBe(false)
    expect(val.error).toBeDefined()
    expect(typeof val.line).toBe('number')
  })

  it('does not format invalid JSON silently', () => {
    const invalid = '{ broken: json }'
    const formatted = formatJson(invalid)
    expect(formatted.result).toBe('')
    expect(formatted.error).toBeDefined()
  })

  it('handles empty input gracefully', () => {
    const empty = '   '
    expect(validateJson(empty).isValid).toBe(false)
    expect(formatJson(empty).error).toContain('vazia')
    expect(minifyJson(empty).error).toContain('vazia')
  })

  it('formats large JSON input without error', () => {
    const largeObj = Array.from({ length: 500 }, (_, i) => ({
      id: i,
      title: `Item de teste número ${i} com caracteres acentuados: áéíóú ç 🚀`,
      active: i % 2 === 0,
      metadata: { count: i * 10, nested: [i, i + 1] },
    }))
    const raw = JSON.stringify(largeObj)
    const formatted = formatJson(raw)
    expect(formatted.error).toBeUndefined()
    expect(formatted.result.length).toBeGreaterThan(raw.length)
    expect(JSON.parse(formatted.result)).toEqual(largeObj)
  })

  it('preserves unicode characters and escapes correctly', () => {
    const raw = '{"mensagem": "Olá mundo! 🇧🇷 café & coração"}'
    const formatted = formatJson(raw)
    expect(formatted.result).toContain('Olá mundo! 🇧🇷 café & coração')
  })

  it('keeps big numbers and key order exactly as typed', () => {
    const input = '{"2":1,"1":2,"id":12345678901234567890,"preco":1.10}'
    expect(formatJson(input).result).toBe('{\n  "2": 1,\n  "1": 2,\n  "id": 12345678901234567890,\n  "preco": 1.10\n}')
    expect(minifyJson(' [ 1 , {"a" : "x y" } ] ').result).toBe('[1,{"a":"x y"}]')
  })

  it('matches JSON.stringify layout for every indentation', () => {
    const input = '{"a":[1,{"b":null,"c":[]}],"d":{},"e":"aspas \\" e \\\\ barra","f":-0.5}'
    for (const indent of [2, 4, '\t'] as const) {
      expect(formatJson(input, indent).result).toBe(JSON.stringify(JSON.parse(input), null, indent))
    }
  })

  it.each([
    ['{\n  "a": 1,\n}', 'Vírgula sobrando antes de `}`', 2, 9],
    ['[1, 2,]', 'Vírgula sobrando antes de `]`', 1, 6],
    ['{nome: 1}', 'Chave sem aspas: `nome`', 1, 2],
    ["{'a': 1}", 'Chave entre aspas simples', 1, 2],
    ['{"a" 1}', 'Faltam os dois-pontos depois de `"a"`', 1, 6],
    ['{"a": 1 "b": 2}', 'Falta uma vírgula', 1, 9],
    ['{"a": [1}', 'Esperávamos `]`, mas veio `}`', 1, 9],
    ['{"a": 1', 'Falta fechar `{`', 1, 1],
    ['{"a": "x\n"}', 'Aspas não fechadas', 1, 7],
    ['{"a": True}', 'Use `true` em minúsculas', 1, 7],
    ['{"a": 007}', 'Número com zero à esquerda', 1, 7],
    ['{"a": \'x\'}', 'Texto entre aspas simples', 1, 7],
    ['{"a": nada}', 'Texto sem aspas: `nada`', 1, 7],
    ['{"pasta": "C:\\dados"}', 'Barra invertida inválida: `\\d`', 1, 14],
    ['// comentário\n{}', 'Comentários não são permitidos em JSON', 1, 1],
    ['{} {}', 'Conteúdo depois do fim do JSON', 1, 4],
    ['\n\n   {"a": 1,}', 'Vírgula sobrando antes de `}`', 3, 11],
  ])('explains %j in Portuguese, with its position', (input, error, line, column) => {
    const res = validateJson(input)
    expect(res.isValid).toBe(false)
    expect(res.error).toBe(error)
    expect(res.hint).toBeTruthy()
    expect([res.line, res.column]).toEqual([line, column])
  })
})
