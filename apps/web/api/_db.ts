// One Mongo client per server instance. The address is a secret and only ever comes from the environment.
import { MongoClient, type Db } from 'mongodb'

export interface Like {
  /** `slug:visitor`, so one browser counts once per component. */
  _id: string
  slug: string
  at: Date
}
export interface Limit {
  _id: string
  n: number
  at: Date
}

let ready: Promise<Db> | undefined

export const configured = () => !!process.env.MONGODB_URI

export function db(): Promise<Db> {
  ready ??= (async () => {
    const client = new MongoClient(process.env.MONGODB_URI!, { serverSelectionTimeoutMS: 5000, maxPoolSize: 3, maxIdleTimeMS: 30_000 })
    await client.connect()
    const it = client.db(process.env.MONGODB_DB || 'antics')
    await it.collection<Like>('likes').createIndex({ at: 1, slug: 1 })
    await it.collection<Limit>('limits').createIndex({ at: 1 }, { expireAfterSeconds: 172_800 })
    return it
  })().catch((e) => {
    ready = undefined // try again on the next request
    throw e
  })
  return ready
}

/** Likes per component, all time or over the last `days`. */
export async function counts(days?: number): Promise<Record<string, number>> {
  const since = days ? [{ $match: { at: { $gt: new Date(Date.now() - days * 864e5) } } }] : []
  const rows = await (await db())
    .collection<Like>('likes')
    .aggregate<{ _id: string; n: number }>([...since, { $group: { _id: '$slug', n: { $sum: 1 } } }, { $sort: { n: -1, _id: 1 } }, { $limit: 1000 }])
    .toArray()
  return Object.fromEntries(rows.map((r) => [r._id, r.n]))
}
