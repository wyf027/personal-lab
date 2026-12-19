import { createTerminalApp } from '@simon_he/vue-tui/cli'
import { nextTick } from 'vue'
import { expect, it, vi } from 'vitest'

import App from '../../src/App.vue'
import { createAppController } from '../../src/application/createAppController'
import {
  createTerminalInputBus,
  type TerminalInputHandler,
} from '../../src/application/terminalInput'
import { createEmbeddedMicro } from '../../src/infrastructure/embeddedMicro'
import type { LeetCodeGateway } from '../../src/infrastructure/leetcodeGateway'

function setup() {
  const controller = createAppController({
    gateway: { clearSessionCookie: vi.fn() } as unknown as LeetCodeGateway,
  })
  const editor = createEmbeddedMicro()
  const fallback = vi.fn<TerminalInputHandler>(() => false)
  const inputBus = createTerminalInputBus(fallback)
  const screen = { cols: 160, rows: 42 }
  controller.state.problems = [
    {
      id: 1,
      title: 'Sum',
      difficulty: 'Easy',
      acceptance: null,
      solveStatus: 'unknown',
      starred: false,
      identityStatus: 'resolved',
    },
  ]
  controller.state.selectedProblemId = 1
  controller.state.details.set(1, {
    id: 1,
    title: 'Sum',
    statement: 'test',
    fetchedAt: 1,
    snippets: { javascript: 'function f() {\n  return 1\n}' },
  })
  const edit = vi.spyOn(controller, 'editSelected').mockResolvedValue(true)
  const app = createTerminalApp({
    ...screen,
    component: App,
    props: { controller, screen, inputBus, editor, requestExit: vi.fn() },
  })
  app.mount()
  const click = (cellX: number, cellY: number) =>
    inputBus.dispatch({ type: 'click', cellX, cellY, button: 0 })
  function dispose() {
    app.dispose()
    editor.dispose()
    controller.dispose()
  }
  return { app, controller, editor, inputBus, click, edit, fallback, dispose }
}

it('starts editing at the clicked template position without activating on the toolbar or divider', async () => {
  const { app, click, edit, dispose } = setup()
  try {
    await nextTick()
    app.scheduler.flush()
    expect(app.terminal.snapshot().lines[8]).toContain('│ return 1')
    click(86, 8)
    click(99, 4)
    expect(edit).not.toHaveBeenCalled()
    click(94, 8)
    expect(edit).toHaveBeenCalledExactlyOnceWith({ line: 2, column: 3 })
  } finally {
    dispose()
  }
})

it('saves before forwarding an outside click and keeps editing if the save fails', async () => {
  const { editor, click, fallback, dispose } = setup()
  try {
    const save = vi
      .spyOn(editor, 'save')
      .mockResolvedValueOnce(false)
      .mockImplementationOnce(async () => {
        editor.state.active = false
        return true
      })
    editor.state.active = true
    await nextTick()
    click(99, 9)
    expect(save).not.toHaveBeenCalled()
    fallback.mockClear()
    click(11, 7)
    await nextTick()
    expect(save).toHaveBeenCalledWith(true)
    expect(editor.state.active).toBe(true)
    expect(fallback).not.toHaveBeenCalled()
    click(11, 7)
    await nextTick()
    expect(fallback).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ type: 'click', cellX: 11, cellY: 7 }),
    )
    expect(editor.state.active).toBe(false)
  } finally {
    dispose()
  }
})

it('keeps code visible across the empty launch and exit screens of Micro', async () => {
  const { app, editor, dispose } = setup()
  const read = async () => {
    await nextTick()
    app.scheduler.flush()
    return app.terminal.snapshot().lines[7]
  }
  const source = await import('../../src/infrastructure/sourceFile')
  let finish!: (value: { path: string; text: string }) => void
  const load = vi.spyOn(source, 'loadSourceFile').mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  try {
    expect(await read()).toContain('function f()')
    editor.state.path = '/tmp/sum.js'
    editor.state.active = true
    expect(await read()).toContain('function f()')
    await new Promise<void>((done) => editor.terminal.write('1 let result = 2', done))
    editor.state.revision++
    expect(await read()).toContain('let result = 2')
    editor.terminal.reset()
    editor.state.revision++
    expect(await read()).toContain('let result = 2')
    editor.state.active = false
    expect(await read()).toContain('let result = 2')
    finish({ path: editor.state.path, text: 'let result = 3' })
    await vi.waitFor(async () => {
      expect(await read()).toContain('let result = 3')
    })
  } finally {
    load.mockRestore()
    dispose()
  }
})

it('opens Micro on Enter, refocuses the same row and saves before changing problems', async () => {
  const { app, controller, editor, inputBus, click, edit, fallback, dispose } = setup()
  const { state } = controller
  state.problems.push({ ...state.problems[0]!, id: 2, title: 'Next' })
  fallback.mockImplementation((event) => app.events.dispatch(event))
  vi.spyOn(controller, 'loadSelectedDetail').mockResolvedValue(true)
  let finish = () => {}
  edit.mockImplementation(() => {
    state.activeOperation = 'edit'
    editor.state.active = true
    return new Promise<boolean>((resolve) => {
      finish = () => {
        editor.state.active = false
        state.activeOperation = null
        resolve(true)
      }
    })
  })
  const save = vi.spyOn(editor, 'save').mockResolvedValueOnce(false).mockResolvedValue(true)
  try {
    await nextTick()
    app.scheduler.flush()
    inputBus.dispatch({ type: 'keydown', key: 'Enter' })
    await vi.waitFor(() => expect(edit).toHaveBeenCalledTimes(1))
    app.scheduler.flush()
    click(11, 6)
    expect(save).not.toHaveBeenCalled()
    expect(edit).toHaveBeenCalledTimes(1)

    click(11, 7)
    await nextTick()
    expect(save).toHaveBeenCalledWith(true)
    expect(state.selectedProblemId).toBe(1)

    click(11, 7)
    await nextTick()
    expect(save).toHaveBeenCalledTimes(2)
    expect(state.selectedProblemId).toBe(1)
    finish()
    await vi.waitFor(() => expect(edit).toHaveBeenCalledTimes(2))
    expect(state.selectedProblemId).toBe(2)
  } finally {
    finish()
    dispose()
  }
})
