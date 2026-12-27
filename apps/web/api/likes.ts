// GET  /api/likes            { "snow-pile": 12, … } most liked first; ?days=7 or ?days=30 for recent ones
// POST /api/likes            { slug, id, on }   like or unlike. `id` is random and made in the browser.
import { createHash } from 'node:crypto'
import { configured, counts, db, type Like, type Limit } from './_db.js'

const PER_DAY = 300 // votes from one address
const hash = (s: string) => createHash('sha256').update(s).digest('base64url').slice(0, 22)
const json = (body: unknown, status: number, cache = 'no-store') => Response.json(body, { status, headers: { 'Cache-Control': cache } })

export async function GET(request: Request) {
  // without a database the site simply shows no numbers
  if (!configured()) return json({}, 200, 'public, max-age=0, s-maxage=60')
  const days = Number(new URL(request.url).searchParams.get('days'))
  try {
    return json(await counts(days === 7 || days === 30 ? days : undefined), 200, 'public, max-age=0, s-maxage=60, stale-while-revalidate=600')
  } catch (e) {
    console.error('likes: read failed', (e as Error).name)
    return json({}, 200)
  }
}

export async function POST(request: Request) {
  if (!configured()) return json({ error: 'off' }, 503)
  const site = request.headers.get('sec-fetch-site')
  if (site && site !== 'same-origin') return json({ error: 'origin' }, 403)
  const body = (await request.json().catch(() => null)) as { slug?: unknown; id?: unknown; on?: unknown } | null
  const { slug, id, on } = body ?? {}
  if (typeof slug !== 'string' || !/^[a-z0-9][a-z0-9-]{2,59}$/.test(slug) || typeof id !== 'string' || !/^[\w-]{16,64}$/.test(id) || typeof on !== 'boolean') return json({ error: 'bad request' }, 400)
  try {
    const store = await db()
    // the address is only kept as a hash that changes daily, to stop one machine voting all day
    const ip = request.headers.get('x-real-ip') ?? 'local'
    const day = new Date().toISOString().slice(0, 10)
    const limit = await store
      .collection<Limit>('limits')
      .findOneAndUpdate({ _id: hash(`${day}${ip}${process.env.MONGODB_URI}`) }, { $inc: { n: 1 }, $setOnInsert: { at: new Date() } }, { upsert: true, returnDocument: 'after' })
    if (limit && limit.n > PER_DAY) return json({ error: 'slow down' }, 429)
    const likes = store.collection<Like>('likes')
    const _id = `${slug}:${hash(id)}`
    if (on) await likes.updateOne({ _id }, { $setOnInsert: { slug, at: new Date() } }, { upsert: true })
    else await likes.deleteOne({ _id })
    return json({ ok: true }, 200)
  } catch (e) {
    console.error('likes: write failed', (e as Error).name)
    return json({ error: 'try again' }, 503)
  }
}
