import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'mela-giant-wheel',
  name: 'MelaGiantWheel',
  title: 'Mela Giant Wheel',
  category: 'asian-festivals',
  goes: ['page', 'card'],
  catalogId: 'M0024',
  description:
    'A fairground giant wheel stands in the corner of a page or card and turns as you scroll. Drag it round, flick it or tap it: the gondolas swing outward with the speed, the bulbs streak, and the passengers throw their arms up.',
  tags: ['mela', 'ferris-wheel', 'fair', 'physics', 'lights', 'scroll'],
  tech: 'canvas',
  interaction: ['drag', 'flick', 'click', 'scroll', 'keys'],
  reducedMotion: 'The wheel stands still with its lights on. You can turn it by hand.',
  maxObjects: 24,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the wheel stands in.' },
    { name: 'size', type: 'number', default: '230', range: [120, 290, 10], description: 'Diameter of the wheel in px.' },
    { name: 'gondolas', type: 'number', default: '10', range: [4, 16, 1], description: 'Number of gondolas.' },
    { name: 'colors', type: 'string[]', default: '["#ff4f79","#ffc933","#2fc7b5","#7b6dff","#ff8a3c"]', description: 'Gondola colours, used in turn.' },
    { name: 'bulbColors', type: 'string[]', default: '["#fff1b8","#ff7ab8","#7fe3ff"]', description: 'Colours of the light bulbs.' },
    { name: 'frameColor', type: 'string', default: '"#c9d2e3"', description: 'Colour of the steel.' },
    { name: 'scrollSpin', type: 'number', default: '1', range: [0, 3, 0.1], description: 'How strongly scrolling turns the wheel. 0 switches it off.' },
    { name: 'corner', type: "'left' | 'right'", default: "'right'", description: 'Which bottom corner it stands in.' },
    ...COMMON_PROPS,
  ],
  usage: `<MelaGiantWheel>
  <Footer />
</MelaGiantWheel>`,
  tryIt: 'Grab the wheel, spin it hard and let go. Scrolling the page turns it too.',
  since: '0.4.0',
}
