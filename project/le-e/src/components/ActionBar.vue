<script setup lang="ts">
import { TBox, TText } from '@simon_he/vue-tui'
import { colors, uiStyle } from '../styles/theme'
defineProps<{
  width: number
  y: number
  message: string
  error: boolean
  busy: boolean
  hiddenList: boolean
}>()
</script>
<template>
  <TBox
    :x="0"
    :y="y"
    :w="width"
    :h="3"
    :border="false"
    :padding="0"
    :z-index="0"
    :style="uiStyle.bar"
  >
    <TText :x="2" :y="1" value="? 帮助" :style="uiStyle.bar" />
    <TText :x="11" :y="1" value="F6 切换" :style="uiStyle.bar" />
    <TText :x="22" :y="1" :value="hiddenList ? 'b 展开题库' : 'b 收起题库'" :style="uiStyle.bar" />
    <TText
      :x="35"
      :y="1"
      :w="width - 74"
      :h="1"
      :value="message"
      :style="{ fg: error ? colors.red : colors.mint, bg: colors.bar }"
    />
    <TText :x="width - 36" :y="1" value="保存 F2" :style="{ bg: colors.bar, fg: colors.text }" />
    <TText
      :x="width - 25"
      :y="1"
      :value="busy ? '  执行中…   ' : ' ▶ 运行 F3  '"
      :style="busy ? uiStyle.tab : uiStyle.run"
    />
    <TText :x="width - 9" :y="1" value="提交 F4" :style="{ bg: colors.bar, fg: colors.text }" />
  </TBox>
</template>
