import { describe, expect, it, vi } from 'vitest'
import { createAppController } from '../../src/application/createAppController'
import type { LeetCodeGateway } from '../../src/infrastructure/leetcodeGateway'
import { createOfficialStudyPlansGateway } from '../../src/infrastructure/officialStudyPlans'

const catalog = { slug: 'prep', name: '面试准备' }
const questions = [{ titleSlug: 'two-sum', title: '两数之和' }]
const brief = (slug: string, questionNum = 1, premiumOnly = false) => ({
  slug,
  questionNum,
  premiumOnly,
})
const detail = (slug: string, count = 1) => ({
  ...brief(slug, count),
  name: slug,
  planSubGroups: [{ questions }],
})

describe('public study plan directory', () => {
  it('checks the anonymous detail and catalog totals before listing a plan', async () => {
    const payloads = [
      { studyPlanV2Catalogs: [catalog] },
      {
        studyPlansV2ByCatalog: {
          hasMore: true,
          studyPlans: [
            brief('vip', 2, true),
            brief('empty', 0),
            brief('public'),
            brief('partial', 2),
            brief('locked'),
            brief('hidden'),
            brief('reduced', 3),
          ],
        },
      },
      {
        plan0: detail('public'),
        plan1: detail('partial', 2),
        plan2: null,
        plan3: { ...detail('hidden'), premiumOnly: true },
        plan4: detail('reduced'),
      },
      { studyPlansV2ByCatalog: { hasMore: false, studyPlans: [brief('public'), brief('next')] } },
      { plan0: detail('next') },
    ]
    const requests: unknown[] = []
    const fetchImpl: typeof fetch = async (_, init) => {
      requests.push(JSON.parse(String(init?.body)).variables)
      return Response.json({ data: payloads.shift() })
    }
    const plans = await createOfficialStudyPlansGateway({ fetchImpl }).list()
    expect(plans.map((plan) => plan.slug)).toEqual(['public', 'next'])
    expect(plans[0]).toMatchObject({ catalog, questions: [{ slug: 'two-sum' }] })
    expect(requests[2]).toEqual({
      s0: 'public',
      s1: 'partial',
      s2: 'locked',
      s3: 'hidden',
      s4: 'reduced',
    })
    expect(requests[3]).toMatchObject({ offset: 7 })
  })
  it('expands matching plans inline and keeps the directory visible', async () => {
    const plan = {
      catalog,
      slug: 'top-75',
      name: '精选 75',
      questions: [{ slug: 'two-sum', title: '两数之和' }],
      questionCount: 1,
      writable: false as const,
    }
    const list = vi.fn(async () => [
      plan,
      { ...plan, slug: 'sql', name: 'SQL 入门', catalog: { slug: 'topics', name: '专项' } },
    ])
    const controller = createAppController({
      gateway: {} as LeetCodeGateway,
      officialGateway: { list },
    })
    const names = () => controller.visibleOfficialPlans().map((row) => row.name)
    await controller.showOfficialPlans()
    expect(names()).toEqual(['面试准备', '精选 75', '专项', 'SQL 入门'])
    await controller.openOfficialPlan()
    expect(names()).toEqual(['面试准备', '专项', 'SQL 入门'])
    controller.navigatePlanTree(true)
    controller.navigatePlanTree(true)
    expect(controller.state.selectedOfficialPlanSlug).toBe('top-75')
    controller.navigatePlanTree(false)
    controller.navigatePlanTree(false)
    expect(names()).not.toContain('精选 75')
    controller.setQuery('７５')
    expect(names()).toEqual(['面试准备', '精选 75'])
    await controller.openOfficialPlan()
    expect(controller.state.favoritePage).toBe('folders')
    expect(names()).toEqual(['面试准备', '精选 75', '两数之和'])
    controller.navigatePlanTree(true)
    expect(controller.state.selectedProblemId).toBeNull()
    expect(controller.visibleOfficialPlans().at(-1)).toMatchObject({
      kind: 'question',
      problem: undefined,
    })
    controller.navigatePlanTree(false)
    expect(list).toHaveBeenCalledTimes(1)
    controller.closeFavoriteFolder()
    expect(controller.state.selectedOfficialPlanSlug).toBe('top-75')
    expect(names()).toEqual(['面试准备', '精选 75'])
    controller.setQuery('专项')
    expect(names()).toEqual(['专项', 'SQL 入门'])
    controller.setQuery('不存在')
    expect(names()).toEqual([])
  })

  it('preserves sibling branches and selects the correct occurrence of a shared question', async () => {
    const base = {
      catalog,
      slug: 'a',
      name: '题单 A',
      questions: [{ slug: 'two-sum', title: 'Two Sum' }],
      questionCount: 1,
      writable: false as const,
    }
    const loadDetail = vi.fn(async () => ({
      ok: true,
      value: { id: 1, slug: 'two-sum', title: 'Two Sum', statement: '...', fetchedAt: 1 },
    }))
    const controller = createAppController({
      gateway: { loadDetail } as unknown as LeetCodeGateway,
      officialGateway: { list: async () => [base, { ...base, slug: 'b', name: '题单 B' }] },
    })
    controller.state.problems = [
      {
        id: 1,
        slug: 'two-sum',
        title: 'Two Sum',
        localizedTitle: '两数之和',
        difficulty: 'Easy',
        acceptance: null,
        solveStatus: 'unsolved',
        starred: false,
        identityStatus: 'provisional',
      },
    ]
    await controller.showOfficialPlans()
    const names = () => controller.visibleOfficialPlans().map((row) => row.name)
    await controller.openOfficialPlan('a')
    await controller.openOfficialPlan('b')
    expect(names()).toEqual(['面试准备', '题单 A', '两数之和', '题单 B', '两数之和'])
    const rows = controller.visibleOfficialPlans()
    expect(new Set(rows.map((row) => row.slug)).size).toBe(rows.length)
    expect(loadDetail).not.toHaveBeenCalled()
    const second = rows[4]!.slug
    await controller.openOfficialPlan(second)
    expect(loadDetail).toHaveBeenCalledTimes(1)
    expect(controller.state.selectedOfficialPlanSlug).toBe(second)
    expect(controller.state.selectedProblemId).toBe(1)
    expect(controller.state.details.get(1)?.slug).toBe('two-sum')
    expect(names()).toHaveLength(5)
    controller.closeFavoriteFolder()
    expect(controller.state.selectedOfficialPlanSlug).toBe('b')
    expect(controller.state.selectedProblemId).toBeNull()
    await controller.openOfficialPlan('a')
    expect(names()).toEqual(['面试准备', '题单 A', '题单 B', '两数之和'])
    await controller.openOfficialPlan('catalog:prep')
    expect(names()).toEqual(['面试准备'])
    await controller.openOfficialPlan('catalog:prep')
    expect(names()).toEqual(['面试准备', '题单 A', '题单 B', '两数之和'])
    controller.moveSelection(3)
    expect(controller.state.selectedProblemId).toBe(1)
    await controller.openOfficialPlan('b')
    expect(names()).toEqual(['面试准备', '题单 A', '题单 B'])
    expect(controller.state.selectedProblemId).toBeNull()
    expect(await controller.openOfficialPlan(second)).toBe(false)
  })
})
