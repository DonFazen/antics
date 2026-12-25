import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'jack-o-lantern-carver',
  name: 'JackOLanternCarver',
  title: "Jack-o'-Lantern Carver",
  category: 'holidays',
  catalogId: 'M0229',
  description:
    'A pumpkin sits on the top edge of whatever you wrap. Draw on it to carve a face; a candle inside flickers through the cuts and throws its glow onto the element below.',
  tags: ['halloween', 'pumpkin', 'drawing', 'glow', 'candle'],
  tech: 'canvas',
  interaction: ['press and drag', 'double-click'],
  reducedMotion: 'The candle glows steadily and no chips fly. Carving still works.',
  season: { from: '10-15', to: '11-01', label: 'Halloween' },
  maxObjects: 25,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the pumpkin sits on.' },
    { name: 'size', type: 'number', default: '120', description: 'Pumpkin width in px.' },
    { name: 'at', type: 'number', default: '0.5', description: 'Where along the top edge it sits, 0 (left) to 1 (right).' },
    { name: 'face', type: 'boolean', default: 'true', description: 'Start with a classic face already carved.' },
    { name: 'color', type: 'string', default: '"#ef7d22"', description: 'Pumpkin skin colour.' },
    { name: 'glow', type: 'string', default: '"#ffc24b"', description: 'Candle light colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<JackOLanternCarver from="10-15" to="11-01" at={0.8}>
  <Card />
</JackOLanternCarver>`,
  tryIt: 'Draw on the pumpkin to carve more into it. Double-click it for a fresh, uncarved pumpkin.',
}
