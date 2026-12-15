<script setup lang="ts">
import { TBox, TText, TView } from '@simon_he/vue-tui'
import type { Style } from '@simon_he/vue-tui'
import { computed, ref, watch } from 'vue'

import type { EmbeddedMicro } from '../infrastructure/embeddedMicro'
import type { TerminalInputEvent } from '../application/terminalInput'
import { THEME, colors, uiStyle } from '../styles/theme'
import { LANGUAGES, type Language } from '../config/languages'
import type { ProblemSummary } from '../domain/problem'
import stripAnsi from 'strip-ansi'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { loadSourceFile } from '../infrastructure/sourceFile'
import { codeX, codeY, columnAt, expandTabs, highlight, numberColor } from './codePresentation'

const props = defineProps<{
  language: Language
  problem: ProblemSummary | null
  snippet: string
  loading: boolean
  editor: EmbeddedMicro
  x: number
  y: number
  width: number
  height: number
  focused: boolean
}>()
// Micro right-aligns its ruler based on the number of digits in the file.
const ruler = computed(() => {
  void props.editor.state.revision
  const buffer = props.editor.terminal.buffer.active
  const first = buffer.getLine(buffer.viewportY)?.translateToString(true) ?? ''
  return first.match(/^ *\d+ /)?.[0].length ?? 2
})
const inset = computed(() => Math.max(1, codeX - ruler.value))
const originX = computed(() => props.x + inset.value)
watch(
  () => [props.width, props.height, inset.value],
  () => {
    props.editor.resize(props.width - inset.value - 1, props.height - codeY - 1)
  },
  { immediate: true },
)

