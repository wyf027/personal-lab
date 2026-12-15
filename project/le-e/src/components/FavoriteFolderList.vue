<script setup lang="ts">
import { TBox, TText, TView } from '@simon_he/vue-tui'
import stringWidth from 'string-width'
import { computed, ref, watch } from 'vue'

import type { StudyPlanRow } from '../application/studyPlanTree'
import type { FavoriteFolder } from '../domain/favorite'
import { colors, THEME, uiStyle } from '../styles/theme'
import { borderedListContentRows, nextListWindowStart } from './listViewport'

const props = defineProps<{
  folders: (FavoriteFolder | StudyPlanRow)[]
  selectedSlug: string | null
  x: number
  y: number
  width: number
  height: number
  focused: boolean
  loading: boolean
  label?: string
  error?: string | null
}>()

const emit = defineEmits<{ open: [slug: string] }>()

// Rows start at y=1 inside a bordered TBox, so the last drawable row is height - 3.
const contentRows = computed(() => borderedListContentRows(props.height))
const selectedIndex = computed(() =>
  props.folders.findIndex(({ slug }) => slug === props.selectedSlug),
)
const start = ref(0)
defineExpose({
  scrollBy(delta: number) {
    if (props.loading) return
    start.value = Math.max(
      0,
      Math.min(Math.max(0, props.folders.length - contentRows.value), start.value + delta),
    )
  },
})
watch(
  [selectedIndex, contentRows, () => props.folders.length],
  ([index, rows, length], previous) => {
    const selected = props.folders[index]
    // Reveal the first child if a branch was opened on the last visible row.
    const reveal =
      rows > 1 &&
      length > (previous?.[2] ?? length) &&
      selected &&
      'expanded' in selected &&
      selected.expanded
    start.value = nextListWindowStart(start.value, reveal ? index + 1 : index, rows, length)
  },
  { immediate: true },
)
const emptyText = computed(
  () =>
    props.error ||
    (props.label === '官方题单'
      ? '暂无匹配题单，按 / 搜索或 r 重试。'
      : '暂无收藏夹。请确认 LeetCode 已登录。'),
)
const visible = computed(() => props.folders.slice(start.value, start.value + contentRows.value))

const clip = (value: string, width: number): string => {
  if (stringWidth(value) <= width) return value
  let output = ''
  for (const character of value) {
    if (stringWidth(`${output}${character}…`) > width) break
    output += character
  }
  return `${output}…`
}

const rowText = (folder: FavoriteFolder | StudyPlanRow): string => {
  if ('kind' in folder) {
    let prefix: string
    let suffix: string
    let title = folder.name
    if (folder.kind === 'question') {
      const problem = folder.problem
      prefix = ` ${folder.lastPlan ? ' ' : '│'}  ${folder.last ? '└─' : '├─'} `
      if (problem) title = `${problem.frontendId ?? problem.id} ${title}`
      suffix = problem ? ' ' + { Easy: '易', Medium: '中', Hard: '难' }[problem.difficulty] : ' —'
    } else {
      const branch = folder.kind === 'catalog' ? '' : folder.last ? ' └─' : ' ├─'
      prefix = branch + (folder.expanded ? '▾ ' : '▸ ')
      suffix = folder.kind === 'catalog' ? `  ${folder.count}` : `  ${folder.questionCount} 题`
    }
    if (props.width < 20) suffix = ''
    const available = Math.max(1, props.width - 2 - stringWidth(prefix + suffix))
    const name = clip(title, available)
    return prefix + name + ' '.repeat(Math.max(0, available - stringWidth(name))) + suffix
  }
  const marker = folder.slug === props.selectedSlug ? '>' : ' '
  if (props.width < 20) return clip(folder.name, props.width - 3)
  const suffix = `${folder.questions.length} 题${folder.writable ? '' : ' · 只读'}`
  const nameWidth = Math.max(4, props.width - 4 - stringWidth(marker) - stringWidth(suffix))
  const name = clip(folder.name, nameWidth)
  return `${marker} ${name}${' '.repeat(Math.max(1, nameWidth - stringWidth(name) + 1))}${suffix}`
}
</script>

<template>
  <TBox
    :x="x"
    :y="y"
    :w="width"
    :h="height"
    :border="false"
    :title="`${focused ? '> ' : ''}${label ?? '收藏夹'} · ${folders.length}`"
    :padding="0"
    :style="uiStyle.list"
  >
    <TText
      v-if="loading"
      :x="1"
      :y="1"
      :value="`◐ 加载${label ?? '收藏夹'}中…`"
      :style="THEME.warning"
    />
    <TText v-else-if="folders.length === 0" :x="1" :y="1" :value="emptyText" :style="THEME.muted" />
    <TView
      v-for="(folder, index) in visible"
      v-show="!loading"
      :key="folder.slug"
      :x="1"
      :y="index + 1"
      :w="Math.max(1, width - 2)"
      :h="1"
      @click="!loading && emit('open', folder.slug)"
    >
      <TText
        :x="0"
        :y="0"
        :w="Math.max(1, width - 2)"
        :value="rowText(folder)"
        :style="
          folder.slug === selectedSlug
            ? uiStyle.tab
            : 'kind' in folder && folder.kind === 'catalog'
              ? { ...uiStyle.list, fg: colors.blue, bold: true }
              : uiStyle.list
        "
      />
    </TView>
  </TBox>
</template>
