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
  it('collapses categories, opens matching leaves, and restores the selection on return', async () => {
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
    expect(controller.state.favoritePage).toBe('questions')
    expect(list).toHaveBeenCalledTimes(1)
    controller.closeFavoriteFolder()
    expect(controller.state.selectedOfficialPlanSlug).toBe('top-75')
    expect(names()).toEqual(['面试准备', '精选 75'])
    controller.setQuery('专项')
    expect(names()).toEqual(['专项', 'SQL 入门'])
    controller.setQuery('不存在')
    expect(names()).toEqual([])
  })
})