const palette = [
  '#000000',
  '#cd0000',
  '#00cd00',
  '#cdcd00',
  '#0000ee',
  '#cd00cd',
  '#00cdcd',
  '#e5e5e5',
  '#7f7f7f',
  '#ff0000',
  '#00ff00',
  '#ffff00',
  '#5c5cff',
  '#ff00ff',
  '#00ffff',
  '#ffffff',
]
const color = (value: number, rgb: boolean, fallback: string): string => {
  if (rgb) return `#${value.toString(16).padStart(6, '0')}`
  if (value < 16) return palette[value] ?? fallback
  if (value >= 232) {
    const gray = (8 + (value - 232) * 10).toString(16).padStart(2, '0')
    return `#${gray}${gray}${gray}`
  }
  const levels = [0, 95, 135, 175, 215, 255]
  const index = value - 16
  return `#${[Math.floor(index / 36), Math.floor(index / 6) % 6, index % 6]
    .map((n) => (levels[n] ?? 0).toString(16).padStart(2, '0'))
    .join('')}`
}
const runs = computed(() => {
  void props.editor.state.revision
  const terminal = props.editor.terminal
  const buffer = terminal.buffer.active
  const output: { x: number; y: number; text: string; width: number; style: Style }[] = []
  for (let y = 0; y < terminal.rows; y++) {
    const line = buffer.getLine(buffer.viewportY + y)
    const raw = line?.translateToString(true) ?? ''
    const numbered = /^ *\d+ /.test(raw)
    const spans = numbered ? highlight(raw.slice(ruler.value), props.language, props.width) : []
    let token = 0
    let previous: (typeof output)[number] | undefined
    let previousStyle = ''
    for (let x = 0; x < Math.min(terminal.cols, props.width - inset.value - 1); x++) {
      const cell = line?.getCell(x)
      if (!cell || cell.getWidth() === 0) continue
      const cursor =
        props.focused &&
        props.editor.state.active &&
        props.editor.state.cursorVisible &&
        x === buffer.cursorX &&
        buffer.baseY + buffer.cursorY === buffer.viewportY + y
      const offset = x - ruler.value
      while (token + 1 < spans.length && spans[token + 1]!.x <= offset) token++
      const bg = cell.isBgDefault()
        ? colors.base
        : color(cell.getBgColor(), cell.isBgRGB(), colors.base)
      const style: Style = {
        fg: numbered
          ? offset < 0
            ? numberColor
            : (spans[token]?.fg ?? colors.text)
          : cell.isFgDefault()
            ? colors.text
            : color(cell.getFgColor(), cell.isFgRGB(), colors.text),
        bg: bg === '#282828' || bg === '#323232' ? colors.base : bg,
        bold: !!cell.isBold(),
        italic: !!cell.isItalic(),
        dim: !!cell.isDim(),
        underline: !!cell.isUnderline(),
        inverse: !!cell.isInverse() !== cursor,
      }
      const key = JSON.stringify(style)
      const text = cell.isInvisible() ? ' '.repeat(cell.getWidth()) : cell.getChars() || ' '
      if (previous && previousStyle === key) {
        previous.text += text
        previous.width += cell.getWidth()
      } else {
        previous = { x, y, text, width: cell.getWidth(), style }
        output.push(previous)
        previousStyle = key
      }
    }
  }
  return output
})
const popup = computed(() => {
  void props.editor.state.revision
  const state = props.editor.state,
    terminal = props.editor.terminal
  if (
    props.width < 12 ||
    !props.focused ||
    !state.active ||
    state.saving ||
    !state.completionItems.length
  )
    return null
  const count = Math.max(1, Math.min(6, state.completionItems.length, terminal.rows - 4))
  const w = Math.min(
    terminal.cols,
    Math.max(18, ...state.completionItems.map((word) => word.length + 4)),
  )
  const h = count + 2,
    cursor = terminal.buffer.active
  const x = Math.max(0, Math.min(terminal.cols - w, cursor.cursorX - state.completionPrefix.length))
  const y =
    cursor.cursorY + h + 1 <= terminal.rows - 2
      ? cursor.cursorY + 1
      : Math.max(0, cursor.cursorY - h)
  const start = Math.max(0, state.completionIndex - count + 1)
  return { x, y, w, h, start, items: state.completionItems.slice(start, start + count) }
})
defineExpose({
  originX,
  positionAt(x: number, y: number) {
    const rows = source.value.split('\n')
    const index = Math.min(rows.length - 1, Math.max(0, y - props.y - codeY))
    return {
      line: index + 1,
      column: columnAt(rows[index] ?? '', Math.max(0, x - props.x - codeX)),
    }
  },
  handleCompletionPointer(event: TerminalInputEvent): boolean {
    const menu = popup.value
    if (!menu || !('cellX' in event)) return false
    const x = event.cellX - originX.value - menu.x,
      y = event.cellY - props.y - codeY - menu.y
    if (x < 0 || x >= menu.w || y < 0 || y >= menu.h) return false
    if (event.type === 'wheel')
      props.editor.selectCompletion(props.editor.state.completionIndex + Math.sign(event.deltaY))
    else if (y > 0 && y < menu.h - 1) {
      const index = menu.start + y - 1
      if (event.type === 'pointermove' || event.type === 'pointerdown')
        props.editor.selectCompletion(index)
      if (event.type === 'click') props.editor.acceptCompletion(index)
    }
    return true
  },
})

const languageInfo = computed(() => LANGUAGES.find((item) => item.value === props.language)!)
const filename = computed(() => {
  const p = props.problem
  return p
    ? [p.frontendId ?? p.id, p.slug].filter(Boolean).join('.') + languageInfo.value.extension
    : '代码'
})
const saved = ref<{ name: string; text: string } | null>(null)
const file = computed(() =>
  props.editor.state.active
    ? (props.editor.state.path.split('/').at(-1) ?? filename.value)
    : (saved.value?.name ?? filename.value),
)
let lastOpened: { key: string; path: string } | undefined
watch(
  [filename, () => props.editor.state.active],
  async ([key, active], _, onCleanup) => {
    if (active) {
      lastOpened = { key, path: props.editor.state.path }
      return
    }
    saved.value = null
    if (!props.problem) return
    const path =
      lastOpened?.key === key
        ? lastOpened.path
        : /^\d+\.[a-z0-9-]+\.(js|java|py|cpp)$/.test(key)
          ? join(homedir(), '.leetcode', 'code', key)
          : null
    if (!path) return
    let cancelled = false
    onCleanup(() => {
      cancelled = true
    })
    const local = await loadSourceFile(path, props.language).catch(() => null)
    if (!cancelled && local?.text !== undefined)
      saved.value = { name: path.split('/').at(-1) ?? key, text: local.text }
  },
  { immediate: true },
)
const source = computed(() => stripAnsi(saved.value?.text ?? props.snippet).replace(/\r/g, ''))
const lines = computed(() => {
  if (!source.value || props.editor.state.active) return []
  return source.value
    .split('\n')
    .slice(0, Math.max(1, props.height - codeY - 2))
    .map((line) => highlight(expandTabs(line), props.language, props.width - codeX - 1))
})
</script>

