<script setup lang="ts">
import { TBox, TText } from '@simon_he/vue-tui'
import { computed, onUnmounted, reactive, ref, watch } from 'vue'

import type { AppController, EditorPosition } from './application/createAppController'
import { createEditorWorkspace } from './application/editorWorkspace'
import { createKeyRouter } from './application/keyRouter'
import type { UiInteractionState } from './application/keyRouter'
import type { TerminalInputBus, TerminalInputEvent } from './application/terminalInput'
import CookieLoginDialog from './components/CookieLoginDialog.vue'
import FavoriteFolderList from './components/FavoriteFolderList.vue'
import ActionBar from './components/ActionBar.vue'
import HeaderBar from './components/HeaderBar.vue'
import HelpOverlay from './components/HelpOverlay.vue'
import LogPanel from './components/LogPanel.vue'
import ProblemDetail from './components/ProblemDetail.vue'
import ProblemList from './components/ProblemList.vue'
import ResizeNotice from './components/ResizeNotice.vue'
import SubmitDialog from './components/SubmitDialog.vue'
import ColumnRail from './components/ColumnRail.vue'
import {
  useWorkspaceColumns,
  railWidth,
  type Column,
  type LayoutMode,
} from './application/workspaceColumns'
import CodePane from './components/CodePane.vue'
import type { EmbeddedMicro } from './infrastructure/embeddedMicro'
import { RUNTIME_CONFIG } from './config/runtime'
import { THEME, colors, uiStyle } from './styles/theme'

export interface ScreenSize {
  cols: number
  rows: number
}

const props = defineProps<{
  controller: AppController
  screen: ScreenSize
  inputBus: TerminalInputBus
  requestExit: () => void
  editor?: EmbeddedMicro
  setPointerShape?: (shape: 'default' | 'ew-resize' | 'ns-resize') => void
}>()

const ui = reactive<UiInteractionState>({
  focus: 'problems',
  searchMode: false,
  searchDraft: '',
  searchOriginal: '',
  cookieSessionDraft: '',
  cookieCsrfDraft: '',
  cookieField: 'session',
  helpOpen: false,
  detailScroll: 0,
  logScroll: 0,
})
const loginX = computed(() => props.screen.cols - 15)
const loginWidth = 14
const loginLabel = computed(() => {
  if (props.controller.state.cookieLogin.submitting) return '登录中…'
  return '登录 [c]'
})
const problemList = ref<InstanceType<typeof ProblemList> | null>(null)
const folderList = ref<InstanceType<typeof FavoriteFolderList> | null>(null)
const codePane = ref<InstanceType<typeof CodePane> | null>(null)

