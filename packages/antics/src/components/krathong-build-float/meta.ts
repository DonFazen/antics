import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'krathong-build-float',
  name: 'KrathongBuildFloat',
  title: 'Krathong Build and Float',
  category: 'asian-festivals',
  goes: ['bar', 'card', 'input'],
  catalogId: 'M0103',
  description:
    'Build a little banana-leaf raft on the jetty: drag on leaves, flowers and a candle, as many as you like. Then lift the whole raft onto the river that runs along the top of your bar. It splashes in, bobs away on the current with its candle glowing, and you can tap the water to push it along.',
  tags: ['loy-krathong', 'river', 'flowers', 'candle', 'build'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'throw'],
  reducedMotion: 'Pieces and rafts go where you put them; the river is still and nothing drifts.',
  season: { from: '11-01', to: '11-30', label: 'Loy Krathong' },
  maxObjects: 111,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar or card the river runs along.' },
    { name: 'lotus', type: 'string', default: '"#ff7eb6"', description: 'Colour of the big lotus.' },
    { name: 'marigold', type: 'string', default: '"#ffb21e"', description: 'Colour of the marigolds.' },
    { name: 'leaf', type: 'string', default: '"#4caf50"', description: 'Colour of the folded banana leaves.' },
    { name: 'water', type: 'string', default: '"#1f6fb2"', description: 'Water colour.' },
    { name: 'current', type: 'number', default: '16', description: 'Speed of the current, in px per second.', range: [4, 60, 1] },
    { name: 'onLaunch', type: '(pieces: number) => void', description: 'Called when a raft is set on the water, with how many pieces it carries.' },
    ...COMMON_PROPS,
  ],
  usage: `<KrathongBuildFloat>
  <Navbar />
</KrathongBuildFloat>`,
  tryIt: 'Drag flowers and the candle onto the raft, then drop the raft in the river.',
  since: '0.4.0',
}