<template>
  <TBox
    :x="x"
    :y="y"
    :w="width"
    :h="height"
    :border="false"
    :padding="0"
    :z-index="0"
    :style="uiStyle.base"
  >
    <TText :x="0" :y="0" :value="'─'.repeat(width)" :style="uiStyle.active" />
    <TText
      :x="2"
      :y="1"
      :value="{ javascript: 'JS', python3: 'PY', java: 'JV', cpp: 'C++' }[language]"
      :style="{ bg: colors.base, fg: colors.gold, bold: true }"
    />
    <TText
      v-if="width > 9"
      :x="6"
      :y="1"
      :w="Math.max(1, width - 25)"
      :value="file"
      :style="uiStyle.base"
    />
    <TText
      v-if="width > 24"
      :x="width - 17"
      :y="1"
      :w="16"
      :value="languageInfo.label + '  ⌄'"
      :style="{ bg: colors.base, fg: colors.muted }"
    />
    <TText :x="1" :y="2" :value="'─'.repeat(width - 1)" :style="uiStyle.line" />
    <TView
      v-if="editor.state.active"
      :x="inset"
      :y="codeY"
      :w="Math.max(1, width - inset - 1)"
      :h="height - codeY - 1"
    >
      <TText
        v-for="(run, index) in runs"
        :key="index"
        :x="run.x"
        :y="run.y"
        :w="run.width"
        :h="1"
        :value="run.text"
        :style="run.style"
        :wrap="false"
      />
      <TBox
        v-if="popup"
        :x="popup.x"
        :y="popup.y"
        :w="popup.w"
        :h="popup.h"
        :z-index="20"
        border
        :padding="0"
        :style="{ fg: 'gray', bg: '#202630' }"
      >
        <TText
          v-for="(word, index) in popup.items"
          :key="word"
          :x="0"
          :y="index"
          :w="popup.w - 2"
          :h="1"
          :value="
            `${popup.start + index === editor.state.completionIndex ? '›' : ' '} ${word}`.padEnd(
              popup.w - 2,
            )
          "
          :style="
            popup.start + index === editor.state.completionIndex
              ? THEME.selected
              : { fg: 'whiteBright', bg: '#202630' }
          "
        />
      </TBox>
    </TView>
    <template v-else>
      <template v-for="(tokens, i) in lines" :key="i">
        <TText
          :x="1"
          :y="i + codeY"
          :value="String(i + 1).padStart(4)"
          :style="{ fg: numberColor, bg: colors.base }"
        />
        <TText
          v-for="token in tokens"
          :key="token.x"
          :x="codeX + token.x"
          :w="Math.max(1, width - codeX - token.x - 1)"
          :h="1"
          :wrap="false"
          :y="i + codeY"
          :value="token.text"
          :style="{ fg: token.fg, bg: colors.base }"
        />
      </template>
      <TText
        v-if="!lines.length"
        :x="2"
        :y="4"
        :w="Math.max(1, width - 4)"
        :value="
          loading ? '正在准备题目…' : problem ? '点击或按 e 编辑代码' : '选择题目后查看代码模板'
        "
        :style="{ fg: colors.muted, bg: colors.base }"
      />
    </template>
    <TText
      :x="2"
      :y="height - 1"
      :w="Math.max(1, width - (width > 44 ? 19 : 4))"
      :value="
        editor.state.active
          ? '编辑中  ·  Ctrl+S 保存'
          : problem
            ? (saved ? '本地代码' : '模板预览') + '  ·  点击或按 e 编辑'
            : '按 g 切换语言'
      "
      :style="{ fg: colors.muted, bg: colors.base }"
    />
    <TText
      v-if="width > 44"
      :x="width - 16"
      :y="height - 1"
      value="UTF-8   Micro"
      :style="{ fg: colors.muted, bg: colors.base }"
    />
  </TBox>
</template>
