import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'hail-bounce-clatter',
  name: 'HailBounceClatter',
  title: 'Hail Bounce Clatter',
  category: 'seasons',
  goes: ['card', 'input', 'bar'],
  catalogId: 'M0300',
  since: '0.4.0',
  description:
    'Hailstones clatter onto the top of your card, bounce high, knock into each other, pile up and melt away. Bat them out of the air with the cursor, or thump the card and everything lying on it leaps.',
  tags: ['winter', 'hail', 'ice', 'bounce', 'physics'],
  tech: 'canvas',
  interaction: ['hover', 'swat', 'click'],
  reducedMotion: 'A few still stones on the ledge. Clicking clears them.',
  season: { from: '11-01', to: '02-28', label: 'Winter' },
  maxObjects: 150,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the hail lands on.' },
    { name: 'rate', type: 'number', default: '10', description: 'Stones per second. 0 stops the shower.', range: [0, 20, 1] },
    { name: 'size', type: 'number', default: '13', description: 'Biggest stone radius in px.', range: [5, 18, 1] },
    { name: 'bounce', type: 'number', default: '0.6', description: 'How bouncy the stones are.', range: [0, 0.85, 0.05] },
    { name: 'melt', type: 'number', default: '12', description: 'Seconds a stone lasts before it has melted.', range: [2, 30, 1] },
    { name: 'maxStones', type: 'number', default: '70', description: 'Most stones at once.', range: [5, 90, 5] },
    { name: 'color', type: 'string', default: '"#dff1ff"', description: 'Ice colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<HailBounceClatter rate={10}>
  <Card />
</HailBounceClatter>`,
  tryIt: 'Swat the stones with the cursor, then click the card to make the pile jump.',
}
