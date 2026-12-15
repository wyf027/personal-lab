<script setup lang="ts">
import { TBox, TText, TView } from '@simon_he/vue-tui'
import { detectTerminalGraphicsCapabilities } from '@simon_he/vue-tui/cli'
import { env as processEnvironment } from 'node:process'
import {
  TVirtualMarkdown,
  buildMarkdownBlocks,
  createTuiMarkdownParser,
} from '@simon_he/vue-tui/markdown'
import type {
  TuiMarkdownBlock,
  TuiMarkdownGraphicSegment,
  TuiMarkdownInlineSegment,
  TuiMarkdownTableCell,
} from '@simon_he/vue-tui/markdown'
import { computed, shallowRef, ref, watch, onUnmounted } from 'vue'

import type { ProblemDetail as ProblemDetailModel, ProblemSummary } from '../domain/problem'
import { THEME, colors, uiStyle } from '../styles/theme'
import { renderTerminalImageBlocks } from '../infrastructure/terminalImageBlocks'

const props = defineProps<{
  problem: ProblemSummary | null
  detail: ProblemDetailModel | null
  x: number
  y: number
  width: number
  height: number
  focused: boolean
  scroll: number
  testStatus: string
  submissionStatus: string
  favoriteActive: boolean
  favoriteWritable: boolean
  loading: boolean
}>()

const emit = defineEmits<{ toggleFavorite: []; updateScroll: [value: number] }>()

const markdownParser = createTuiMarkdownParser()
const TERMINAL_CELL_WIDTH_PX = 8
const TERMINAL_CELL_HEIGHT_PX = 16
const IMAGE_SIZE_PATTERN = /\uE002(?<width>\d+)x(?<height>\d+)\uE003/

const withoutImageSize = (value: string): string => value.replace(IMAGE_SIZE_PATTERN, '')

const fitImageToOriginalSize = (
  graphic: TuiMarkdownGraphicSegment,
  maximumWidth: number,
): TuiMarkdownGraphicSegment => {
  if (
    graphic.kind !== 'image' ||
    graphic.naturalWidth === undefined ||
    graphic.naturalHeight === undefined
  ) {
    return graphic
  }
  const encodedSize = IMAGE_SIZE_PATTERN.exec(graphic.alt ?? '')
  const originalPixelsWidth = Number(encodedSize?.groups?.width) || graphic.naturalWidth
  const originalPixelsHeight = Number(encodedSize?.groups?.height) || graphic.naturalHeight
  const originalWidth = Math.max(1, Math.ceil(originalPixelsWidth / TERMINAL_CELL_WIDTH_PX))
  const originalHeight = Math.max(1, Math.ceil(originalPixelsHeight / TERMINAL_CELL_HEIGHT_PX))
  const scale = Math.min(1, maximumWidth / originalWidth)
  return {
    ...graphic,
    ...(graphic.alt === undefined ? {} : { alt: withoutImageSize(graphic.alt) }),
    displayWidth: Math.max(1, Math.floor(originalWidth * scale)),
    displayHeight: Math.max(1, Math.round(originalHeight * scale)),
  }
}

const resizeSegments = (
  segments: readonly TuiMarkdownInlineSegment[],
  maximumWidth: number,
): readonly TuiMarkdownInlineSegment[] =>
  segments.map((segment) => {
    const text = withoutImageSize(segment.text)
    return segment.graphic === undefined
      ? text === segment.text
        ? segment
        : { ...segment, text }
      : {
          ...segment,
          text,
          graphic: fitImageToOriginalSize(segment.graphic, maximumWidth),
        }
  })

const resizeCell = (cell: TuiMarkdownTableCell, maximumWidth: number): TuiMarkdownTableCell => ({
  ...cell,
  segments: resizeSegments(cell.segments, maximumWidth),
})

const resizeBlockImages = (block: TuiMarkdownBlock, maximumWidth: number): TuiMarkdownBlock => {
  if (block.type === 'inline') {
    return { ...block, segments: resizeSegments(block.segments, maximumWidth) }
  }
  if (block.type === 'table') {
    return {
      ...block,
      header: block.header.map((cell) => resizeCell(cell, maximumWidth)),
      rows: block.rows.map((row) => row.map((cell) => resizeCell(cell, maximumWidth))),
    }
  }
  return block
}