const tooSmall = computed(
  () =>
    props.screen.cols < RUNTIME_CONFIG.minimumColumns ||
    props.screen.rows < RUNTIME_CONFIG.minimumRows,
)
const visibleProblems = computed(() => props.controller.visibleProblems())
const selectedProblem = computed(
  () =>
    visibleProblems.value.find(({ id }) => id === props.controller.state.selectedProblemId) ?? null,
)
const submitProblem = computed(
  () =>
    props.controller.state.problems.find(
      ({ id }) => id === props.controller.state.submitDialog.problemId,
    ) ?? null,
)
const submitTestStatus = computed(
  () =>
    props.controller.state.testStatuses.get(props.controller.state.submitDialog.problemId ?? -1) ??
    'not-run',
)
const selectedDetail = computed(() => {
  const id = props.controller.state.selectedProblemId
  const detail = id === null ? undefined : props.controller.state.details.get(id)
  const problem = selectedProblem.value
  if (!detail || !problem) return null
  const matches =
    detail.slug !== undefined && problem.slug !== undefined
      ? detail.slug === problem.slug
      : detail.title.normalize('NFKC').trim().toLocaleLowerCase() ===
        problem.title.normalize('NFKC').trim().toLocaleLowerCase()
  return matches ? detail : null
})
const testStatus = computed(() => {
  const id = props.controller.state.selectedProblemId
  return id === null ? 'not-run' : (props.controller.state.testStatuses.get(id) ?? 'not-run')
})
const testResult = computed(() => {
  const id = props.controller.state.selectedProblemId
  return id === null ? null : (props.controller.state.testResults.get(id) ?? null)
})
const submissionStatus = computed(() => {
  const id = props.controller.state.selectedProblemId
  return id === null ? 'idle' : (props.controller.state.submissionStatuses.get(id) ?? 'idle')
})
const selectedFavoriteFolder = computed(
  () =>
    props.controller.state.favoriteFolders.find(
      ({ slug }) => slug === props.controller.state.selectedFavoriteFolderSlug,
    ) ?? null,
)
const officialView = computed(() => props.controller.state.viewMode === 'official')
const collectionLabel = computed(() => (officialView.value ? '官方题单' : '收藏夹'))
const selectedOfficialRow = computed(() =>
  props.controller
    .visibleOfficialPlans()
    .find((row) => row.slug === props.controller.state.selectedOfficialPlanSlug),
)
const selectedCollection = computed(() =>
  officialView.value ? selectedOfficialRow.value : selectedFavoriteFolder.value,
)
const collectionDescription = computed(() => {
  if (officialView.value) {
    if (props.controller.state.officialError) return props.controller.state.officialError
    const row = selectedOfficialRow.value
    if (!row) return '按 / 搜索官方题单，r 重试加载。'
    if (row.kind === 'question') return '当前题库中未找到这道题，按 ← 返回题单。'
    if (row.kind === 'catalog')
      return `${row.count} 个公开题单\n\n点击或 Enter ${row.expanded ? '收起' : '展开'}分类，← 收起，→ 展开。\n按 / 搜索分类或题单。`
    return `${row.questionCount} 道题 · 公开题单\n\n${row.description ?? ''}\n\n点击或 Enter ${row.expanded ? '收起' : '展开'}题目，← 返回上一级，/ 搜索题单。\nSQL / Shell 暂不支持 CLI 执行。`
  }
  const folder = selectedFavoriteFolder.value
  return folder
    ? `${folder.questions.length} 道题${folder.writable ? '' : ' · 只读收藏夹'}\n\n按 Enter 或点击文件夹查看题目。`
    : '暂无可用收藏夹。'
})
const problemListTitle = computed(() =>
  props.controller.state.viewMode === 'all'
    ? '题库'
    : `${collectionLabel.value} › ${selectedCollection.value?.name ?? ''}`,
)
const showingFavoriteFolders = computed(
  () =>
    props.controller.state.viewMode !== 'all' && props.controller.state.favoritePage === 'folders',
)
const showingCollectionInfo = computed(() => showingFavoriteFolders.value && !selectedProblem.value)
const loadingCatalog = computed(
  () =>
    props.controller.state.phase === 'starting' ||
    ['preflight', 'refresh-list', 'refresh-starred', 'load-daily', 'load-plans'].includes(
      props.controller.state.activeOperation ?? '',
    ),
)
const favoriteInSelectedFolder = computed(() => {
  const problem = selectedProblem.value
  const folder = selectedFavoriteFolder.value
  if (problem === null || folder === null) return false
  return folder.questions.some((question) =>
    problem.slug !== undefined
      ? question.slug === problem.slug
      : question.title.normalize('NFKC').trim().toLocaleLowerCase() ===
        problem.title.normalize('NFKC').trim().toLocaleLowerCase(),
  )
})
const headerHeight = 3
const footerHeight = 3
const columns = useWorkspaceColumns(() => props.screen.cols)
const {
  mode,
  listWidth,
  detailX,
  detailWidth,
  editorX,
  editorWidth,
  listCollapsed,
  detailCollapsed,
  editorCollapsed,
  sideResults,
  toggleList,
} = columns
const dividers = computed(() => [
  ...(mode.value === '三栏' ? [{ id: 'list', x: detailX.value }] : []),
  ...(mode.value !== '专注' ? [{ id: 'width', x: editorX.value }] : []),
])
const resultsX = computed(() => editorX.value + railWidth - 1)
const requestedLogHeight = ref<number | null>(null)
const availableHeight = computed(() => props.screen.rows - headerHeight - footerHeight)
const workspaceY = computed(() => headerHeight)
const footerY = computed(() => props.screen.rows - footerHeight)
const logTab = ref<'cases' | 'result' | 'logs'>('logs')
const logExpanded = computed(() => props.controller.state.logExpanded || sideResults.value)
const logHeight = computed(() =>
  sideResults.value
    ? availableHeight.value
    : !logExpanded.value
      ? 2
      : Math.max(4, Math.min(requestedLogHeight.value ?? 10, availableHeight.value - 9)),
)
const logY = computed(() => footerY.value - logHeight.value)
// Keep the console reachable below the workspace if the editor is too narrow for tabs.
const fullLog = computed(() => !sideResults.value && editorWidth.value < 34)
const logX = computed(() =>
  sideResults.value ? resultsX.value : fullLog.value ? 0 : editorX.value + 1,
)
const middleHeight = computed(() => availableHeight.value - (fullLog.value ? logHeight.value : 0))
const editorHeight = computed(() =>
  sideResults.value ? middleHeight.value : availableHeight.value - logHeight.value,
)
const workspaceEnd = computed(() => workspaceY.value + middleHeight.value)
const inConsole = (x: number, y: number) => x >= logX.value && y >= logY.value && y < footerY.value
const loadingDetail = computed(() => props.controller.state.activeOperation === 'load-detail')
const difficulty = computed(
  () =>
    ({ all: '全部', Easy: '简单', Medium: '中等', Hard: '困难' })[
      props.controller.state.filters.difficulty
    ],
)
const listSearch = computed(() =>
  ui.searchMode
    ? ui.searchDraft + '▏'
    : props.controller.state.filters.query ||
      (props.controller.state.viewMode !== 'all' && !showingFavoriteFolders.value
        ? '‹ ' + problemListTitle.value
        : showingFavoriteFolders.value
          ? collectionLabel.value
          : '搜索题目'),
)
const actionMessage = ref('')
const message = computed(
  () =>
    actionMessage.value ||
    props.controller.state.lastError?.message ||
    (ui.searchMode
      ? '搜索  ' + ui.searchDraft + '▏'
      : loadingCatalog.value
        ? '正在加载题库…'
        : loadingDetail.value
          ? '正在加载题面…'
          : props.editor?.state.active
            ? '点击代码区外保存并退出  ·  Ctrl+Q 退出'
            : ''),
)
function switchLayout(next: LayoutMode) {
  columns.setMode(next)
  ui.focus =
    props.editor?.state.active || next === '专注'
      ? 'editor'
      : next === '双栏'
        ? 'detail'
        : 'problems'
}
function navigate(view: AppController['state']['viewMode']) {
  if (props.controller.state.activeOperation || props.editor?.state.active) return
  switchLayout('三栏')
  props.controller.toggleView(view)
  ui.detailScroll = 0
}
function chooseLog(next: typeof logTab.value) {
  if (!logExpanded.value || (next === logTab.value && !sideResults.value))
    props.controller.toggleLog()
  logTab.value = next
  ui.focus = 'log'
  ui.logScroll = 0
}
function cycleFocus(back = false) {
  const order = focusOrder.value
  const current = order.findIndex((p) => p === ui.focus)
  ui.focus = order[(current + (back ? order.length - 1 : 1)) % order.length] ?? 'detail'
}
watch(
  () => props.controller.state.activeOperation,
  (operation) => {
    if (operation === 'test') logTab.value = 'result'
    if (operation === 'submit') logTab.value = 'logs'
  },
)
watch(sideResults, (active) => {
  if (active) logTab.value = testResult.value ? 'result' : 'logs'
})
// Load the first selected problem after refresh. Reuse the controller's identity checks.
watch(
  [
    () => props.controller.state.phase,
    () => props.controller.state.selectedProblemId,
    showingCollectionInfo,
  ],
  ([phase, id, folders], _, onCleanup) => {
    if (phase !== 'ready' || id === null || folders) return
    ui.detailScroll = 0
    actionMessage.value = ''
    const timer = setTimeout(() => {
      if (
        !props.controller.state.activeOperation &&
        !selectedDetail.value &&
        !props.controller.state.cookieLogin.open
      )
        void props.controller.loadSelectedDetail()
    }, 180)
    onCleanup(() => clearTimeout(timer))
  },
)

