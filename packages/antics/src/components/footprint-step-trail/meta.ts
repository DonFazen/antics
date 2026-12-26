import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'footprint-step-trail',
  name: 'FootprintStepTrail',
  title: 'Footprint Trail',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  catalogId: 'M0753',
  description:
    'Someone invisible walks under your pointer, leaving left and right footprints that turn with your path. Move fast and they run, with longer steps and dust at their heels; stop and they stand with their feet together; click and they stomp. Choose bare feet, boots, cat paws or a bird.',
  tags: ['cursor', 'trail', 'footprints', 'walk', 'paws'],
  tech: 'canvas',
  interaction: ['move', 'click'],
  reducedMotion: 'Prints still appear along your path, but without the landing bounce or the dust.',
  maxObjects: 150,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The page or area to walk on.' },
    { name: 'feet', type: "'bare' | 'boot' | 'paw' | 'bird'", default: "'bare'", description: 'Whose feet: bare feet, boots, cat paws or a bird.' },
    { name: 'color', type: 'string', default: '"#e6b877"', description: 'Colour of the prints.' },
    { name: 'size', type: 'number', default: '36', range: [12, 70, 1], description: 'Length of one print in px.' },
    { name: 'stride', type: 'number', default: '42', range: [16, 100, 2], description: 'Length of a walking step in px. Running makes it longer.' },
    { name: 'life', type: 'number', default: '4', range: [1, 15, 0.5], description: 'Seconds a print lasts.' },
    ...COMMON_PROPS,
  ],
  usage: `<FootprintStepTrail feet="paw" color="#e6b877">
  <LandingPage />
</FootprintStepTrail>`,
  tryIt: 'Walk your pointer around, run with it, stop, then click to stomp.',
  since: '0.4.0',
}