const heading = computed(() => {
  if (!props.problem) return props.loading ? '加载中…' : '选择题目'
  return (
    (props.problem.frontendId ?? props.problem.id) +
    '. ' +
    (props.detail?.localizedTitle ?? props.problem.localizedTitle ?? props.problem.title)
  )
})
const level = computed(() =>
  props.problem ? { Easy: '简单', Medium: '中等', Hard: '困难' }[props.problem.difficulty] : '',
)
const status = computed(() => {
  if (props.submissionStatus !== 'idle')
    return (
      (
        {
          running: '提交中',
          accepted: '已通过',
          rejected: '未通过',
          unknown: '结果未知',
        } as Record<string, string>
      )[props.submissionStatus] ?? ''
    )
  return (
    (
      { running: '运行中', passed: '运行通过', failed: '未通过', unknown: '结果未知' } as Record<
        string,
        string
      >
    )[props.testStatus] ?? ''
  )
})
const metadata = computed(() => {
  if (status.value) return status.value
  const problem = props.problem
  if (!problem || problem.acceptance === null) return problem?.slug ?? ''
  return '通过率 ' + problem.acceptance.toFixed(1) + '%'
})
const statement = computed(() => {
  if (props.loading) return '正在加载题面…'
  if (!props.problem) return '从题库选择一道题，或按 / 搜索。'
  if (!props.detail) return '按 Enter 加载题面。'
  return props.detail.statement || '暂无题目描述。'
})
const content = statement
const markdownWidth = computed(() => Math.max(1, props.width - 5))
const sourceBlocks = computed(() => {
  const maximumWidth = markdownWidth.value
  return buildMarkdownBlocks(content.value, markdownParser).blocks.map((block) =>
    resizeBlockImages(block, maximumWidth),
  )
})
const nativeImages = detectTerminalGraphicsCapabilities({
  env: processEnvironment,
  stdoutIsTTY: !!process.stdout.isTTY,
}).supported
const markdownBlocks = shallowRef<readonly TuiMarkdownBlock[]>([])
const documentRevision = ref(0)
let imageRenderVersion = 0
watch(
  sourceBlocks,
  async (blocks) => {
    const version = ++imageRenderVersion
    markdownBlocks.value = blocks.map((block) =>
      block.type === 'inline'
        ? {
            ...block,
            segments: block.segments.flatMap((segment) =>
              segment.graphic?.kind === 'image'
                ? [
                    { text: '正在准备图片…', style: THEME.muted },
                    ...Array.from(
                      {
                        length: Math.max(0, Math.min(256, segment.graphic.displayHeight ?? 1) - 1),
                      },
                      () => ({ text: '', hardBreak: true }),
                    ),
                  ]
                : [segment],
            ),
          }
        : block,
    )
    documentRevision.value++
    const rendered = await renderTerminalImageBlocks(blocks, nativeImages)
    if (version === imageRenderVersion) {
      markdownBlocks.value = rendered
      documentRevision.value++
    }
  },
  { immediate: true },
)
onUnmounted(() => {
  imageRenderVersion++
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
    :style="uiStyle.panel"
  >
    <TText
      :x="2"
      :y="1"
      :w="Math.max(1, width - 6)"
      value="题目描述"
      :style="{ bg: colors.panel, fg: focused ? colors.mint : colors.text, bold: true }"
    />
    <TView
      v-if="width > 12"
      :x="width - 5"
      :y="0"
      :w="4"
      :h="3"
      @click="favoriteWritable && emit('toggleFavorite')"
    >
      <TText
        :x="1"
        :y="1"
        :value="favoriteActive ? '★' : '☆'"
        :style="{ bg: colors.panel, fg: colors.gold }"
      />
    </TView>
    <TText
      :x="0"
      :y="2"
      :value="'─'.repeat(width)"
      :style="{ bg: colors.panel, fg: colors.line }"
    />
    <TText
      :x="2"
      :y="4"
      :w="Math.max(1, width - 4)"
      :value="heading"
      :style="{ bg: colors.panel, fg: '#f1f5fa', bold: true }"
    />
    <TText
      :x="2"
      :y="6"
      :value="level"
      :style="{
        bg: colors.panel,
        fg: level === '简单' ? colors.mint : level === '中等' ? colors.gold : colors.red,
      }"
    />
    <TText
      v-if="problem && width > 12"
      :x="8"
      :y="6"
      :w="width - 10"
      :value="'│  ' + metadata"
      :style="{ bg: colors.panel, fg: colors.muted }"
    />
    <!-- vue-tui detects controlled scrolling from the raw camel-case VNode prop names. -->
    <!-- eslint-disable vue/attribute-hyphenation, vue/v-on-event-hyphenation -->
    <TVirtualMarkdown
      :key="`${x}:${y}:${width}:${height}:${documentRevision}`"
      :x="2"
      :y="8"
      :w="markdownWidth"
      :h="Math.max(1, height - 9)"
      :content="content"
      :blocks="markdownBlocks"
      :scrollTop="scroll"
      :style="uiStyle.panel"
      @update:scrollTop="emit('updateScroll', $event)"
    />
    <!-- eslint-enable vue/attribute-hyphenation, vue/v-on-event-hyphenation -->
  </TBox>
</template>
