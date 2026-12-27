import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'dandelion-blow-seeds',
  name: 'DandelionBlowSeeds',
  title: 'Dandelion Blow Seeds',
  category: 'seasons',
  goes: ['card', 'input', 'bar'],
  catalogId: 'M0266',
  since: '0.4.0',
  description:
    'Dandelion clocks grow on the top edge of your card. Sweep the cursor past, or click one, and the seeds blow away on the wind. Where a seed lands on the card a new dandelion comes up, flowers yellow, and turns to fluff so you can blow it again.',
  tags: ['spring', 'dandelion', 'seeds', 'wind', 'grow'],
  tech: 'canvas',
  interaction: ['hover', 'swipe', 'click'],
  reducedMotion: 'Still dandelions. Clicking one clears it and another stands in its place.',
  season: { from: '04-15', to: '07-31', label: 'Spring and summer' },
  maxObjects: 186,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card they grow on.' },
    { name: 'height', type: 'number', default: '104', description: 'Height of a full-grown dandelion in px.', range: [60, 150, 2] },
    { name: 'seeds', type: 'number', default: '54', description: 'Seeds in one clock.', range: [20, 90, 2] },
    { name: 'maxPlants', type: 'number', default: '6', description: 'Most dandelions at once.', range: [1, 10, 1] },
    { name: 'growth', type: 'number', default: '1', description: 'How fast new ones grow.', range: [0.3, 4, 0.1] },
    { name: 'flower', type: 'string', default: '"#ffc928"', description: 'Colour of the flower before it turns to seed.' },
    { name: 'fluff', type: 'string', default: '"#f4f7ff"', description: 'Colour of the seeds.' },
    { name: 'stem', type: 'string', default: '"#5fa84a"', description: 'Colour of the stems and leaves.' },
    ...COMMON_PROPS,
  ],
  usage: `<DandelionBlowSeeds>
  <Card />
</DandelionBlowSeeds>`,
  tryIt: 'Sweep the cursor quickly through a dandelion, then watch where the seeds land.',
}
