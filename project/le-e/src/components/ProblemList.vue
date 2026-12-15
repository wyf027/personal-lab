<script setup lang="ts">
import { TBox, TText, TView } from '@simon_he/vue-tui'
import stringWidth from 'string-width'
import { computed, ref, watch } from 'vue'

import type { ProblemSummary } from '../domain/problem'
import { colors, uiStyle } from '../styles/theme'
import { nextListWindowStart } from './listViewport'

const props = defineProps<{
  problems: ProblemSummary[]
  selectedId: number | null
  x: number
  y: number
  width: number
  height: number
  loading: boolean
}>()
const emit = defineEmits<{ select: [id: number] }>()

const contentRows = computed(() => Math.max(1, props.height - 1))
const selectedIndex = computed(() => props.problems.findIndex(({ id }) => id === props.selectedId))
const start = ref(0)
defineExpose({
  hasRowAt(x: number, y: number) {
    return (
      !props.loading &&
      x >= props.x &&
      x < props.x + props.width - 1 &&
      y >= props.y &&
      y < props.y + visible.value.length
    )
  },
  scrollBy(delta: number) {
    if (props.loading) return
    start.value = Math.max(
      0,
      Math.min(Math.max(0, props.problems.length - contentRows.value), start.value + delta),
    )
  },
})
watch(
  [selectedIndex, contentRows, () => props.problems.length],
  ([index, rows, length]) => {
    start.value = nextListWindowStart(start.value, index, rows, length)
  },
  { immediate: true },
)
const visible = computed(() => props.problems.slice(start.value, start.value + contentRows.value))

const clip = (value: string, width: number): string => {
  if (stringWidth(value) <= width) return value
  let output = ''
  for (const character of value) {
    if (stringWidth(`${output}${character}…`) > width) break
    output += character
  }
  return `${output}…`
}

const difficulty = { Easy: '易', Medium: '中', Hard: '难' }
const tone = { Easy: colors.mint, Medium: colors.gold, Hard: colors.red }
const entries = computed(() =>
  visible.value.map((p) => {
    const selected = p.id === props.selectedId
    const bg = selected ? colors.selected : colors.list
    const id = p.frontendId ?? String(p.id)
    const compact = props.width < 18
    const title = p.localizedTitle ?? p.title
    return {
      id: p.id,
      style: { bg, fg: selected ? '#a2f5d7' : colors.text },
      marker:
        p.solveStatus === 'solved'
          ? '✓'
          : p.solveStatus === 'attempted'
            ? '◐'
            : p.starred
              ? '★'
              : ' ',
      number: id.padStart(4),
      text: compact
        ? clip(id + ' ' + title, Math.max(1, props.width - 3))
        : clip(title, props.width - 13),
      difficulty: difficulty[p.difficulty],
      color: tone[p.difficulty],
      selected,
    }
  }),
)
</script>
<template>
  <TBox
    :x="x"
    :y="y"
    :w="width - 1"
    :h="height"
    :border="false"
    :padding="0"
    :z-index="0"
    :style="uiStyle.list"
  >
    <TText
      v-if="loading || !problems.length"
      :x="1"
      :y="1"
      :w="width - 2"
      :value="loading ? '◌ 正在加载题库…' : '暂无匹配题目'"
      :style="{ bg: colors.list, fg: colors.muted }"
    />
    <TView
      v-for="(row, i) in entries"
      v-else
      :key="row.id"
      :x="0"
      :y="i"
      :w="width - 1"
      :h="1"
      @click="emit('select', row.id)"
    >
      <TText :x="0" :y="0" :w="width - 1" :value="row.selected ? '▎' : ''" :style="row.style" />
      <template v-if="width >= 18">
        <TText
          :x="1"
          :y="0"
          :value="row.marker"
          :style="{ bg: row.style.bg, fg: row.marker === '✓' ? colors.mint : colors.gold }"
        />
        <TText
          :x="3"
          :y="0"
          :w="4"
          :value="row.number"
          :style="{ bg: row.style.bg, fg: row.selected ? colors.mint : colors.muted }"
        />
        <TText
          :x="width - 4"
          :y="0"
          :value="row.difficulty"
          :style="{ bg: row.style.bg, fg: row.color }"
        />
      </template>
      <TText :x="width >= 18 ? 8 : 1" :y="0" :value="row.text" :style="row.style" />
    </TView>
    <TText
      :x="1"
      :y="height - 1"
      :w="width - 2"
      :value="problems.length + ' 题'"
      :style="{ bg: colors.list, fg: colors.muted }"
    />
    <TText
      v-if="width >= 16"
      :x="width - 9"
      :y="height - 1"
      value="收起 ‹"
      :style="{ bg: colors.list, fg: colors.muted }"
    />
  </TBox>
</template>
