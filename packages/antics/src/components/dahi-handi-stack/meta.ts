import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'dahi-handi-stack',
  name: 'DahiHandiStack',
  title: 'Dahi Handi Pyramid',
  category: 'asian-festivals',
  goes: ['card', 'bar'],
  catalogId: 'M0043',
  description:
    'A clay pot of curd hangs from a garland above a card, and a little crowd waits underneath. Every tap sends one more leaping up onto a wobbling human pyramid. The last one reaches the pot and smashes it, curd runs down the card, and a new pot is hung.',
  tags: ['dahi-handi', 'pyramid', 'pot', 'splash', 'build'],
  tech: 'canvas',
  interaction: ['click', 'keys'],
  reducedMotion: 'Climbers appear in place. The splash is a still picture, and the next tap starts again.',
  season: { from: '08-10', to: '09-10', label: 'Dahi Handi' },
  maxObjects: 90,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the crowd stands on.' },
    { name: 'base', type: 'number', default: '3', range: [2, 4, 1], description: 'People in the bottom row. The pyramid narrows to one.' },
    { name: 'size', type: 'number', default: '1', range: [0.7, 1.1, 0.05], description: 'Size of the figures. 1 is about 41 px tall.' },
    { name: 'shirtColors', type: 'string[]', default: '["#ff5a4f","#ffb52e","#2fb8a6","#4f7dff","#c75bff"]', description: 'Shirt colours, used in turn.' },
    { name: 'potColor', type: 'string', default: '"#c4592d"', description: 'Colour of the clay pot.' },
    { name: 'curdColor', type: 'string', default: '"#fffdf4"', description: 'Colour of the curd.' },
    { name: 'onBreak', type: '() => void', description: 'Called when the pot breaks.' },
    ...COMMON_PROPS,
  ],
  usage: `<DahiHandiStack>
  <Card />
</DahiHandiStack>`,
  tryIt: 'Keep tapping the crowd. Each tap sends one more up, until the pot breaks.',
  since: '0.4.0',
}
