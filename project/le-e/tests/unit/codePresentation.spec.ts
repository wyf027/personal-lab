import { describe, expect, it } from 'vitest'
import { columnAt, expandTabs, highlight } from '../../src/components/codePresentation'

describe('editor presentation', () => {
  it('maps cells to one-based Micro columns, including wide text and tabs', () => {
    expect(columnAt('abc', 0)).toBe(1)
    expect(columnAt('abc', 2)).toBe(3)
    expect(columnAt('abc', 20)).toBe(4)
    expect(columnAt('你a', 1)).toBe(1)
    expect(columnAt('你a', 2)).toBe(2)
    expect(columnAt('a\tb', 4)).toBe(3)
    expect(expandTabs('a\tb')).toBe('a   b')
  })
  it('uses cell coordinates on both sides of a wide character', () => {
    const spans = highlight('  f("好") // OK', 'javascript', 30)
    expect(spans.map(({ x }) => x)).toEqual([2, 3, 4, 8, 10])
    expect(highlight('return 1', 'python3', 5)).toHaveLength(1)
  })
})
