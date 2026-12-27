import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'butterfly-button-perch',
  name: 'ButterflyButtonPerch',
  title: 'Butterfly Button Perch',
  category: 'seasons',
  goes: ['page', 'card', 'button'],
  catalogId: 'M0265',
  since: '0.4.0',
  description:
    'Butterflies settle on your buttons and badges and slowly fan their wings. Hold the cursor still and they come one by one to sit on it, and you can carry them if you move gently. Rush at them, or click, and they burst into the air.',
  tags: ['spring', 'butterfly', 'cursor', 'perch', 'gentle'],
  tech: 'canvas',
  interaction: ['hold still', 'hover', 'click'],
  reducedMotion: 'Still butterflies sitting on the elements.',
  season: { from: '04-01', to: '06-30', label: 'Spring' },
  maxObjects: 14,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area they fly around in.' },
    { name: 'selector', type: 'string', default: '"button, a, input, [data-perch]"', description: 'Which elements inside they like to sit on, as a CSS selector.' },
    { name: 'count', type: 'number', default: '6', description: 'How many butterflies.', range: [1, 14, 1] },
    { name: 'size', type: 'number', default: '26', description: 'Wing length in px.', range: [12, 44, 1] },
    { name: 'speed', type: 'number', default: '150', description: 'Flying speed in px per second.', range: [60, 360, 10] },
    { name: 'shyness', type: 'number', default: '1', description: 'How easily they take fright. 0 is tame.', range: [0, 2, 0.1] },
    { name: 'wingColors', type: 'string[]', default: '["#ff9f2e","#4fa8ff","#ff6fae","#ffd84a","#8f7bff","#4fd6a4"]', description: 'Wing colours, used in turn.' },
    { name: 'onLand', type: '() => void', description: 'Called when one lands on the cursor.' },
    ...COMMON_PROPS,
  ],
  usage: `<ButterflyButtonPerch count={6}>
  <Hero />
</ButterflyButtonPerch>`,
  tryIt: 'Hold the cursor still in an empty spot until they land on it, then click.',
}
