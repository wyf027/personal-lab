<script setup lang="ts">
import { TBox, TText } from '@simon_he/vue-tui'
import stringWidth from 'string-width'
import { computed, watch } from 'vue'

import type { LogEntry } from '../application/logBuffer'
import type { ParsedTestResult } from '../domain/operation'
import { THEME, colors, uiStyle } from '../styles/theme'

const props = defineProps<{
  tab: 'cases' | 'result' | 'logs'
  examples: string
  running: boolean
  logs: LogEntry[]
  testResult: ParsedTestResult | null
  x: number
  y: number
  width: number
  height: number
  focused: boolean
  scroll: number
}>()

const emit = defineEmits<{ updateScroll: [value: number] }>()
const rows = computed(() => Math.max(1, props.height - 3))
const scrollFromTop = computed(() => props.tab !== 'logs')
watch(
  () => props.testResult,
  () => emit('updateScroll', 0),
)
const styleFor = (entry: LogEntry) => {
  if (entry.level === 'error') return THEME.error
  if (entry.level === 'warn') return THEME.warning
  if (entry.level === 'debug') return THEME.muted
  return THEME.normal
}
const lineFor = (entry: LogEntry): string => {
  const time = new Date(entry.timestamp).toLocaleTimeString('en-GB', { hour12: false })
  return `${time} ${entry.source ?? 'app'} ${entry.message}`
}

const displayRows = computed(() => {
  const output: { text: string; style: { fg: string; bold?: boolean } }[] = []
  const append = (text: string, style: { fg: string; bold?: boolean }) => {
    const width = Math.max(1, props.width - 4)
    for (const line of text.split('\n')) {
      let part = ''
      let cells = 0
      for (const character of line) {
        const size = stringWidth(character)
        if (cells + size > width && part) {
          output.push({ text: part, style })
          part = ''
          cells = 0
        }
        part += character
        cells += size
      }
      output.push({ text: part, style })
    }
  }
  const result = props.testResult
  if (props.tab === 'cases') {
    append(props.examples ? '示例输入' : '当前题目暂无示例输入', THEME.muted)
    if (props.examples) append(props.examples, THEME.normal)
    return output
  }
  if (props.tab === 'result' && result?.outcome !== 'failed') {
    append(
      props.running ? '正在运行…' : (result?.message ?? '按 F3 运行当前代码'),
      result?.outcome === 'passed' ? THEME.success : THEME.muted,
    )
    return output
  }
  if (props.tab === 'result' && result?.outcome === 'failed') {
    append(`✗ ${result.message}`, THEME.error)
    const fields = result.failedCase
    if (!fields && result.details) append(result.details, THEME.error)
    const lines = (value: string) => value.trimEnd().split('\n')
    const inputs = fields?.input === undefined ? [] : lines(fields.input)
    const actual = fields?.actual === undefined ? [] : lines(fields.actual)
    const expected = fields?.expected === undefined ? [] : lines(fields.expected)
    // CLI emits one answer per case; input rows can be multiple parameters per case.
    // Only group complete JSON rows with matching counts; ambiguous/truncated output stays intact.
    const completeJson = (value: string) => {
      try {
        JSON.parse(value)
        return true
      } catch {
        return false
      }
    }
    const grouped =
      !result.truncated &&
      actual.length > 0 &&
      actual.length === expected.length &&
      inputs.length >= actual.length &&
      inputs.length % actual.length === 0 &&
      [...inputs, ...actual, ...expected].every(completeJson)
    if (grouped) {
      const parameterCount = inputs.length / actual.length
      actual.forEach((value, index) => {
        if (index > 0) append('', THEME.normal)
        append(`┌ 用例 ${index + 1}`, THEME.title)
        const parameters = inputs.slice(index * parameterCount, (index + 1) * parameterCount)
        parameters.forEach((parameter, parameterIndex) =>
          append(
            `│ 输入${parameterCount > 1 ? ` ${parameterIndex + 1}` : ''}: ${parameter}`,
            THEME.warning,
          ),
        )
        const mismatch = value.trim() !== expected[index]?.trim()
        append(`│ 实际输出: ${value}`, mismatch ? THEME.error : THEME.muted)
        append(`└ 期望输出: ${expected[index]}`, mismatch ? THEME.success : THEME.muted)
      })
      return output
    }
    if (fields?.input !== undefined) {
      append('┌ 输入', THEME.title)
      for (const line of lines(fields.input)) append(`│ ${line}`, THEME.warning)
    }
    if (fields?.actual !== undefined) {
      append('├ 实际输出', THEME.title)
      actual.forEach((line, index) => {
        const mismatch = fields.expected !== undefined && line !== expected[index]
        append(`${mismatch ? '✗' : '│'} ${line}`, mismatch ? THEME.error : THEME.muted)
      })
    }
    if (fields?.expected !== undefined) {
      append('├ 期望输出', THEME.title)
      expected.forEach((line, index) => {
        const mismatch = fields.actual !== undefined && line !== actual[index]
        append(`${mismatch ? '→' : '│'} ${line}`, mismatch ? THEME.success : THEME.muted)
      })
    }
    if (result.truncated) append('结果已截断，以下内容可能不完整。', THEME.warning)
    return output
  }
  for (const entry of props.logs) append(lineFor(entry), styleFor(entry))
  return output
})
const start = computed(() => {
  const maximum = Math.max(0, displayRows.value.length - rows.value)
  return scrollFromTop.value
    ? Math.min(maximum, Math.max(0, props.scroll))
    : Math.max(0, maximum - Math.max(0, props.scroll))
})
const visible = computed(() => displayRows.value.slice(start.value, start.value + rows.value))
watch([() => props.scroll, () => displayRows.value.length, rows], () => {
  const bounded = Math.min(
    Math.max(0, props.scroll),
    Math.max(0, displayRows.value.length - rows.value),
  )
  if (bounded !== props.scroll) emit('updateScroll', bounded)
})

const tabs = [
  ['cases', '测试用例'],
  ['result', '运行结果'],
  ['logs', '日志'],
] as const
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
    :style="uiStyle.panel"
  >
    <TText
      :x="0"
      :y="0"
      :value="'─'.repeat(width)"
      :style="{ bg: colors.panel, fg: focused ? colors.mint : colors.line }"
    />
    <TText
      v-for="([id, label], i) in tabs"
      :key="id"
      :x="2 + i * 11"
      :y="1"
      :value="label"
      :style="{ bg: colors.panel, fg: height > 2 && tab === id ? colors.mint : colors.muted }"
    />
    <TText
      v-if="width > 32"
      :x="width - 3"
      :y="1"
      :value="height > 2 ? '⌄' : '⌃'"
      :style="{ bg: colors.panel, fg: colors.muted }"
    />
    <TText
      v-if="height > 2 && !visible.length"
      :x="2"
      :y="3"
      value="暂无日志"
      :style="{ bg: colors.panel, fg: colors.muted }"
    />
    <TText
      v-for="(entry, i) in visible"
      :key="i"
      :x="2"
      :y="i + 3"
      :w="Math.max(1, width - 4)"
      :value="entry.text"
      :style="{ ...entry.style, bg: colors.panel }"
    />
  </TBox>
</template>
