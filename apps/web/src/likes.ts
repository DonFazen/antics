// How many people like each component. The numbers come from /api/likes; without it the site just shows none.
import { useSyncExternalStore } from 'react'

type Counts = Record<string, number>
const COUNTS = 'antics:counts'
const SENT = 'antics:sent'
const ID = 'antics:id'
/** Below this a number says more about the site's age than about the component. */
export const SHOW_FROM = 3

const load = <T>(key: string, other: T): T => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null') ?? other
  } catch {
    return other
  }
}
const save = (key: string, value: unknown) => {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {
    /* it just is not remembered */
  }
}

let counts = load<Counts>(COUNTS, {})
/** The numbers from last time decide this visit's order, so nothing shuffles while you look at it. */
const before = counts
const most = Math.max(10, ...Object.values(before))
/** 0 to 1: how liked a component is next to the most liked one. */
export const popularity = (slug: string) => (before[slug] ?? 0) / most

const heard = new Set<() => void>()
const set = (next: Counts) => {
  counts = next
  heard.forEach((f) => f())
}
export const useLikes = (slug: string) =>
  useSyncExternalStore(
    (f) => (heard.add(f), () => heard.delete(f)),
    () => counts[slug] ?? 0,
  )

async function send(slug: string, on: boolean) {
  let id = load(ID, '')
  if (!id) save(ID, (id = crypto.randomUUID()))
  const r = await fetch('/api/likes', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug, id, on }), keepalive: true }).catch(() => null)
  if (!r?.ok) return false
  const sent = load<string[]>(SENT, []).filter((s) => s !== slug)
  save(SENT, on ? [...sent, slug] : sent)
  return true
}

export function vote(slug: string, on: boolean) {
  set({ ...counts, [slug]: Math.max(0, (counts[slug] ?? 0) + (on ? 1 : -1)) })
  void send(slug, on)
}

/** Fetch the numbers, then pass on likes that never arrived (made offline, or before likes were counted). */
export async function startLikes(kept: string[]) {
  const r = await fetch('/api/likes').catch(() => null)
  const fresh = r?.ok ? await r.json().catch(() => null) : null
  if (!fresh) return
  set(fresh)
  save(COUNTS, fresh)
  const sent = load<string[]>(SENT, [])
  for (const slug of kept) if (!sent.includes(slug) && !(await send(slug, true))) break
}