const focusOrder = computed(() => {
  const order: UiInteractionState['focus'][] = []
  if (mode.value === '三栏' && !listCollapsed.value) order.push('problems')
  if (mode.value !== '专注' && !detailCollapsed.value) order.push('detail')
  if (!editorCollapsed.value) order.push('editor')
  order.push('log')
  return order
})
function restoreColumn(column: Column) {
  columns.expand(column)
  ui.focus = column
}
watch([listCollapsed, detailCollapsed, editorCollapsed], () => {
  if (ui.focus !== 'filters' && !focusOrder.value.includes(ui.focus))
    ui.focus = !detailCollapsed.value ? 'detail' : (focusOrder.value[0] ?? 'log')
})
watch(
  () => props.editor?.state.active,
  (active) => {
    if (active) restoreColumn('editor')
    else if (ui.focus === 'editor') ui.focus = detailCollapsed.value ? 'log' : 'detail'
  },
)

const openFavoriteFolder = (slug: string): void => {
  if (props.editor?.state.active) return
  if (officialView.value) {
    void props.controller.openOfficialPlan(slug)
    ui.focus = 'problems'
    ui.detailScroll = 0
    return
  }
  if (props.controller.state.activeOperation !== null || !props.controller.openFavoriteFolder(slug))
    return
  ui.focus = 'problems'
  ui.detailScroll = 0
}
const workspace = createEditorWorkspace({
  active: () =>
    props.editor?.state.active === true && props.controller.state.activeOperation === 'edit',
  available: () => !!props.editor,
  idle: () => props.controller.state.activeOperation === null,
  saveAndClose: () => props.editor?.save(true) ?? Promise.resolve(false),
  edit: (position) => {
    columns.expand('editor')
    return props.controller.editSelected(position)
  },
  focus: () => restoreColumn('editor'),
  error: () => props.editor?.state.error || props.controller.state.lastError?.message || '',
})
watch(
  () => workspace.state.error,
  (error) => {
    if (error) actionMessage.value = error
  },
)
const selectProblem = (id: number): void => {
  if (
    id === props.controller.state.selectedProblemId &&
    (props.editor?.state.active || loadingDetail.value)
  ) {
    startEditing()
    return
  }
  void workspace.run(async () => {
    props.controller.selectProblem(id)
    if (props.controller.state.selectedProblemId !== id) return false
    restoreColumn('detail')
    ui.detailScroll = 0
    return props.controller.loadSelectedDetail()
  }, true)
}

const openDailyProblem = (): void => {
  const { state } = props.controller
  if (
    state.activeOperation !== null ||
    props.editor?.state.active ||
    ui.searchMode ||
    ui.helpOpen ||
    state.cookieLogin.open ||
    state.submitDialog.open
  )
    return
  if (mode.value === '专注') switchLayout('双栏')
  restoreColumn('detail')
  ui.detailScroll = 0
  void workspace.run(() => props.controller.openDailyProblem(), true)
}

const openBreadcrumbRoot = (): void => {
  if (props.controller.state.activeOperation !== null || props.editor?.state.active) return
  props.controller.closeFavoriteFolder()
  ui.focus = 'problems'
  ui.detailScroll = 0
}

