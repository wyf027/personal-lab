import type { ProblemSummary } from '../domain/problem'
import type {
  OfficialStudyPlan,
  OfficialStudyPlanQuestion,
} from '../infrastructure/officialStudyPlans'

export type StudyPlanRow =
  | { kind: 'catalog'; slug: string; name: string; expanded: boolean; count: number }
  | (OfficialStudyPlan & { kind: 'plan'; parent: string; last: boolean; expanded: boolean })
  | {
      kind: 'question'
      slug: string
      name: string
      parent: string
      last: boolean
      lastPlan: boolean
      problem: ProblemSummary | undefined
    }

const titleKey = (title: string) => title.normalize('NFKC').trim().toLowerCase()

// Older CLI lists have no slug. Only use their title when a slug is unavailable.
export function questionLookup(problems: readonly ProblemSummary[]) {
  const bySlug = new Map<string, ProblemSummary>()
  const byTitle = new Map<string, ProblemSummary>()
  for (const problem of problems) {
    const index = problem.slug ? bySlug : byTitle
    const key = problem.slug ?? titleKey(problem.title)
    if (!index.has(key)) index.set(key, problem)
  }
  return (question: OfficialStudyPlanQuestion) => {
    const match = bySlug.get(question.slug) ?? byTitle.get(titleKey(question.title))
    return match && !match.slug ? { ...match, slug: question.slug } : match
  }
}

export function studyPlanTree(
  plans: readonly OfficialStudyPlan[],
  query: string,
  collapsed: ReadonlySet<string>,
  expandedPlans: ReadonlySet<string>,
  lookup: (question: OfficialStudyPlanQuestion) => ProblemSummary | undefined,
): StudyPlanRow[] {
  const needle = titleKey(query)
  const groups = new Map<string, OfficialStudyPlan[]>()
  for (const plan of plans) {
    const text = `${plan.catalog.name} ${plan.name} ${plan.slug}`
    if (!titleKey(text).includes(needle)) continue
    const key = 'catalog:' + plan.catalog.slug
    const group = groups.get(key)
    if (group) group.push(plan)
    else groups.set(key, [plan])
  }
  const rows: StudyPlanRow[] = []
  for (const [slug, group] of groups) {
    const expanded = !collapsed.has(slug)
    rows.push({
      kind: 'catalog',
      slug,
      name: group[0]!.catalog.name,
      count: group.length,
      expanded,
    })
    if (!expanded) continue
    group.forEach((plan, index) => {
      const lastPlan = index === group.length - 1
      const open = expandedPlans.has(plan.slug)
      rows.push({ ...plan, kind: 'plan', parent: slug, last: lastPlan, expanded: open })
      if (!open) return
      plan.questions.forEach((question, i) => {
        const problem = lookup(question)
        rows.push({
          kind: 'question',
          slug: `question:${plan.slug}:${question.slug}:${i}`,
          name: problem?.localizedTitle ?? problem?.title ?? question.title,
          parent: plan.slug,
          lastPlan,
          last: i === plan.questions.length - 1,
          problem,
        })
      })
    })
  }
  return rows
}
