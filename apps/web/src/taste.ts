// What this visitor told us and which components they hearted. Lives in their
// own browser; only the hearts are also counted, without a name (likes.ts).
import { useState } from 'react'
import { vote } from './likes'
import { MOMENTS, PLACES, star, type Moment, type Place } from './moments'
import { ANTICS, bySlug, type Antic } from './registry'

export interface Taste {
  moments: Moment[]
  places: Place[]
  kept: string[]
}

const KEY = 'antics:taste'
const list = <T extends string>(v: unknown, known: (x: T) => boolean): T[] => (Array.isArray(v) ? v.filter(known) : [])

export function read(): Taste {
  let t: Partial<Taste> = {}
  try {
    t = JSON.parse(localStorage.getItem(KEY) ?? '{}') ?? {}
  } catch {
    /* private window, or not ours */
  }
  return {
    moments: list<Moment>(t.moments, (x) => MOMENTS.some((m) => m.id === x)),
    places: list<Place>(t.places, (x) => PLACES.some((p) => p.id === x)),
    kept: list<string>(t.kept, (x) => bySlug.has(x)),
  }
}

export function useTaste() {
  const [taste, set] = useState(read)
  const flip = (key: keyof Taste, value: string) => {
    const now = taste[key] as string[]
    const next = { ...taste, [key]: now.includes(value) ? now.filter((x) => x !== value) : [...now, value] }
    set(next)
    if (key === 'kept') vote(value, next.kept.includes(value))
    try {
      localStorage.setItem(KEY, JSON.stringify(next))
    } catch {
      /* it just is not remembered */
    }
  }
  return { taste, flip }
}
export type TasteState = ReturnType<typeof useTaste>

/** The answers split the catalogue into what fits every answer and what comes close. Hearts decide the order. */
export function pick({ moments, places, kept }: Taste) {
  const fits: { antic: Antic; why: string }[] = []
  const close: { antic: Antic; why: string }[] = []
  const hearts = kept.map((slug) => bySlug.get(slug)!)
  const ranked = ANTICS.map((antic) => {
    let near = 0
    let like: Antic | undefined
    for (const h of hearts) {
      if (h === antic) continue
      const shared = h.tags.filter((t) => antic.tags.includes(t)).length
      if (shared > near) [near, like] = [shared, h]
    }
    return { antic, near, like, score: near + star(antic.slug) + (antic.inSeason ? 0.5 : 0) }
  }).sort((a, b) => b.score - a.score)
  for (const { antic, near, like } of ranked) {
    const place = PLACES.find((p) => places.includes(p.id) && antic.places.includes(p.id))
    const m = moments.includes(antic.moment)
    const why = near > 0 ? `Like ${like!.title}` : place ? place.goes : antic.momentTitle
    const asked = moments.length + places.length > 0
    if (asked && (m || !moments.length) && (place || !places.length)) fits.push({ antic, why })
    else if (near > 0 || (asked && (m || place))) close.push({ antic, why })
  }
  return { fits, close }
}
