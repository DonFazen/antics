import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'empty-bin-pedal',
  name: 'EmptyBinPedal',
  title: 'Pedal Bin',
  category: 'downtime',
  goes: ['page', 'card'],
  catalogId: 'M0475',
  description:
    'A steel pedal bin for an empty trash view. Press it and the lid flips up and a moth flutters out; let go and it slams shut with a jump. A few paper balls lie on the floor, and the lid lifts by itself when you pick one up to throw in. Newly deleted items drop into the bin from above.',
  tags: ['empty state', 'trash', 'bin', 'throw', 'moth'],
  tech: 'canvas',
  interaction: ['press and hold', 'drag', 'throw', 'keys'],
  reducedMotion: 'The lid opens and closes at once, with no moth or bouncing.',
  maxObjects: 19,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your "trash is empty" message, shown above the bin.' },
    { name: 'count', type: 'number', default: '0', description: 'How many deleted items there are. When it grows, the new ones drop in.' },
    { name: 'onOpen', type: '() => void', description: 'Called when the pedal opens the lid.' },
    { name: 'onToss', type: '() => void', description: 'Called when a paper ball goes in.' },
    { name: 'balls', type: 'number', default: '3', range: [0, 6, 1], description: 'Paper balls lying about. A thrown one is replaced.' },
    { name: 'moth', type: 'boolean', default: 'true', description: 'A moth flies out of the empty bin.' },
    { name: 'color', type: 'string', default: '"#b9c3d4"', description: 'Bin colour.' },
    { name: 'pedalColor', type: 'string', default: '"#e8503a"', description: 'Pedal colour.' },
    { name: 'paperColor', type: 'string', default: '"#f7f1e1"', description: 'Paper colour.' },
    { name: 'height', type: 'number', default: '260', range: [220, 300, 10], description: 'Height of the scene in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<EmptyBinPedal count={deleted.length}>
  <h2>Nothing in the trash</h2>
</EmptyBinPedal>`,
  tryIt: 'Hold the bin to flip the lid, then throw a paper ball in.',
  since: '0.4.0',
}
