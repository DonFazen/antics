// How people look for a component: what is the moment, and where does it go?
import type { CategoryId, Place } from '../../../packages/antics/src/types'

export type Moment = 'season' | 'win' | 'wait' | 'broke' | 'fun'
export type { Place }

export const MOMENTS: { id: Moment; title: string; blurb: string }[] = [
  { id: 'season', title: 'Festivals & seasons', blurb: 'Snow, Diwali, Halloween, Lunar New Year. Sorted by what comes next.' },
  { id: 'win', title: 'Wins', blurb: 'Celebrations that land on the interface, not over it.' },
  { id: 'wait', title: 'Loading & waiting', blurb: 'Loaders you can fidget with while the real work happens.' },
  { id: 'broke', title: 'Errors & empty pages', blurb: 'Offline, 404 and empty states people actually enjoy.' },
  { id: 'fun', title: 'Just for fun', blurb: 'Buttons, text and cursors with physics, hidden tricks and a pet.' },
]

export const PLACES: { id: Place; title: string; goes: string }[] = [
  { id: 'button', title: 'Button', goes: 'Goes on a button' },
  { id: 'bar', title: 'Navbar or footer', goes: 'Goes on a navbar or footer' },
  { id: 'input', title: 'Input or form', goes: 'Goes on an input or form' },
  { id: 'card', title: 'Card', goes: 'Goes on a card' },
  { id: 'text', title: 'Text, badge or avatar', goes: 'Goes on text, a badge or an avatar' },
  { id: 'page', title: 'Whole page', goes: 'Covers a page or section' },
]

export const MOMENT_OF: Record<CategoryId, Moment> = {
  seasons: 'season',
  'asian-festivals': 'season',
  holidays: 'season',
  waiting: 'wait',
  downtime: 'broke',
  wins: 'win',
  'cursor-toys': 'fun',
  'easter-eggs': 'fun',
}

/** Anything not listed goes on a card. */
const P: Record<Place, string> = {
  button: 'cork-pop-button jelly-press-button khom-loi-release patang-firki-tether price-tag-slasher rate-limit-hot-button receipt-printer-roll confetti-lands-on-ui',
  bar: 'aurora-ribbon-header bird-perch-navbar navbar-icicle-row navbar-pet-creature navbar-string-lights papel-picado-header pride-flag-cloth star-river-link kash-grass-footer skipping-stone-flick route-bar-comet caught-up-sunrise-line live-status-neon-flicker firecracker-string-pop',
  input: 'falling-deleted-letters holi-typing-puffs snow-pile candle-burn-session lotus-breath-bloom bud-bloom-checkbox sloshing-liquid-slider form-stamp-approved strikethrough-pen-stroke aurora-ribbon-header desk-plant-growth',
  text: 'domino-topple-text plucked-rope-text counter-odometer-roll googly-eyes-avatar rare-badge-holo-tilt live-status-neon-flicker lanyard-id-badge anniversary-tree-rings strikethrough-pen-stroke daisy-petal-decider thinking-verb-reel weekly-dots-constellation tests-green-stadium-wave queue-line-shuffle',
  page: '404-digit-breakout 404-fridge-magnets offline-paper-plane offline-morse-key maintenance-pipe-puzzle maintenance-flap-board inbox-zero-zen-garden coming-soon-curtain-tug cheat-code-hud colour-word-flood comet-dust-trail crt-scanline-mode dungeon-map-sitemap hidden-item-hunt iron-filings-field logo-tap-gravity mirror-world-mode nineties-homepage-mode page-barrel-roll pointer-chaser-critter rage-click-soother ripple-pond-click scroll-wind-sway storm-cloud-drag countdown-fuse-spark advent-door-grid',
  card: '',
}

const where = new Map<string, Place[]>()
for (const [place, slugs] of Object.entries(P)) {
  for (const slug of slugs.split(' ').filter(Boolean)) where.set(slug, [...(where.get(slug) ?? []), place as Place])
}
export const placesOf = (slug: string): Place[] => where.get(slug) ?? ['card']

/** The ones that explain themselves in a second, best first. Everything else follows A to Z. */
const STARS =
  'snow-pile lanyard-id-badge gift-box-ribbon-pull peel-sticker-card dropzone-hungry-mouth owl-watch-eyes 404-zero-hoop snow-globe-card confetti-lands-on-ui typewriter-carriage-input sandcastle-stack-builder logo-tap-gravity cat-nap-card ink-splat-click maintenance-cone-bowling chocolate-box-grid duckling-row-follower mystery-egg-crack white-kurta-card xray-lens-hover star-pinata-swing spinner-hourglass-flip storage-full-suitcase navbar-pet-creature birthday-candle-blowout deep-keycap-button marigold-toran-navbar offline-paper-plane frog-lily-hop fetch-ball-companion scratch-card-reveal stackable-card-tower mela-giant-wheel googly-eyes-avatar goldfish-scoop-poi 404-digit-breakout'.split(' ')
const rank = new Map(STARS.map((slug, i) => [slug, 1 - i / 40]))
export const star = (slug: string) => rank.get(slug) ?? 0
