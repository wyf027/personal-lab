<script setup lang="ts">
import { TBox, TText } from '@simon_he/vue-tui'
import { railWidth } from '../application/workspaceColumns'
import { uiStyle, colors } from '../styles/theme'

defineProps<{ x: number; y: number; height: number; label: string; icon: string }>()
</script>

<template>
  <TBox
    :x="x"
    :y="y"
    :w="railWidth"
    :h="height"
    :padding="0"
    :border="false"
    :style="uiStyle.bar"
    :z-index="1"
  >
    <TText :x="1" :y="1" :w="2" :value="icon" :style="uiStyle.brand" />
    <TText
      v-for="(character, i) in Array.from(label)"
      :key="i"
      :x="1"
      :y="i + 3"
      :w="2"
      :h="1"
      :value="character"
      :style="{ bg: colors.bar, fg: colors.text, bold: true }"
    />
  </TBox>
</template>
