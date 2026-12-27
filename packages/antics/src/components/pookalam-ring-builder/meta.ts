import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pookalam-ring-builder',
  name: 'PookalamRingBuilder',
  title: 'Pookalam Ring Builder',
  category: 'asian-festivals',
  goes: ['card', 'page'],
  catalogId: 'M0028',
  description:
    'An Onam flower carpet around an avatar or logo. Tap a basket and its petals pour out and lay the next ring in that colour. Drag through the carpet to scatter the petals, then lay the gaps again. Finish the last ring and a wave runs through the whole carpet.',
  tags: ['onam', 'flowers', 'petals', 'avatar', 'build'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'hover', 'keys'],
  reducedMotion: 'Rings appear and are swept away at once, without flying petals.',
  season: { from: '08-15', to: '09-15', label: 'Onam' },
  maxObjects: 620,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What sits in the middle: an avatar, a logo, a number.' },
    { name: 'petalColors', type: 'string[]', default: '["#ff8a1f","#ffd12e","#e8317a","#fff6e8","#8a3ffc"]', description: 'One basket of petals per colour.' },
    { name: 'rings', type: 'number', default: '8', range: [3, 9, 1], description: 'Rings in a finished carpet.' },
    { name: 'startRings', type: 'number', default: '3', description: 'Rings already laid when it first appears.' },
    { name: 'hole', type: 'number', default: '34', range: [16, 50, 1], description: 'Radius left free in the middle, in px.' },
    { name: 'ringWidth', type: 'number', default: '12', range: [8, 14, 1], description: 'Width of one ring in px.' },
    { name: 'basketColor', type: 'string', default: '"#b9834a"', description: 'Colour of the baskets.' },
    { name: 'onComplete', type: '() => void', description: 'Called when the last ring is complete.' },
    ...COMMON_PROPS,
  ],
  usage: `<PookalamRingBuilder startRings={3}>
  <Avatar />
</PookalamRingBuilder>`,
  tryIt: 'Tap the baskets to lay the rings, then drag across the carpet to scatter it.',
  since: '0.4.0',
}