const rawHandleInput = createKeyRouter({
  controller: props.controller,
  ui,
  requestExit: props.requestExit,
  openProblem: () => {
    if (props.editor?.state.active || loadingDetail.value) startEditing()
    else void workspace.run(() => props.controller.loadSelectedDetail(), true)
  },
})
const handleInput = (event: TerminalInputEvent): boolean => {
  if (
    props.editor?.state.active &&
    !ui.helpOpen &&
    !props.controller.state.submitDialog.open &&
    !props.controller.state.cookieLogin.open
  ) {
    const key =
      event.type === 'keydown'
        ? event.key.toLowerCase()
        : event.type === 'input' && event.inputType === 'insertLineBreak'
          ? 'enter'
          : ''
    const changesContext = ui.searchMode
      ? key === 'enter'
      : ['f', 'v', 'o', '[', ']', 'a', 'c', 'd', 'g', 'r', 'q', 'escape', 'backspace'].includes(
          key,
        ) ||
        ((ui.focus === 'problems' || ui.focus === 'filters') &&
          ['arrowup', 'arrowdown', 'j', 'k'].includes(key)) ||
        (key === 'enter' && showingFavoriteFolders.value)
    if (changesContext) {
      void workspace.run(() => rawHandleInput(event))
      return true
    }
  }
  return rawHandleInput(event)
}

type Divider = 'width' | 'list' | 'log'
const actionBusy = ref(false)
const dragging = ref<Divider | false>(false)
const pointer = ref<{ x: number; y: number } | null>(null)
const hoveredDivider = computed<Divider | null>(() => {
  if (
    tooSmall.value ||
    ui.helpOpen ||
    ui.searchMode ||
    props.controller.state.cookieLogin.open ||
    props.controller.state.submitDialog.open ||
    actionBusy.value
  )
    return null
  if (dragging.value) return dragging.value
  const position = pointer.value
  if (!position || position.x < 0 || position.x >= props.screen.cols) return null
  if (
    mode.value === '三栏' &&
    position.x === detailX.value &&
    position.y >= workspaceY.value &&
    position.y < workspaceEnd.value
  )
    return 'list'
  if (!sideResults.value && position.x >= logX.value && position.y === logY.value) return 'log'
  if (
    mode.value !== '专注' &&
    position.x === editorX.value &&
    position.y >= workspaceY.value &&
    position.y < workspaceEnd.value
  )
    return 'width'
  return null
})
watch(hoveredDivider, (divider) =>
  props.setPointerShape?.(
    divider === null ? 'default' : divider === 'log' ? 'ns-resize' : 'ew-resize',
  ),
)
onUnmounted(() => props.setPointerShape?.('default'))
let dragStartX = 0
let moved = false
let lastClick: { column: Column; x: number; y: number; at: number } | null = null
function railAt(x: number): Column | null {
  if (listCollapsed.value && x >= 0 && x <= detailX.value) return 'problems'
  if (detailCollapsed.value && x >= detailX.value && x <= editorX.value) return 'detail'
  if (editorCollapsed.value && x >= editorX.value && x < editorX.value + railWidth) return 'editor'
  return null
}
function clickRail(column: Column, x: number, y: number) {
  const at = Date.now()
  if (
    lastClick?.column === column &&
    at - lastClick.at <= 450 &&
    Math.abs(lastClick.x - x) <= 1 &&
    Math.abs(lastClick.y - y) <= 1
  ) {
    lastClick = null
    restoreColumn(column)
  } else lastClick = { column, x, y, at }
}
let suppressDragClick = false
let microMouseDown = false
const editorAction = async (action: 'save' | 'test' | 'submit') => {
  if (actionBusy.value || props.controller.state.submitDialog.open) return
  if (['test', 'submit'].includes(props.controller.state.activeOperation ?? '')) return
  if (props.controller.state.activeOperation !== null && !props.editor?.state.active) return
  actionBusy.value = true
  actionMessage.value = '正在保存…'
  try {
    if (props.editor?.state.active) {
      if (!(await props.editor.save(false))) {
        actionMessage.value = props.editor.state.error
        return
      }
      if (!(await props.controller.confirmEditorSaved())) {
        actionMessage.value = '未能确认当前源码已保存，已取消操作。'
        return
      }
    } else if (action === 'save') {
      actionMessage.value = '请先按 e 打开代码编辑器。'
      return
    }
    if (action === 'save') actionMessage.value = '已保存。'
    else {
      actionMessage.value = ''
      if (!props.editor?.state.active) ui.focus = 'log'
      if (action === 'test') {
        if (!(await props.controller.testSelected()) && !testResult.value)
          actionMessage.value =
            props.controller.state.lastError?.message ?? '按 e 打开并保存代码后再运行'
      } else props.controller.openSubmitDialog()
    }
  } catch (error) {
    actionMessage.value = error instanceof Error ? error.message : '操作失败，请重试。'
  } finally {
    actionBusy.value = false
  }
}
let pendingEdit: { id: number; position: EditorPosition | undefined } | undefined
watch(loadingDetail, (loading) => {
  if (loading || !pendingEdit) return
  const { id, position } = pendingEdit
  pendingEdit = undefined
  if (selectedProblem.value?.id === id && !props.controller.state.lastError) startEditing(position)
})
function startEditing(position?: EditorPosition) {
  if (!selectedProblem.value) return
  if (loadingDetail.value) {
    pendingEdit = { id: selectedProblem.value.id, position }
    return
  }
  actionMessage.value = ''
  workspace.open(position)
}

