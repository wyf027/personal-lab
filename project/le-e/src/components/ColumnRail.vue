<script setup lang="ts">
import { TBox, TText } from '@simon_he/vue-tui'
import { railWidth } from '../application/workspaceColumns'
import { THEME } from '../styles/theme'

defineProps<{ x: number; y: number; height: number; label: string; icon: string }>()
</script>

<template>
  <TBox
    :x="x"
    :y="y"
    :w="railWidth"
    :h="height"
    :padding="0"
    border
    :style="THEME.border"
    :z-index="1"
  >
    <TText :x="0" :y="0" :w="2" :value="icon" :style="THEME.title" />
    <TText
      v-for="(character, i) in Array.from(label)"
      :key="i"
      :x="0"
      :y="i + 2"
      :w="2"
      :h="1"
      :value="character"
      :style="THEME.normal"
    />
  </TBox>
</template>
