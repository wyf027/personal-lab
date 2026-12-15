import { createTerminalApp } from '@simon_he/vue-tui/cli'
import { nextTick } from 'vue'
import { expect, it, vi } from 'vitest'

import App from '../../src/App.vue'
import { createAppController } from '../../src/application/createAppController'
import { createTerminalInputBus } from '../../src/application/terminalInput'
import { createEmbeddedMicro } from '../../src/infrastructure/embeddedMicro'
import type { LeetCodeGateway } from '../../src/infrastructure/leetcodeGateway'

it('starts editing at the clicked template position without activating on the toolbar or divider', async () => {
  const controller = createAppController({
    gateway: { clearSessionCookie: vi.fn() } as unknown as LeetCodeGateway,
  })
  const editor = createEmbeddedMicro()
  const inputBus = createTerminalInputBus()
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
  try {
    app.mount()
    await nextTick()
    app.scheduler.flush()
    expect(app.terminal.snapshot().lines[8]).toContain('return 1')
    const click = (cellX: number, cellY: number) =>
      inputBus.dispatch({ type: 'click', cellX, cellY, button: 0 })
    click(86, 8)
    click(99, 4)
    expect(edit).not.toHaveBeenCalled()
    click(94, 8)
    expect(edit).toHaveBeenCalledExactlyOnceWith({ line: 2, column: 3 })
  } finally {
    app.dispose()
    editor.dispose()
    controller.dispose()
  }
})
