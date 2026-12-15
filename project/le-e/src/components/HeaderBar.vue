<script setup lang="ts">
import { TBox, TText, TView } from '@simon_he/vue-tui'
import type { AppControllerState } from '../application/createAppController'
import type { LayoutMode } from '../application/workspaceColumns'
import { colors, uiStyle } from '../styles/theme'

defineProps<{ state: AppControllerState; width: number; mode: LayoutMode; loginLabel: string }>()
const emit = defineEmits<{
  navigate: [view: AppControllerState['viewMode']]
  layout: [mode: LayoutMode]
  openDaily: []
}>()
const tabs = [
  ['all', '题库'],
  ['favorites', '收藏'],
  ['official', '题单'],
] as const
const layouts = ['三栏', '双栏', '专注'] as const
</script>
<template>
  <TBox
    :x="0"
    :y="0"
    :w="width"
    :h="3"
    :border="false"
    :padding="0"
    :z-index="0"
    :style="uiStyle.bar"
  >
    <TText :x="2" :y="1" value="❯_ le-e" :style="uiStyle.brand" />
    <TText :x="11" :y="1" value="│" :style="{ fg: colors.line, bg: colors.bar }" />
    <TView
      v-for="([key, label], i) in tabs"
      :key="key"
      :x="13 + i * 8"
      :y="0"
      :w="8"
      :h="3"
      @click="emit('navigate', key)"
    >
      <TText
        :x="2"
        :y="1"
        :value="label"
        :style="state.viewMode === key ? uiStyle.brand : uiStyle.bar"
      />
      <TText v-if="state.viewMode === key" :x="1" :y="2" value="▁▁▁▁▁▁" :style="uiStyle.brand" />
    </TView>
    <TView :x="38" :y="0" :w="12" :h="3" @click="emit('openDaily')">
      <TText :x="0" :y="1" value="◷ 每日一题" :style="{ fg: colors.gold, bg: colors.bar }" />
    </TView>
    <TView
      v-for="(label, i) in layouts"
      :key="label"
      :x="width - 43 + i * 8"
      :y="0"
      :w="8"
      :h="3"
      @click="emit('layout', label)"
    >
      <TText
        :x="0"
        :y="1"
        :value="'  ' + label + '  '"
        :style="mode === label ? uiStyle.tab : { bg: colors.base, fg: colors.muted }"
      />
    </TView>
    <TText :x="width - 18" :y="1" value="│" :style="{ fg: colors.line, bg: colors.bar }" />
    <TText :x="width - 15" :y="1" :value="loginLabel" :style="uiStyle.bar" />
  </TBox>
</template>
