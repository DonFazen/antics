import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'mochi-stretch-puff',
  name: 'MochiStretchPuff',
  title: 'Mochi Stretch',
  category: 'asian-festivals',
  goes: ['button', 'bar', 'card'],
  catalogId: 'M0089',
  description:
    'A rice cake toasts on a tiny grill on top of a button. It puffs up while you hover, holds its breath and pops with a cloud of steam. Grab it and it stretches into a long gooey strand that thins and slaps back, or comes right off in your hand.',
  tags: ['new-year', 'food', 'stretchy', 'goo', 'steam'],
  tech: 'canvas',
  interaction: ['hover', 'drag'],
  reducedMotion: 'Hovering shows it puffed up and dragging still stretches and tears it, with no wobble or steam.',
  season: { from: '12-26', to: '01-15', label: 'Japanese New Year' },
  maxObjects: 51,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button the grill stands on.' },
    { name: 'color', type: 'string', default: '"#fff4df"', description: 'Colour of the rice cake.' },
    { name: 'toast', type: 'string', default: '"#c9782c"', description: 'Colour of the toasted crust.' },
    { name: 'size', type: 'number', default: '96', description: 'Width of the rice cake, in px.', range: [60, 130, 2] },
    { name: 'stretch', type: 'number', default: '150', description: 'How far it stretches before the strand snaps, in px.', range: [60, 170, 5] },
    { name: 'heat', type: 'number', default: '1.8', description: 'Seconds of heat until the bubble pops.', range: [0.4, 5, 0.1] },
    { name: 'face', type: 'boolean', default: 'true', description: 'Give it a little face.' },
    { name: 'onPop', type: '() => void', description: 'Called when the bubble pops.' },
    { name: 'onSnap', type: '() => void', description: 'Called when a piece is pulled right off.' },
    ...COMMON_PROPS,
  ],
  usage: `<MochiStretchPuff>
  <button>Order a snack box</button>
</MochiStretchPuff>`,
  tryIt: 'Hover until it pops, then pull a piece right off.',
  since: '0.4.0',
}
