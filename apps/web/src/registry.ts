// Everything the site knows about components comes from their own folders:
// meta.ts (docs) and demo.tsx (live preview).
import type { ComponentType } from 'react'
import { CATEGORIES, type Category } from '../../../packages/antics/src/categories'
import { inWindow } from '../../../packages/antics/src/core'
import type { AnticMeta } from '../../../packages/antics/src/types'

export type { AnticMeta, Category }
export { CATEGORIES }

const metaModules = import.meta.glob<{ meta: AnticMeta }>('../../../packages/antics/src/components/*/meta.ts', { eager: true })
const demoModules = import.meta.glob<{ default: ComponentType }>('../../../packages/antics/src/components/*/demo.tsx')

export interface Antic extends AnticMeta {
  loadDemo?: () => Promise<{ default: ComponentType }>
  categoryTitle: string
  isNew: boolean
  inSeason: boolean
  /** Lower-cased text the search runs over. */
  haystack: string
}

const order = new Map(CATEGORIES.map((c, i) => [c.id, i]))
const title = new Map(CATEGORIES.map((c) => [c.id, c.title]))
const metas = Object.entries(metaModules).filter(([, mod]) => mod.meta?.slug)

const version = (v?: string) => (v ?? '0.1.0').split('.').map(Number)
const newer = (a?: string, b?: string) => {
  const [x, y] = [version(a), version(b)]
  return x[0] - y[0] || x[1] - y[1] || x[2] - y[2]
}
/** The newest version any component shipped in: those are the "New" ones. */
export const LATEST = metas.map(([, m]) => m.meta.since).reduce<string | undefined>((a, b) => (newer(b, a) > 0 ? b : a), '0.1.0') ?? '0.1.0'

export const ANTICS: Antic[] = metas
  .map(([path, mod]) => {
    const meta = mod.meta
    const categoryTitle = title.get(meta.category) ?? meta.category
    return {
      ...meta,
      loadDemo: demoModules[path.replace(/meta\.ts$/, 'demo.tsx')],
      categoryTitle,
      isNew: LATEST !== '0.1.0' && (meta.since ?? '0.1.0') === LATEST,
      inSeason: !!meta.season && inWindow(meta.season.from, meta.season.to),
      haystack: [meta.title, meta.slug, meta.tags.join(' '), categoryTitle, meta.season?.label, meta.interaction.join(' '), meta.description]
        .join(' ')
        .toLowerCase(),
    }
  })
  .sort((a, b) => (order.get(a.category) ?? 99) - (order.get(b.category) ?? 99) || a.title.localeCompare(b.title))

export const bySlug = new Map(ANTICS.map((a) => [a.slug, a]))

export const GROUPS: { category: Category; items: Antic[] }[] = CATEGORIES.map((category) => ({
  category,
  items: ANTICS.filter((a) => a.category === category.id),
})).filter((g) => g.items.length > 0)

export const IN_SEASON = ANTICS.filter((a) => a.inSeason)
export const NEW = ANTICS.filter((a) => a.isNew)

/** Tags used by at least two components, most used first. */
export const TAGS: { tag: string; count: number }[] = [...ANTICS.flatMap((a) => a.tags).reduce((m, t) => m.set(t, (m.get(t) ?? 0) + 1), new Map<string, number>())]
  .map(([tag, count]) => ({ tag, count }))
  .filter((t) => t.count > 1)
  .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))

/* ---------- search ---------- */

/** 0 means no match. Every word of the query has to match something. */
export function score(a: Antic, query: string): number {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean)
  if (!words.length) return 1
  const name = a.title.toLowerCase()
  let total = 0
  for (const w of words) {
    let s = 0
    if (name === w) s = 100
    else if (name.startsWith(w)) s = 70
    else if (name.split(/[\s-]+/).some((part) => part.startsWith(w))) s = 55
    else if (name.includes(w) || a.slug.includes(w)) s = 40
    else if (a.tags.includes(w)) s = 32
    else if (a.tags.some((t) => t.includes(w))) s = 22
    else if (a.categoryTitle.toLowerCase().includes(w)) s = 14
    else if (a.haystack.includes(w)) s = 8
    if (!s) return 0
    total += s
  }
  return total + (a.inSeason ? 4 : 0) + (a.isNew ? 2 : 0)
}

export function search(query: string, list: Antic[] = ANTICS): Antic[] {
  return list
    .map((a) => ({ a, s: score(a, query) }))
    .filter((r) => r.s > 0)
    .sort((x, y) => y.s - x.s || x.a.title.localeCompare(y.a.title))
    .map((r) => r.a)
}

export type Sort = 'featured' | 'new' | 'az'

export function sorted(list: Antic[], sort: Sort): Antic[] {
  const out = [...list]
  if (sort === 'az') return out.sort((a, b) => a.title.localeCompare(b.title))
  if (sort === 'new') return out.sort((a, b) => newer(b.since, a.since) || a.title.localeCompare(b.title))
  // featured: in season first, then new, then the usual category order
  const rank = (a: Antic) => (a.inSeason ? 0 : a.isNew ? 1 : 2)
  return out.sort((a, b) => rank(a) - rank(b))
}

/** Components that share the most tags with this one, same category breaking ties. */
export function related(a: Antic, n = 3): Antic[] {
  return ANTICS.filter((o) => o !== a)
    .map((o) => ({ o, s: o.tags.filter((t) => a.tags.includes(t)).length * 2 + (o.category === a.category ? 1 : 0) }))
    .filter((r) => r.s > 1)
    .sort((x, y) => y.s - x.s)
    .slice(0, n)
    .map((r) => r.o)
}
