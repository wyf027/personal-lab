import { computed, ref } from 'vue'

// A Chinese character occupies two cells, with a shared border on either side.
export const railWidth = 4
export type LayoutMode = '三栏' | '双栏' | '专注'
export type Column = 'problems' | 'detail' | 'editor'
export type Split = 'list' | 'width'

export function useWorkspaceColumns(columns: () => number) {
  const requestedList = ref<number | null>(null)
  const mode = ref<LayoutMode>('三栏')
  const layouts = { 三栏: ref(0.41), 双栏: ref(0.39), 专注: ref(0) }
  const ratio = computed({
    get: () => layouts[mode.value].value,
    set: (value: number) => {
      layouts[mode.value].value = value
    },
  })
  const results = ref(false)
  let savedList: number | null = null
  let listBeforeSqueeze: number | null = null
  let savedRatio = 0.5
  let initialRatio = 0.5

  // Both adjacent panels share the cell occupied by their divider.
  const maxList = computed(() => columns() - 2 * (railWidth - 1))
  const listWidth = computed(() =>
    mode.value !== '三栏'
      ? 0
      : Math.max(
          railWidth,
          Math.min(requestedList.value ?? Math.floor(columns() * 0.22), maxList.value),
        ),
  )
  const detailX = computed(() => Math.max(0, listWidth.value - 1))
  const minX = computed(() => detailX.value + railWidth - 1)
  const maxX = computed(() => columns() - railWidth)
  const travel = computed(() => Math.max(0, maxX.value - minX.value))
  const sideResults = computed(() => results.value && travel.value >= 4)
  const editorX = computed(() => {
    if (mode.value === '专注') return 0
    if (ratio.value === 0 || sideResults.value) return minX.value
    if (ratio.value === 1) return maxX.value
    if (travel.value < 2) return minX.value + Math.round(travel.value * ratio.value)
    return (
      minX.value + Math.max(1, Math.min(travel.value - 1, Math.round(travel.value * ratio.value)))
    )
  })
  const detailWidth = computed(() =>
    mode.value === '专注' ? 0 : editorX.value - detailX.value + 1,
  )
  const editorWidth = computed(() => (sideResults.value ? railWidth : columns() - editorX.value))
  const listCollapsed = computed(() => listWidth.value === railWidth)
  const detailCollapsed = computed(() => detailWidth.value === railWidth)
  const editorCollapsed = computed(() => editorWidth.value === railWidth)

  function begin(split: Split) {
    if (split === 'list') {
      if (!listCollapsed.value) savedList = requestedList.value
      if (travel.value >= 2) listBeforeSqueeze = requestedList.value
    } else {
      initialRatio = ratio.value
      if (!detailCollapsed.value && !editorCollapsed.value) savedRatio = ratio.value
    }
  }
  function move(split: Split, x: number) {
    if (split === 'list') {
      requestedList.value = Math.max(railWidth, Math.min(maxList.value, x + 1))
    } else {
      if (!travel.value) return
      results.value = false
      ratio.value = Math.max(0, Math.min(1, (x - minX.value) / travel.value))
    }
  }
  function finish(split: Split) {
    // Dragging from one minimized end to the other makes room for the real log.
    if (
      split === 'width' &&
      travel.value >= 4 &&
      ((initialRatio === 0 && ratio.value === 1) || (initialRatio === 1 && ratio.value === 0))
    ) {
      results.value = true
      ratio.value = 0
    }
  }
  function expand(pane: Column) {
    if (pane === 'problems') {
      if (listCollapsed.value) requestedList.value = savedList
      return
    }
    if (!(pane === 'detail' ? detailCollapsed.value : editorCollapsed.value)) return
    if (travel.value < 2) {
      const both = detailCollapsed.value && editorCollapsed.value
      requestedList.value = listBeforeSqueeze
      if (travel.value < 2) requestedList.value = null
      if (both) {
        if (ratio.value > 0 && ratio.value < 1) savedRatio = ratio.value
        results.value = false
        ratio.value = pane === 'editor' ? 0 : 1
        return
      }
    }
    if (sideResults.value) {
      results.value = false
      ratio.value = pane === 'editor' ? 0 : 1
    } else if (pane === 'detail' ? detailCollapsed.value : editorCollapsed.value) {
      ratio.value = savedRatio
    }
  }
  function setMode(value: LayoutMode) {
    results.value = false
    mode.value = value
    if (value === '三栏') {
      if (travel.value < 2) requestedList.value = null
      expand('problems')
    }
    if (value !== '专注' && (ratio.value === 0 || ratio.value === 1))
      ratio.value = value === '三栏' ? 0.41 : 0.39
  }
  function toggleList() {
    if (mode.value !== '三栏') {
      setMode('三栏')
      return
    }
    if (listCollapsed.value) expand('problems')
    else {
      begin('list')
      requestedList.value = railWidth
    }
  }
  function nudge(direction: number) {
    begin('width')
    move('width', editorX.value + direction * Math.max(1, Math.round(travel.value * 0.05)))
  }
  return {
    mode,
    setMode,
    listWidth,
    detailX,
    detailWidth,
    editorX,
    editorWidth,
    listCollapsed,
    detailCollapsed,
    editorCollapsed,
    sideResults,
    begin,
    move,
    finish,
    expand,
    toggleList,
    nudge,
  }
}
