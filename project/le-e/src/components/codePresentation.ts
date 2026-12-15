import stringWidth from 'string-width'
import type { Language } from '../config/languages'
import { colors } from '../styles/theme'

export const codeX = 6
export const codeY = 4
export const numberColor = '#64758a'

// Both the template and the live editor use terminal cells for hit testing and color spans.
export function columnAt(line: string, offset: number): number {
  let x = 0,
    column = 1
  for (const char of line) {
    x += char === '\t' ? 4 - (x % 4) : stringWidth(char)
    if (x > offset) break
    column++
  }
  return column
}
export function expandTabs(line: string): string {
  let width = 0
  return line
    .split('\t')
    .map((part, index) => {
      const spaces = index === 0 ? '' : ' '.repeat(4 - (width % 4))
      width += spaces.length + stringWidth(part)
      return spaces + part
    })
    .join('')
}
const keywords =
  /^(?:function|const|let|var|class|def|public|private|return|if|else|for|in|of|while|break|continue|int|void|new|static|self|this|pass|true|false|null|None|True|False)$/
export function highlight(line: string, language: Language, width: number) {
  const spans: { x: number; text: string; fg: string }[] = []
  let x = 0
  const pattern =
    language === 'python3'
      ? /#.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\w+|\s+|./gu
      : /\/\/.*|\/\*.*|^\s*\*.*|"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\w+|\s+|./gu
  for (const match of line.matchAll(pattern)) {
    if (x >= width) break
    const text = match[0]
    const fg = keywords.test(text)
      ? '#c79df5'
      : /^(?:#|\/\/|\/\*|\s*\*)/.test(text)
        ? colors.muted
        : /^\w/.test(text) && line[match.index + text.length] === '('
          ? colors.blue
          : /^['"\d]/.test(text)
            ? colors.gold
            : colors.text
    if (text.trim()) spans.push({ x, text, fg })
    x += stringWidth(text)
  }
  return spans
}

// A tab spans four cells in Micro. Prefer the file's existing two-space style
// when present, ignoring the single space before a documentation comment.
export function indentStep(source: string, language: Language) {
  const indents = source.split('\n', 200).map((line) => line.match(/^[ \t]+(?=\S)/)?.[0] ?? '')
  if (
    indents.some(
      (indent) => indent.length >= 2 && indent.length % 4 === 2 && !indent.includes('\t'),
    )
  )
    return 2
  if (indents.some((indent) => indent.includes('\t') || indent.length >= 4)) return 4
  return language === 'javascript' ? 2 : 4
}

export function indentGuides(lines: string[], step: number, width: number) {
  const depths = lines.map((line) =>
    line.trim() ? Math.floor((line.length - line.trimStart().length) / step) : null,
  )
  // Carry a guide through empty lines only when the same level continues below.
  let next = 0
  for (let i = depths.length - 1; i >= 0; i--) {
    if (depths[i] === null) depths[i] = next
    else next = depths[i] ?? 0
  }
  let prior = 0
  return depths.map((depth, i) => {
    if (lines[i]?.trim()) prior = depth ?? 0
    const count = Math.min(prior, depth ?? 0, Math.max(0, Math.ceil(width / step)))
    return Array.from({ length: count }, (_, index) => index * step)
  })
}
