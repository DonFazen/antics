import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'egg-roll-slope',
  name: 'EggRollSlope',
  title: 'Egg Roll',
  category: 'holidays',
  goes: ['page', 'card'],
  catalogId: 'M0193',
  description:
    'Painted eggs lie along the top of your cards. Push them and they wobble, roll off the edge and bounce from card to card. A hard landing cracks the shell and out hops a chick, which shakes itself and waddles off. A new egg drops in.',
  tags: ['easter', 'eggs', 'chick', 'physics', 'roll'],
  tech: 'canvas',
  interaction: ['hover', 'drag', 'throw', 'scroll', 'keys'],
  reducedMotion: 'The eggs lie still. They can be picked up and put down, and one that falls is replaced.',
  season: { from: '03-20', to: '04-20', label: 'Easter' },
  maxObjects: 102,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the eggs roll about in.' },
    { name: 'targets', type: 'string', default: '"[data-ledge]"', description: 'CSS selector, inside this area, of what they roll on.' },
    { name: 'count', type: 'number', default: '3', range: [1, 6, 1], description: 'How many eggs.' },
    { name: 'size', type: 'number', default: '50', range: [32, 72, 2], description: 'Length of an egg in px.' },
    { name: 'colors', type: 'string[]', default: '["#ff8fb1","#7cc6fe","#ffd166","#9be08a"]', description: 'Shell colours, used in turn.' },
    { name: 'bandColor', type: 'string', default: '"#ffffff"', description: 'Colour of the painted bands.' },
    { name: 'fragile', type: 'number', default: '0.6', range: [0, 1, 0.05], description: 'How easily they crack: 0 never, 1 at the smallest drop.' },
    { name: 'chickColor', type: 'string', default: '"#ffd43b"', description: 'Colour of the chicks.' },
    { name: 'onHatch', type: '() => void', description: 'Called when a chick hatches.' },
    ...COMMON_PROPS,
  ],
  usage: `<EggRollSlope>
  <Card data-ledge />
  <Card data-ledge />
</EggRollSlope>`,
  tryIt: 'Push the eggs off the edge and see what comes out.',
  since: '0.4.0',
}