let leavingEditor = false
async function leaveEditor(event: TerminalInputEvent & { cellX: number; cellY: number }) {
  const editor = props.editor
  if (!editor || leavingEditor || actionBusy.value) return
  leavingEditor = true
  const { cols, rows } = props.screen
  const editSession = workspace.session
  const pending = setTimeout(() => {
    actionMessage.value = '正在保存…'
  }, 400)
  try {
    // Wait for both Micro's save receipt and the CLI bridge to release the selected problem.
    if (!(await editor.save(true))) {
      ui.focus = 'editor'
      actionMessage.value = editor.state.error || '未能保存，已保留编辑。'
      return
    }
    if (editSession && !(await editSession)) {
      actionMessage.value = props.controller.state.lastError?.message ?? '编辑器未能正常退出。'
      return
    }
    actionMessage.value = ''
  } catch (error) {
    ui.focus = 'editor'
    actionMessage.value = error instanceof Error ? error.message : '保存失败。'
    return
  } finally {
    clearTimeout(pending)
    leavingEditor = false
  }
  // The save button has already done its job. All other clicks retain their normal action.
  const right = cols - event.cellX
  if (event.cellY >= footerY.value && right <= 37 && right > 27) {
    actionMessage.value = '已保存。'
    return
  }
  if (!editor.state.active && cols === props.screen.cols && rows === props.screen.rows)
    props.inputBus.dispatch(event)
}
const removeInputHandler = props.inputBus.setHandler((event) => {
  if (leavingEditor || workspace.state.busy) return true
  if (event.type === 'pointerdown' || event.type === 'keydown') pendingEdit = undefined
  if (tooSmall.value) {
    dragging.value = false
    pointer.value = null
    microMouseDown = false
    return props.editor?.state.active || (event.type === 'keydown' && event.metaKey)
      ? true
      : handleInput(event)
  }
  const modal =
    ui.helpOpen ||
    ui.searchMode ||
    props.controller.state.cookieLogin.open ||
    props.controller.state.submitDialog.open
  // Keep Micro mounted, but freeze input while a judge request reads the saved file.
  if (
    props.editor?.state.active &&
    ['test', 'submit'].includes(props.controller.state.activeOperation ?? '') &&
    event.type !== 'wheel'
  )
    return true
  if (event.type === 'keydown' && event.metaKey) {
    if (modal) return handleInput(event)
    if (!modal && !actionBusy.value && ui.focus === 'editor' && props.editor?.state.active) {
      return props.editor.input(event)
    }
    return true
  }
  if (event.type === 'click' && (event.button ?? 0) === 0 && !suppressDragClick) {
    const inEditor =
      !editorCollapsed.value &&
      event.cellX >= editorX.value &&
      event.cellY >= workspaceY.value + 3 &&
      event.cellY < logY.value
    if (!modal && props.editor?.state.active && !inEditor) {
      // A problem row handles saving itself so the current row can refocus Micro.
      const problemRow = problemList.value?.hasRowAt(event.cellX, event.cellY)
      if (!problemRow) {
        void leaveEditor(event)
        return true
      }
    }
    if (
      !modal &&
      event.cellY === 1 &&
      event.cellX >= loginX.value &&
      event.cellX < loginX.value + loginWidth
    )
      return handleInput({ type: 'keydown', key: 'c' })
  }
  if (modal) {
    dragging.value = false
    pointer.value = null
    return handleInput(event)
  }
  if (event.type === 'click' && suppressDragClick) {
    suppressDragClick = false
    return true
  }
  if (event.type === 'pointerdown') suppressDragClick = false
  if ('cellX' in event) pointer.value = { x: event.cellX, y: event.cellY }
  if ('cellY' in event && event.cellY >= footerY.value && !dragging.value && !microMouseDown) {
    if (event.type === 'click') {
      const x = event.cellX,
        right = props.screen.cols - x
      if (x >= 1 && x < 10) ui.helpOpen = true
      else if (x >= 10 && x < 20) cycleFocus()
      else if (x >= 21 && x < 34) toggleList()
      else if (right <= 10) void editorAction('submit')
      else if (right <= 26 && right > 11) void editorAction('test')
      else if (right <= 37 && right > 27) void editorAction('save')
    }
    return true
  }
  if (event.type === 'keydown' && ['F2', 'F3', 'F4'].includes(event.key)) {
    void editorAction(event.key === 'F2' ? 'save' : event.key === 'F3' ? 'test' : 'submit')
    return true
  }
  if (actionBusy.value && event.type !== 'wheel') return true
  if (!dragging.value && codePane.value?.handleCompletionPointer(event)) return true
  if (event.type === 'wheel') {
    if (dragging.value || !Number.isFinite(event.deltaY) || event.deltaY === 0) return true
    const step = Math.sign(event.deltaY) * 3
    if (event.cellX < 0 || event.cellX >= props.screen.cols) return true
    if (inConsole(event.cellX, event.cellY)) {
      ui.logScroll = Math.max(0, ui.logScroll + (logTab.value === 'logs' ? -step : step))
    } else if (event.cellY >= workspaceY.value && event.cellY < workspaceEnd.value) {
      if (!listCollapsed.value && event.cellX < detailX.value) {
        if (showingFavoriteFolders.value) folderList.value?.scrollBy(step)
        else problemList.value?.scrollBy(step)
      } else if (
        !detailCollapsed.value &&
        event.cellX > detailX.value &&
        event.cellX < editorX.value
      ) {
        ui.detailScroll = Math.max(0, ui.detailScroll + step)
      } else if (!editorCollapsed.value && event.cellX > editorX.value) {
        props.editor?.mouse(
          event,
          codePane.value?.originX ?? editorX.value + 1,
          workspaceY.value + 4,
        )
      }
    }
    return true
  }
  if ('cellX' in event) {
    if (event.type === 'pointerup') {
      const handled = dragging.value
      dragging.value = false
      if (handled) {
        if (handled !== 'log') {
          if (moved || event.cellX !== dragStartX) {
            columns.move(handled, event.cellX)
            columns.finish(handled)
            lastClick = null
          } else {
            const rail = railAt(event.cellX)
            if (rail) clickRail(rail, event.cellX, event.cellY)
          }
        }
        suppressDragClick = true
        return true
      }
    }
    if (microMouseDown && (event.type === 'pointermove' || event.type === 'pointerup')) {
      props.editor?.mouse(event, codePane.value?.originX ?? editorX.value + 1, workspaceY.value + 4)
      if (event.type === 'pointerup') microMouseDown = false
      return true
    }
    if (event.type === 'pointerdown' && (event.button ?? 0) === 0 && hoveredDivider.value) {
      const divider = hoveredDivider.value
      dragging.value = divider
      moved = false
      dragStartX = event.cellX
      if (divider !== 'log') columns.begin(divider)
      return true
    }
    if (event.type === 'pointermove' && dragging.value) {
      if (dragging.value !== 'log') {
        if (event.cellX !== dragStartX) moved = true
        if (moved) columns.move(dragging.value, event.cellX)
      } else {
        if (!props.controller.state.logExpanded) props.controller.toggleLog()
        requestedLogHeight.value = Math.max(
          3,
          Math.min(footerY.value - event.cellY, availableHeight.value - 8),
        )
      }
      return true
    }
    if (event.type === 'click' || event.type === 'pointerdown') {
      const x = event.cellX,
        y = event.cellY
      if (inConsole(x, y)) {
        if (event.type === 'click' && y === logY.value + 1) {
          const offset = x - logX.value
          if (offset >= props.screen.cols - logX.value - 4 && props.screen.cols - logX.value > 32) {
            if (sideResults.value) restoreColumn('editor')
            else chooseLog(logTab.value)
          } else chooseLog(offset < 12 ? 'cases' : offset < 23 ? 'result' : 'logs')
        }
        ui.focus = 'log'
        return true
      }
      if (event.cellY >= workspaceY.value && event.cellY < workspaceEnd.value) {
        const rail = railAt(event.cellX)
        if (rail) {
          if (event.type === 'click') {
            if (rail === 'problems' && event.cellX === 1 && event.cellY === workspaceY.value + 1)
              restoreColumn(rail)
            else clickRail(rail, event.cellX, event.cellY)
          }
          return true
        }
        lastClick = null
        if (x < detailX.value && mode.value === '三栏') {
          if (
            y === workspaceEnd.value - 1 &&
            !showingFavoriteFolders.value &&
            x >= listWidth.value - 10 &&
            listWidth.value >= 16
          ) {
            if (event.type === 'click') toggleList()
            return true
          }
          if (y < workspaceY.value + 3) {
            if (event.type === 'click' && !props.editor?.state.active) {
              if (
                !(officialView.value && showingFavoriteFolders.value) &&
                listWidth.value >= 18 &&
                x >= listWidth.value - 9
              )
                handleInput({ type: 'keydown', key: 'd' })
              else if (props.controller.state.viewMode !== 'all' && !showingFavoriteFolders.value)
                openBreadcrumbRoot()
              else handleInput({ type: 'keydown', key: '/' })
            }
            return true
          }
        }
        if (
          x > editorX.value &&
          !editorCollapsed.value &&
          y >= workspaceY.value + 3 &&
          !props.editor?.state.active
        ) {
          if (event.type === 'click' && (event.button ?? 0) === 0)
            startEditing(codePane.value?.positionAt(x, y))
          return true
        }
        if (x > editorX.value && y < workspaceY.value + 3) {
          if (event.type === 'click' && x >= props.screen.cols - 17 && !props.editor?.state.active)
            props.controller.cycleLanguage()
          return true
        }
      }
      if (event.cellY >= workspaceY.value && event.cellY < workspaceEnd.value)
        ui.focus =
          event.cellX >= editorX.value
            ? 'editor'
            : !listCollapsed.value && event.cellX < detailX.value
              ? 'problems'
              : 'detail'
    }
    if (
      !editorCollapsed.value &&
      event.cellX > editorX.value &&
      event.cellX < props.screen.cols - 1 &&
      event.cellY >= workspaceY.value + 4 &&
      event.cellY < logY.value &&
      props.editor?.state.active
    ) {
      if (
        props.editor.mouse(
          event,
          codePane.value?.originX ?? editorX.value + 1,
          workspaceY.value + 4,
        )
      ) {
        if (event.type === 'pointerdown') microMouseDown = true
        return true
      }
    }
  }
  if (event.type === 'keydown') {
    if (event.key === 'F6' || (event.key === 'Tab' && ui.focus !== 'editor')) {
      cycleFocus(event.shiftKey)
      return true
    }
    if (props.editor?.state.active && editorCollapsed.value && event.key === 'e') {
      restoreColumn('editor')
      return true
    }
    if ((ui.focus !== 'editor' || !props.editor?.state.active) && event.key === 'b') {
      toggleList()
      return true
    }
    if (
      ui.focus !== 'editor' &&
      event.ctrlKey &&
      (event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    ) {
      columns.nudge(event.key === 'ArrowLeft' ? -1 : 1)
      return true
    }
  }
  if (ui.focus === 'editor' && props.editor?.state.active && !editorCollapsed.value)
    return props.editor.input(event)
  if (event.type === 'keydown') {
    if (['/', 'v', 'o', '[', ']'].includes(event.key)) {
      if (mode.value !== '三栏') switchLayout('三栏')
      columns.expand('problems')
    }
    if (event.key === 'l') {
      chooseLog('logs')
      return true
    }
    if (event.key === 'Enter' && !showingCollectionInfo.value) columns.expand('detail')
  }
  if (event.type === 'keydown') {
    const key = event.key.toLowerCase()
    if (key === 'e') {
      startEditing()
      return true
    }
    if (ui.focus !== 'editor' && (key === 't' || key === 's')) {
      void editorAction(key === 't' ? 'test' : 'submit')
      return true
    }
  }
  if (
    ui.focus === 'log' &&
    event.type === 'keydown' &&
    ['ArrowUp', 'ArrowDown', 'j', 'k'].includes(event.key)
  ) {
    const step = event.key === 'ArrowUp' || event.key === 'k' ? -1 : 1
    ui.logScroll = Math.max(0, ui.logScroll + (logTab.value === 'logs' ? -step : step))
    return true
  }
  if (props.controller.state.activeOperation === 'edit' && !props.editor?.state.active) return true
  if (ui.focus === 'editor') {
    if (event.type === 'keydown' && event.key === 'Tab') {
      ui.focus = 'log'
      return true
    }
    if (event.type === 'keydown' && ['ArrowUp', 'ArrowDown', 'j', 'k'].includes(event.key))
      return true
  }
  return handleInput(event)
})
onUnmounted(removeInputHandler)
</script>

<template>
  <ResizeNotice v-if="tooSmall" :cols="screen.cols" :rows="screen.rows" />

  <template v-else>
    <HeaderBar
      :state="controller.state"
      :width="screen.cols"
      :mode="mode"
      :login-label="loginLabel"
      @navigate="navigate"
      @layout="switchLayout"
      @open-daily="openDailyProblem"
    />
    <template v-if="mode === '三栏'">
      <TBox
        v-if="!listCollapsed"
        :x="0"
        :y="workspaceY"
        :w="listWidth - 1"
        :h="3"
        :border="false"
        :style="uiStyle.list"
      >
        <TText :x="1" :y="1" value="/" :style="{ fg: colors.mint, bg: colors.list }" />
        <TText
          :x="3"
          :y="1"
          :w="Math.max(1, listWidth - (listWidth >= 18 ? 13 : 4))"
          :value="listSearch"
          :style="{ bg: colors.list, fg: ui.searchMode ? colors.text : colors.muted }"
        />
        <TText
          v-if="listWidth >= 18 && !(officialView && showingFavoriteFolders)"
          :x="listWidth - 9"
          :y="1"
          :value="difficulty + ' ⌄'"
          :style="{ bg: colors.list, fg: colors.muted }"
        />
        <TText
          :x="0"
          :y="2"
          :value="'─'.repeat(listWidth - 1)"
          :style="{ bg: colors.list, fg: ui.searchMode ? colors.mint : colors.line }"
        />
      </TBox>
      <ColumnRail
        v-if="listCollapsed"
        :x="0"
        :y="workspaceY"
        :height="middleHeight"
        :label="controller.state.viewMode === 'all' ? '题库' : collectionLabel"
        icon="▶"
      />
      <FavoriteFolderList
        v-else-if="showingFavoriteFolders"
        ref="folderList"
        :folders="
          officialView ? controller.visibleOfficialPlans() : controller.state.favoriteFolders
        "
        :selected-slug="
          officialView
            ? controller.state.selectedOfficialPlanSlug
            : controller.state.selectedFavoriteFolderSlug
        "
        :label="collectionLabel"
        :error="officialView ? controller.state.officialError : null"
        :x="0"
        :y="workspaceY + 3"
        :width="listWidth"
        :height="middleHeight - 3"
        :focused="ui.focus === 'problems'"
        :loading="loadingCatalog"
        @open="openFavoriteFolder"
      />
      <ProblemList
        v-else
        ref="problemList"
        :problems="visibleProblems"
        :selected-id="controller.state.selectedProblemId"
        :x="0"
        :y="workspaceY + 3"
        :width="listWidth"
        :height="middleHeight - 3"
        :loading="loadingCatalog"
        @select="selectProblem"
      />
    </template>
    <template v-if="mode !== '专注'">
      <ColumnRail
        v-if="detailCollapsed"
        :x="detailX"
        :y="workspaceY"
        :height="middleHeight"
        :label="showingCollectionInfo ? collectionLabel : '题目描述'"
        icon="≡"
      />
      <TBox
        v-else-if="showingCollectionInfo"
        :x="detailX"
        :y="workspaceY"
        :w="detailWidth"
        :h="middleHeight"
        :border="false"
        :padding="0"
        :style="uiStyle.panel"
      >
        <TText
          :x="1"
          :y="1"
          :w="Math.max(1, detailWidth - 2)"
          :value="selectedCollection?.name ?? `选择一个${collectionLabel}`"
          :style="THEME.title"
        />
        <TText
          :x="1"
          :y="3"
          :w="Math.max(1, detailWidth - 2)"
          :value="loadingCatalog ? `◐ 加载${collectionLabel}中…` : collectionDescription"
          :style="loadingCatalog ? THEME.warning : THEME.muted"
        />
      </TBox>
      <ProblemDetail
        v-else
        :problem="selectedProblem"
        :detail="selectedDetail"
        :x="detailX"
        :y="workspaceY"
        :width="detailWidth"
        :height="middleHeight"
        :focused="ui.focus === 'detail'"
        :scroll="ui.detailScroll"
        :test-status="testStatus"
        :submission-status="submissionStatus"
        :favorite-active="favoriteInSelectedFolder"
        :favorite-writable="selectedFavoriteFolder?.writable ?? false"
        :loading="loadingDetail"
        @toggle-favorite="void controller.toggleFavoriteSelected()"
        @update-scroll="ui.detailScroll = $event"
      />
    </template>
    <ColumnRail
      v-if="editorCollapsed"
      :x="editorX"
      :y="workspaceY"
      :height="middleHeight"
      label="代码"
      icon="&lt;&gt;"
    />
    <CodePane
      v-else-if="editor"
      ref="codePane"
      :editor="editor"
      :x="editorX"
      :y="workspaceY"
      :width="editorWidth"
      :height="editorHeight"
      :language="controller.state.language"
      :problem="selectedProblem"
      :snippet="selectedDetail?.snippets?.[controller.state.language] ?? ''"
      :loading="loadingDetail || loadingCatalog"
      :focused="ui.focus === 'editor'"
    />
    <LogPanel
      :logs="controller.state.logs"
      :test-result="testResult"
      :x="logX"
      :y="logY"
      :width="screen.cols - logX"
      :height="logHeight"
      :tab="logTab"
      :examples="selectedDetail?.exampleTestcases ?? ''"
      :running="testStatus === 'running'"
      :focused="ui.focus === 'log'"
      :scroll="ui.logScroll"
      @update-scroll="ui.logScroll = $event"
    />
    <TBox
      v-for="split in dividers"
      :key="split.id"
      :x="split.x"
      :y="workspaceY"
      :w="1"
      :h="middleHeight"
      :border="false"
      :z-index="3"
      :style="uiStyle.line"
    >
      <TText
        :x="0"
        :y="0"
        :w="1"
        :h="middleHeight"
        :value="Array(middleHeight).fill('│').join('\n')"
        :style="hoveredDivider === split.id ? uiStyle.active : uiStyle.line"
      />
    </TBox>
    <TText
      v-if="hoveredDivider && pointer"
      :z-index="5"
      :w="1"
      :h="1"
      :x="
        hoveredDivider !== 'log'
          ? hoveredDivider === 'list'
            ? detailX
            : editorX
          : Math.max(32, Math.min(screen.cols - 1, pointer.x))
      "
      :y="
        hoveredDivider !== 'log'
          ? Math.max(workspaceY, Math.min(workspaceEnd - 1, pointer.y))
          : logY
      "
      :value="hoveredDivider === 'log' ? '↕' : '↔'"
      :style="THEME.dividerHover"
    />
    <ActionBar
      :width="screen.cols"
      :y="footerY"
      :message="message"
      :error="!!controller.state.lastError"
      :busy="actionBusy"
      :hidden-list="listCollapsed || mode !== '三栏'"
    />
    <HelpOverlay v-if="ui.helpOpen" :cols="screen.cols" :rows="screen.rows" />
    <SubmitDialog
      v-if="controller.state.submitDialog.open"
      :language="controller.state.language"
      :cols="screen.cols"
      :rows="screen.rows"
      :problem="submitProblem"
      :test-status="submitTestStatus"
    />
    <CookieLoginDialog
      v-if="controller.state.cookieLogin.open"
      :cols="screen.cols"
      :rows="screen.rows"
      :session-length="ui.cookieSessionDraft.length"
      :csrf-length="ui.cookieCsrfDraft.length"
      :active-field="ui.cookieField"
      :submitting="controller.state.cookieLogin.submitting"
      :error="controller.state.cookieLogin.error"
    />
  </template>
</template>
