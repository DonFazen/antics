import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pinwheel-spin-corner',
  name: 'PinwheelSpinCorner',
  title: 'Pinwheel Spin Corner',
  category: 'seasons',
  catalogId: 'M0311',
  description:
    'Paper pinwheels stand on the top corners of a card. Air moved by the cursor spins them, clockwise or anticlockwise depending on which side it sweeps past, and scrolling is a gust too. They keep their momentum and wind down slowly once the air is still.',
  tags: ['wind', 'pinwheel', 'spin', 'momentum', 'scroll', 'card'],
  tech: 'canvas',
  interaction: ['swipe', 'scroll', 'click'],
  reducedMotion: 'The pinwheels stand still on the card. Nothing spins.',
  maxObjects: 6,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the pinwheels are planted on.' },
    {
      name: 'at',
      type: 'number[]',
      default: '[0.07, 0.93]',
      description: 'Where each pinwheel stands along the top edge, 0 (left) to 1 (right). Up to 6.',
    },
    { name: 'size', type: 'number', default: '20', description: 'Radius of the largest pinwheel, in px.' },
    { name: 'colors', type: 'string[]', default: 'red, yellow, teal, blue', description: 'The four sail colours.' },
    { name: 'stick', type: 'string', default: '"#c8b08a"', description: 'Stick colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<PinwheelSpinCorner at={[0.07, 0.93]}>
  <Card />
</PinwheelSpinCorner>`,
  tryIt: 'Whip the cursor past a pinwheel, over the top one way and underneath the other, or scroll the page to send a gust through both.',
  since: '0.2.0',
}
