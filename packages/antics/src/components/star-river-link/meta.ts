import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'star-river-link',
  name: 'StarRiverLink',
  title: 'River of Stars Link',
  category: 'asian-festivals',
  catalogId: 'M0078',
  description:
    'A strip of night sky sits above a header, with a bright star at each end and the river of stars between them. Drag from one bright star to the other, threading as many small stars as you like on the way; once the two are joined the path shimmers, then the sky reshuffles.',
  tags: ['tanabata', 'stars', 'constellation', 'drag', 'night sky'],
  tech: 'canvas',
  interaction: ['drag'],
  reducedMotion: 'Stars do not twinkle and nothing shimmers. Dragging still draws the path, which stays put until the next drag.',
  season: { from: '07-01', to: '08-08', label: 'Tanabata (7 July, or early August in some regions)' },
  maxObjects: 24,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The header or bar the night sky sits above.' },
    { name: 'color', type: 'string', default: '"#ffe9b0"', description: 'Star colour. Pick a dark one on light pages.' },
    { name: 'accent', type: 'string', default: '"#8fd3ff"', description: 'Colour of the drawn path.' },
    { name: 'hold', type: 'number', default: '5', description: 'Seconds a finished path shimmers before the sky resets.' },
    { name: 'count', type: 'number', description: 'How many small stars, 3 to 60. By default it follows the width.' },
    { name: 'onLink', type: '(stars: number) => void', description: 'Called when the two bright stars are joined, with how many small stars the path passed through.' },
    ...COMMON_PROPS,
  ],
  usage: `<StarRiverLink from="07-01" to="08-08">
  <Header />
</StarRiverLink>`,
  tryIt: 'Press one of the two big stars and drag to the other, picking up small stars on the way.',
  since: '0.2.0',
}
