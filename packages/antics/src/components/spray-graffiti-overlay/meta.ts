import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spray-graffiti-overlay',
  name: 'SprayGraffitiOverlay',
  title: 'Spray Graffiti',
  category: 'cursor-toys',
  goes: ['card', 'page'],
  catalogId: 'M0875',
  description:
    'A shelf of spray cans under your UI. Pick one up and paint straight over the interface, with soft edges, speckles and runs where it goes on thick. Put the can back and everything underneath works again, paint and all. Wash sends a sheet of water down and rinses it clean.',
  tags: ['spray', 'paint', 'graffiti', 'draw', 'wash'],
  tech: 'canvas',
  interaction: ['click', 'drag'],
  reducedMotion: 'You can paint as normal. Runs appear at full length and Wash clears the paint at once.',
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What to paint on.' },
    { name: 'colors', type: 'string[]', default: '["#ff3d81","#ffd23f","#2ee6a6","#3fa9ff","#ffffff"]', description: 'One spray can for each colour.' },
    { name: 'nozzle', type: 'number', default: '34', range: [10, 90, 2], description: 'Width of the spray, in px.' },
    { name: 'flow', type: 'number', default: '1', range: [0.2, 3, 0.1], description: 'How thickly the paint goes on.' },
    { name: 'drip', type: 'number', default: '0.6', range: [0, 1, 0.05], description: 'How readily thick paint runs.' },
    { name: 'canSize', type: 'number', default: '58', range: [40, 80, 2], description: 'Height of the cans, in px.' },
    { name: 'washLabel', type: 'string', default: '"Wash"', description: 'Text of the wash button.' },
    ...COMMON_PROPS,
  ],
  usage: `<SprayGraffitiOverlay colors={['#ff3d81', '#ffd23f', '#3fa9ff']}>
  <PricingCard />
</SprayGraffitiOverlay>`,
  tryIt: 'Pick up a can and spray the card. Hold still to make the paint run, then press Wash.',
  since: '0.4.0',
}
