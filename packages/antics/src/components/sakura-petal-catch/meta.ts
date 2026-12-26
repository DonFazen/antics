import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sakura-petal-catch',
  name: 'SakuraPetalCatch',
  title: 'Petal Catch',
  category: 'asian-festivals',
  catalogId: 'M0082',
  description:
    'Cherry petals drift down past whatever you wrap. A quick cursor pushes them away on the air it stirs, so catching one takes a slow, gentle approach. Caught petals glide into a pressed-flower row along the top edge; fill the row and a gust carries it off.',
  tags: ['hanami', 'sakura', 'petals', 'gentle', 'collect'],
  tech: 'canvas',
  interaction: ['hover slowly', 'swipe'],
  reducedMotion: 'Nothing falls. A few still petals can be collected by resting the cursor on them; they jump straight into the row.',
  season: { from: '03-20', to: '04-20', label: 'Hanami, cherry blossom season (dates vary by year and place)' },
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element petals fall past. Caught petals are pressed along its top edge.' },
    { name: 'rate', type: 'number', default: '1.1', description: 'Petals per second.' },
    { name: 'goal', type: 'number', default: '12', description: 'Petals needed to fill the row, 3 to 24 (fewer on a narrow element).' },
    { name: 'size', type: 'number', default: '1', description: 'Scale of the petals.' },
    { name: 'color', type: 'string', default: '"#ffc4d8"', description: 'Petal colour.' },
    { name: 'accent', type: 'string', default: '"#f58fb4"', description: 'Second, deeper petal colour.' },
    { name: 'onCatch', type: '(count: number) => void', description: 'Called for each catch, with how many are in the row.' },
    { name: 'onFull', type: '() => void', description: 'Called when the row is full, just before the petals blow away.' },
    ...COMMON_PROPS,
  ],
  usage: `<SakuraPetalCatch from="03-20" to="04-20">
  <Card />
</SakuraPetalCatch>`,
  tryIt: 'Move the cursor slowly onto a falling petal to catch it. Move fast and you blow them away.',
  since: '0.2.0',
}
