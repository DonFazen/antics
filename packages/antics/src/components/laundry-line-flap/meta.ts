import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'laundry-line-flap',
  name: 'LaundryLineFlap',
  title: 'Laundry Line Flap',
  category: 'seasons',
  goes: ['bar', 'card'],
  catalogId: 'M0309',
  since: '0.4.0',
  description:
    'A washing line is strung under your navbar with shirts, socks and towels flapping in the breeze. Pull the line down and let go and the whole wash bounces. Tug a piece and its pegs pop off: drop it back on the line to hang it up again, or let it fall and a clean one is hung.',
  tags: ['spring', 'laundry', 'cloth', 'breeze', 'rope'],
  tech: 'canvas',
  interaction: ['drag', 'pluck', 'throw'],
  reducedMotion: 'The washing hangs still and only moves while you hold it.',
  season: { from: '03-15', to: '06-15', label: 'Spring' },
  maxObjects: 160,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the line is strung under.' },
    { name: 'count', type: 'number', default: '5', description: 'Pieces of washing. Fewer are hung when there is no room.', range: [1, 8, 1] },
    { name: 'size', type: 'number', default: '78', description: 'Size of a shirt in px.', range: [44, 100, 2] },
    { name: 'breeze', type: 'number', default: '1', description: 'Strength of the breeze. 0 for still air.', range: [0, 3, 0.25] },
    { name: 'clothColors', type: 'string[]', default: '["#ff7a7a","#5cb8ff","#ffd166","#7bdcb5","#b79cff"]', description: 'Cloth colours, used in turn.' },
    { name: 'lineColor', type: 'string', default: '"#d9dfea"', description: 'Colour of the line.' },
    { name: 'pegColor', type: 'string', default: '"#e8b96a"', description: 'Colour of the pegs.' },
    ...COMMON_PROPS,
  ],
  usage: `<LaundryLineFlap count={5}>
  <Navbar />
</LaundryLineFlap>`,
  tryIt: 'Pull the line down and let go, then tug a shirt until its pegs pop off.',
}
