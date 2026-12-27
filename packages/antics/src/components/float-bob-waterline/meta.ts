import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'float-bob-waterline',
  name: 'FloatBobWaterline',
  title: 'Float Bob Waterline',
  category: 'seasons',
  goes: ['card', 'page'],
  catalogId: 'M0327',
  since: '0.4.0',
  description:
    'Water fills the lower half of a card and your chips float on it. Push one under and let go, and it shoots back out with a splash. Throw them, knock them into each other, or drag the cursor through the water to make waves. The chips are real buttons.',
  tags: ['summer', 'water', 'floating', 'chips', 'splash'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'hover'],
  reducedMotion: 'The chips sit still on flat water and can still be moved and clicked.',
  season: { from: '06-01', to: '08-31', label: 'Summer' },
  maxObjects: 100,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The container that fills with water.' },
    { name: 'items', type: 'string[]', default: '["Design","Travel","Music","Food"]', description: 'Labels of the floating chips.' },
    { name: 'level', type: 'number', default: '0.5', description: 'How full it is, 0 to 1.', range: [0.2, 0.8, 0.05] },
    { name: 'buoyancy', type: 'number', default: '2', description: 'How hard the water pushes the chips up.', range: [1, 3, 0.25] },
    { name: 'water', type: 'string', default: '"#1f8fff"', description: 'Water colour.' },
    { name: 'chipColors', type: 'string[]', default: '["#ffd23f","#ff6b6b","#3ecf8e","#c792ff","#ff9f45"]', description: 'Chip colours, used in turn.' },
    { name: 'radius', type: 'number', default: '14', description: 'Corner radius of the container in px, so the water fits it.', range: [0, 40, 1] },
    { name: 'onPick', type: '(item: string) => void', description: 'Called when a chip is clicked, not dragged.' },
    ...COMMON_PROPS,
  ],
  usage: `<FloatBobWaterline items={['Design', 'Travel', 'Music']} onPick={pick}>
  <Card />
</FloatBobWaterline>`,
  tryIt: 'Push a chip to the bottom and let go, then throw one across the water.',
}
