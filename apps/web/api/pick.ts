// The moving pictures in the README. The README never changes; these addresses do:
//   /api/pick?slot=season|day|week|month|liked           sends the GIF
//   /api/pick?slot=season|day|week|month|liked&go=1      opens that component on the site
import { configured, counts } from './_db.js'

const GIFS = 'https://raw.githubusercontent.com/sumithprabhu/antics/main/.github/assets/'

/** What leads the README and when, "MM-DD" both ends. The first match wins. */
const SEASONS: [from: string, to: string, slug: string][] = [
  ['12-27', '01-02', 'keystroke-firework-show'],
  ['01-20', '02-20', 'firecracker-string-pop'],
  ['03-01', '03-31', 'holi-typing-puffs'],
  ['12-01', '02-28', 'snow-pile'],
]

/** Everything with a GIF that suits any day of the year. */
const ANY_DAY = [
  'confetti-lands-on-ui',
  'lanyard-id-badge',
  'scratch-card-reveal',
  'mystery-egg-crack',
  'peel-sticker-card',
  'domino-topple-text',
  'birthday-candle-blowout',
  'ripple-pond-click',
  'popper-string-pull',
  'grid-snake-game',
  'plate-smash-doorstep',
]

export function choose(slot: string, now: Date, top: string[] = []): string {
  const md = now.toISOString().slice(5, 10)
  const day = Math.floor(now.getTime() / 864e5)
  const week = Math.floor((day + 3) / 7) // turns over on Monday
  const n = ANY_DAY.length
  const today = day % n
  // never the same one twice in the README: each slot steps past the ones before it
  const weekly = (week * 5) % n
  const taken = new Set<string>()
  const free = (i: number) => {
    while (taken.has(ANY_DAY[i % n])) i++
    taken.add(ANY_DAY[i % n])
    return ANY_DAY[i % n]
  }
  const season = SEASONS.find(([a, b]) => (a <= b ? md >= a && md <= b : md >= a || md <= b))?.[2] ?? free(now.getUTCMonth() * 3)
  taken.add(season)
  const thisWeek = free(weekly)
  const thisDay = free(today)
  const month = free(now.getUTCMonth() * 3 + 1)
  // too few likes to say: the month's pick stands in
  const liked = top[0] ?? month
  return { season, week: thisWeek, day: thisDay, month, liked }[slot] ?? season
}

export async function GET(request: Request) {
  const q = new URL(request.url).searchParams
  const slot = q.get('slot') ?? 'season'
  let top: string[] = []
  if (slot === 'liked' && configured()) {
    const withGif = new Set([...ANY_DAY, ...SEASONS.map((s) => s[2])])
    top = await counts(30).then(
      (c) => Object.keys(c).filter((s) => c[s] >= 3 && withGif.has(s)),
      () => [],
    )
  }
  const slug = choose(slot, new Date(), top)
  return new Response(null, {
    status: 302,
    // GitHub keeps its own copy of pictures: ask it to look again
    headers: { Location: q.has('go') ? `/discover/${slug}` : `${GIFS}${slug}.gif`, 'Cache-Control': 'public, max-age=0, s-maxage=300' },
  })
}
