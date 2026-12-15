import type { FavoriteFolder } from '../domain/favorite'
import type { OfficialStudyPlan } from '../infrastructure/officialStudyPlans'

export type StudyPlanRow =
  | (FavoriteFolder & { kind: 'catalog'; expanded: boolean; count: number })
  | (OfficialStudyPlan & { kind: 'plan'; parent: string; last: boolean })

export function studyPlanTree(
  plans: readonly OfficialStudyPlan[],
  query: string,
  collapsed: ReadonlySet<string>,
): StudyPlanRow[] {
  const needle = query.normalize('NFKC').toLowerCase().trim()
  const groups = new Map<string, OfficialStudyPlan[]>()
  for (const plan of plans) {
    const text = `${plan.catalog.name} ${plan.name} ${plan.slug}`
    if (!text.normalize('NFKC').toLowerCase().includes(needle)) continue
    // Catalog IDs cannot collide with the API's alphanumeric plan slugs.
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
      writable: false,
      questions: [],
    })
    if (expanded)
      group.forEach((plan, index) =>
        rows.push({ ...plan, kind: 'plan', parent: slug, last: index === group.length - 1 }),
      )
  }
  return rows
}
