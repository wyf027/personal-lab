import { ref } from 'vue'
import { describe, expect, it } from 'vitest'
import { railWidth, useWorkspaceColumns, type Split } from '../../src/application/workspaceColumns'

function setup() {
  const width = ref(132)
  const columns = useWorkspaceColumns(() => width.value)
  function drag(split: Split, ...points: number[]) {
    columns.begin(split)
    for (const x of points) columns.move(split, x)
    columns.finish(split)
  }
  return { columns, width, drag }
}

describe('terminal workspace columns', () => {
  it('tracks every cell across the entire inner split without moving the library', () => {
    const { columns: c, drag, width } = setup()
    drag('list', 41)
    c.begin('width')
    for (let x = 41 + railWidth - 1; x <= width.value - railWidth; x++) {
      c.move('width', x)
      expect(c.detailX.value).toBe(41)
      expect(c.editorX.value).toBe(x)
      expect(c.detailCollapsed.value).toBe(x === 44)
      expect(c.editorCollapsed.value).toBe(x === 128)
    }
    c.finish('width')
  })
  it('restores the last completed sizes rather than an intermediate drag position', () => {
    const { columns: c, drag } = setup()
    drag('list', 25)
    drag('width', 70)
    drag('width', 60, 29, 0)
    expect(c.detailWidth.value).toBe(4)
    drag('list', 20, 4, 0)
    expect(c.listWidth.value).toBe(4)
    expect(c.detailWidth.value).toBe(4)
    c.expand('problems')
    c.expand('detail')
    expect(c.detailX.value).toBe(25)
    expect(c.editorX.value).toBe(70)
    drag('width', 119, 127, 131)
    expect(c.editorWidth.value).toBe(4)
    c.expand('editor')
    expect(c.editorX.value).toBe(70)
  })
  it('supports separate rail restoration while displaying results', () => {
    const { columns: c, drag } = setup()
    const x = c.editorX.value
    drag('width', 0)
    drag('width', 131)
    expect(c.sideResults.value).toBe(true)
    expect(c.detailCollapsed.value && c.editorCollapsed.value).toBe(true)
    c.expand('detail')
    expect(c.sideResults.value).toBe(false)
    expect(c.editorCollapsed.value).toBe(true)
    c.expand('editor')
    expect(c.editorX.value).toBe(x)
  })
  it('preserves rails across a resize and does not fold one cell early', () => {
    const { columns: c, drag, width } = setup()
    drag('list', 4)
    expect(c.listCollapsed.value).toBe(false)
    drag('list', 3)
    drag('width', 131)
    width.value = 100
    expect(c.listWidth.value).toBe(4)
    expect(c.editorWidth.value).toBe(4)
    drag('width', 95)
    expect(c.editorWidth.value).toBe(5)
    expect(c.editorCollapsed.value).toBe(false)
    c.toggleList()
    expect(c.listWidth.value).toBe(5)
  })
  it('keeps independent split positions when switching workspace layouts', () => {
    const { columns: c, drag, width } = setup()
    drag('list', 31)
    drag('width', 66)
    c.setMode('双栏')
    expect(c.listWidth.value).toBe(0)
    drag('width', 55)
    c.setMode('专注')
    expect(c.editorWidth.value).toBe(width.value)
    expect(c.detailWidth.value).toBe(0)
    c.setMode('三栏')
    expect(c.detailX.value).toBe(31)
    expect(c.editorX.value).toBe(66)
    c.setMode('双栏')
    expect(c.editorX.value).toBe(55)
  })
  it('lets the first divider reach both right rails without losing their split', () => {
    const { columns: c, drag, width } = setup()
    drag('list', 35)
    drag('width', 79)
    drag('list', width.value - 9)
    expect([c.detailWidth.value, c.editorWidth.value]).toEqual([5, 5])
    drag('list', width.value - 8)
    expect(c.detailWidth.value + c.editorWidth.value).toBe(9)
    drag('list', width.value - 1)
    expect([c.detailWidth.value, c.editorWidth.value]).toEqual([railWidth, railWidth])
    expect(c.editorX.value).toBe(width.value - railWidth)
    drag('width', 0)
    expect(c.detailX.value).toBe(width.value - 7)
    drag('list', 35)
    expect(c.editorX.value).toBe(79)
  })
  it.each(['detail', 'editor'] as const)(
    'reopens the %s rail independently after maximizing the list',
    (pane) => {
      const { columns: c, drag } = setup()
      drag('list', 32)
      drag('width', 78)
      drag('list', 131)
      c.expand(pane)
      expect(c.detailX.value).toBe(32)
      expect(c.detailCollapsed.value).toBe(pane !== 'detail')
      expect(c.editorCollapsed.value).toBe(pane !== 'editor')
      c.expand(pane === 'detail' ? 'editor' : 'detail')
      expect(c.editorX.value).toBe(78)
    },
  )
})
