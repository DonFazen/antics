import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'googly-eyes-sticker',
  name: 'GooglyEyesSticker',
  title: 'Googly Eyes Sticker',
  category: 'holidays',
  catalogId: 'M0183',
  description:
    'Pairs of googly eyes stick themselves onto whatever you wrap. The pupils follow the cursor on wobbly springs and rattle when the page scrolls, and each pair can be peeled off and stuck somewhere else on the element.',
  tags: ['april-fools', 'eyes', 'cursor-tracking', 'draggable', 'silly'],
  tech: 'canvas',
  interaction: ['hover', 'press and drag', 'scroll'],
  reducedMotion: 'The pupils rest still at the bottom of each eye. Pairs can still be dragged.',
  season: { from: '04-01', to: '04-01', label: "April Fools' Day" },
  maxObjects: 16,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element that gets the eyes.' },
    {
      name: 'eyes',
      type: '[number, number][]',
      default: '[[0.5, 0]]',
      description: 'Where each pair starts, as [x, y] fractions of the element. Up to 8 pairs.',
    },
    { name: 'size', type: 'number', default: '12', description: 'Radius of the bigger eye in px.' },
    { name: 'draggable', type: 'boolean', default: 'true', description: 'Let people peel a pair off and stick it somewhere else.' },
    { name: 'reach', type: 'number', default: '36', description: 'How far outside the element a pair can be stuck, in px.' },
    { name: 'color', type: 'string', default: '"#fff"', description: 'Eye colour.' },
    { name: 'pupil', type: 'string', default: '"#15171c"', description: 'Pupil colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<GooglyEyesSticker from="04-01" to="04-01" eyes={[[0.5, 0]]}>
  <button>Totally normal button</button>
</GooglyEyesSticker>`,
  tryIt: 'Move the cursor around and the eyes follow it. Grab a pair, shake it, and stick it somewhere else.',
}
