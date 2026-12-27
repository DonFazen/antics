import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'grass-edge-mow',
  name: 'GrassEdgeMow',
  title: 'Grass Edge Mow',
  category: 'seasons',
  goes: ['bar', 'card', 'input'],
  catalogId: 'M0341',
  description:
    'A strip of lawn grows along the top edge of a footer, with a mower parked on it. Drag the mower and it cuts: clippings fly, dandelion clocks burst and light and dark stripes follow the way you went. Cut the lot and it jumps for joy. Then it all grows back.',
  tags: ['grass', 'lawn', 'mower', 'summer', 'dandelion', 'footer'],
  tech: 'canvas',
  interaction: ['drag', 'press and hold', 'move'],
  reducedMotion: 'Nothing sways or flies about. The mower still cuts.',
  season: { from: '05-01', to: '08-31', label: 'Summer (northern hemisphere)' },
  maxObjects: 212,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The footer or card the lawn grows on.' },
    { name: 'height', type: 'number', default: '34', range: [14, 60, 1], description: 'Height of the uncut grass in px.' },
    { name: 'size', type: 'number', default: '78', range: [50, 120, 2], description: 'Length of the mower in px.' },
    { name: 'grassColors', type: 'string[]', default: '["#4e9f3d","#68b84a","#3d8a3a"]', description: 'Grass colours, mixed at random. The first also colours the turf.' },
    { name: 'mowerColor', type: 'string', default: '"#e5483c"', description: 'Mower colour.' },
    { name: 'dandelions', type: 'number', default: '2', range: [0, 8, 0.5], description: 'Dandelions per 100 px of lawn.' },
    { name: 'regrow', type: 'number', default: '14', range: [2, 60, 1], description: 'Seconds cut grass takes to grow back.' },
    { name: 'onMown', type: '() => void', description: 'Called when the whole lawn has been cut.' },
    ...COMMON_PROPS,
  ],
  usage: `<GrassEdgeMow>
  <Footer />
</GrassEdgeMow>`,
  tryIt: 'Drag the mower along the lawn, there and back, until every blade is cut.',
  since: '0.4.0',
}
