import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pointer-chaser-critter',
  name: 'PointerChaserCritter',
  title: 'Pointer Chaser Critter',
  category: 'cursor-toys',
  catalogId: 'M0758',
  description:
    'A small winged puffball naps in the corner of the wrapped area. Move the pointer in and it flits after it, overshooting on sharp turns, then hovers a little way off and dozes when you stop. Creep up and poke it and it puffs up and darts away.',
  tags: ['cursor', 'companion', 'creature', 'follow', 'spring'],
  tech: 'canvas',
  interaction: ['move', 'click'],
  reducedMotion: 'The critter stays asleep in its corner and does not follow.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the critter lives in.' },
    { name: 'color', type: 'string', default: '"#ffb347"', description: 'Body colour.' },
    { name: 'ink', type: 'string', default: '"#20232e"', description: 'Colour of the eyes and the thin outline.' },
    { name: 'size', type: 'number', default: '11', description: 'Body radius in px.' },
    { name: 'gap', type: 'number', default: '34', description: 'How far from the pointer it hovers, in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<PointerChaserCritter>
  <Dashboard />
</PointerChaserCritter>`,
  tryIt: 'Move the cursor around the box and the critter in the corner wakes and chases it. Hold still, creep up slowly and click it.',
  since: '0.2.0',
}
