/** Line and column (both from 1) of a character offset in `text`. */
export function positionAt(text: string, offset: number): { line: number; column: number } {
  const clamped = Math.min(Math.max(0, offset), text.length)
  const before = text.slice(0, clamped)
  const lastBreak = before.lastIndexOf('\n')
  return { line: before.split('\n').length, column: clamped - lastBreak }
}

/** Character offset of a line and column (both from 1) in `text`; the inverse of `positionAt`. */
export function offsetAt(text: string, line: number, column = 1): number {
  let offset = 0
  for (let current = 1; current < line; current++) {
    const next = text.indexOf('\n', offset)
    if (next === -1) return text.length
    offset = next + 1
  }
  return Math.min(offset + Math.max(0, column - 1), text.length)
}

/**
 * The engines read the trimmed input, but the person sees the field as typed. This turns a
 * position in `input.trim()` into the matching position in `input`.
 */
export function untrimPosition(input: string, line: number, column = 1): { line: number; column: number } {
  const lead = input.length - input.trimStart().length
  return positionAt(input, lead + offsetAt(input.trim(), line, column))
}
