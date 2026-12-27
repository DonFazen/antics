import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'capsule-machine',
  name: 'CapsuleMachine',
  title: 'Capsule Machine',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  description:
    'A capsule machine with your team or contributors in it. Drag the handle all the way round, or just press it: a capsule drops, rolls out and pops open to show who you got. Everyone comes out once before anyone comes out twice.',
  tags: ['avatars', 'team', 'contributors', 'random', 'machine'],
  tech: 'svg',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'Pressing the handle shows the next person at once.',
  maxObjects: 17,
  props: [
    { name: 'people', type: '{ name: string; src?: string; href?: string }[]', description: 'Who can come out. With `href` the winner is a link; without a picture they show initials.' },
    { name: 'onReveal', type: '(index: number) => void', description: 'A capsule opened.' },
    { name: 'onSelect', type: '(index: number, event: MouseEvent) => void', description: 'The person who came out was clicked.' },
    { name: 'size', type: 'number', default: '380', range: [220, 400, 10], description: 'Width of the whole toy in px. It shrinks to fit.' },
    { name: 'color', type: 'string', default: '"#e5484d"', description: 'Colour of the machine.' },
    { name: 'trim', type: 'string', default: '"#ffd166"', description: 'Colour of the handle and trim.' },
    { name: 'colors', type: 'string[]', default: '["#ff5d6c","#3aa9ff","#f6b73c","#2fc59a","#9a6bff"]', description: 'Capsule colours, used in turn.' },
    { name: 'sign', type: 'string', default: '"Who made this?"', description: 'Text on the front of the machine.' },
    ...COMMON_PROPS,
  ],
  usage: `<CapsuleMachine
  people={[
    { name: 'Ines Moreau', src: '/ines.jpg', href: 'https://github.com/ines' },
    { name: 'Tom Okafor', href: 'https://github.com/tom' },
  ]}
/>`,
  tryIt: 'Drag the yellow handle all the way round, or just press it.',
  since: '0.4.0',
}
