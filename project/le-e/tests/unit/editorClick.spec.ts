import { createTerminalApp } from '@simon_he/vue-tui/cli'
import { nextTick } from 'vue'
import { expect, it, vi } from 'vitest'

import App from '../../src/App.vue'
import { createAppController } from '../../src/application/createAppController'
import { createTerminalInputBus } from '../../src/application/terminalInput'
import { createEmbeddedMicro } from '../../src/infrastructure/embeddedMicro'
import type { LeetCodeGateway } from '../../src/infrastructure/leetcodeGateway'

function setup() {
  const controller = createAppController({
    gateway: { clearSessionCookie: vi.fn() } as unknown as LeetCodeGateway,
  })
  const editor = createEmbeddedMicro()
  const fallback = vi.fn(() => false)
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
  return { app, editor, click, edit, fallback, dispose }
}

it('starts editing at the clicked template position without activating on the toolbar or divider', async () => {
  const { app, click, edit, dispose } = setup()
  try {
    await nextTick()
    app.scheduler.flush()
    expect(app.terminal.snapshot().lines[8]).toContain('return 1')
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
