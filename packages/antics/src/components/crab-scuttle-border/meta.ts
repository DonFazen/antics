import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'crab-scuttle-border',
  name: 'CrabScuttleBorder',
  title: 'Crab Scuttle Border',
  category: 'easter-eggs',
  goes: ['card', 'bar', 'input'],
  catalogId: 'M0331',
  description:
    'A crab scuttles along the top of a card and puts its claws up at the cursor. Press it and it pinches on and dangles, legs going, until you let go; dropped on its back it has to flip itself over. Drag a shell onto it and it wears it, and ducks inside when you rush at it.',
  tags: ['crab', 'beach', 'pet', 'shell', 'dangle', 'cursor'],
  tech: 'canvas',
  interaction: ['press and hold', 'drag', 'throw', 'move'],
  reducedMotion: 'The crab stays put and only raises its claws. It can still be moved and given a shell.',
  maxObjects: 5,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar whose top edge the crab lives on.' },
    { name: 'size', type: 'number', default: '64', range: [36, 96, 2], description: 'Width of the crab in px.' },
    { name: 'color', type: 'string', default: '"#f0563f"', description: 'Crab colour.' },
    { name: 'shellColors', type: 'string[]', default: '["#f3c98b","#8fc7e8"]', description: 'One shell is laid out per colour, up to 4.' },
    { name: 'speed', type: 'number', default: '1', range: [0.3, 3, 0.1], description: 'Walking speed.' },
    { name: 'nerve', type: 'number', default: '130', range: [40, 260, 10], description: 'How close the cursor gets, in px, before the claws go up.' },
    { name: 'onShell', type: '(index: number) => void', description: 'Called when the crab puts on a shell, with its number.' },
    ...COMMON_PROPS,
  ],
  usage: `<CrabScuttleBorder>
  <Card />
</CrabScuttleBorder>`,
  tryIt: 'Press the crab and swing it about, let go to drop it, then drag a shell onto its back.',
  since: '0.4.0',
}
