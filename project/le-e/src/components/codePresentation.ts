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
