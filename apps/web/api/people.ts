// Everyone who has helped, from GitHub's list of contributors, kept for an hour. The owner is not on it.
//   /api/people              the list, for the home page
//   /api/people?n=0          the round picture of the first person, for the README
//   /api/people?n=0&go=1     opens their GitHub profile
const REPO = 'sumithprabhu/antics'
const AVATARS = 'https://avatars.githubusercontent.com/'

export interface Person {
  name: string
  src: string
  href: string
}

let kept: { at: number; list: Person[] } | undefined

async function people(): Promise<Person[]> {
  if (kept && Date.now() - kept.at < 36e5) return kept.list
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/contributors?per_page=100`, {
      headers: { accept: 'application/vnd.github+json', 'user-agent': 'antics-site' },
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) throw new Error(`GitHub said ${res.status}`)
    const all = (await res.json()) as { login: string; avatar_url: string; type: string }[]
    const list = all
      .filter((p) => p.type === 'User' && p.login !== REPO.split('/')[0] && /^[\w-]+$/.test(p.login) && p.avatar_url.startsWith(AVATARS))
      .map((p) => ({ name: p.login, src: `${p.avatar_url.split('?')[0]}?s=240`, href: `https://github.com/${p.login}` }))
    kept = { at: Date.now(), list }
    return list
  } catch (e) {
    // an old list is better than none
    if (kept) return kept.list
    throw e
  }
}

const HOUR = 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400'
const svg = (body: string, w: number, cache: string) =>
  new Response(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="112" viewBox="0 0 ${w} 112">${body}</svg>`, {
    headers: { 'content-type': 'image/svg+xml', 'cache-control': cache },
  })

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams
  const n = q.get('n')
  let list: Person[] = []
  let cache = HOUR
  try {
    list = await people()
  } catch {
    cache = 'public, max-age=0, s-maxage=60'
  }
  if (n === null) return Response.json(list, { headers: { 'cache-control': cache } })

  const p = list[Number(n)]
  if (q.get('go')) return new Response(null, { status: 302, headers: { location: p?.href ?? `https://github.com/${REPO}/graphs/contributors`, 'cache-control': cache } })
  // no such person yet: a picture one pixel wide
  if (!p) return svg('', 1, cache)
  try {
    const pic = await fetch(`${p.src.split('?')[0]}?s=112`, { signal: AbortSignal.timeout(5000) })
    const type = pic.headers.get('content-type') ?? ''
    if (!pic.ok || !/^image\/(png|jpeg|gif|webp)$/.test(type)) throw new Error('no picture')
    const data = Buffer.from(await pic.arrayBuffer()).toString('base64')
    return svg(`<clipPath id="c"><circle cx="56" cy="56" r="55"/></clipPath><image clip-path="url(#c)" width="112" height="112" preserveAspectRatio="xMidYMid slice" href="data:${type};base64,${data}"/>`, 112, cache)
  } catch {
    return svg(`<circle cx="56" cy="56" r="55" fill="#ffd166"/><text x="56" y="74" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="52" fill="#0b0d12">${p.name[0].toUpperCase()}</text>`, 112, 'public, max-age=0, s-maxage=60')
  }
}
