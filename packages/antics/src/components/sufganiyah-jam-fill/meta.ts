import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sufganiyah-jam-fill',
  name: 'SufganiyahJamFill',
  title: 'Jam Doughnut',
  category: 'holidays',
  goes: ['card', 'page'],
  catalogId: 'M0142',
  description:
    'A jam doughnut cut in half, with a piping bag in the top. It fills with your progress, or press and hold to squeeze jam in: the pool rises, the dough swells, and too much makes it squirt everywhere. Shake the cursor above it for sugar.',
  tags: ['hanukkah', 'sufganiyah', 'food', 'progress', 'jam'],
  tech: 'canvas',
  interaction: ['hold', 'hover', 'keys'],
  reducedMotion: 'The jam still rises when pressed. Nothing wobbles, falls or squirts.',
  season: { from: '12-04', to: '12-31', label: 'Hanukkah' },
  maxObjects: 490,
  props: [
    { name: 'value', type: 'number', default: '0', range: [0, 100, 1], description: 'Progress. Fills the doughnut on its own, and at 100 it squirts. Pressing adds more on top.' },
    { name: 'size', type: 'number', default: '220', range: [120, 240, 5], description: 'Width of the doughnut in px.' },
    { name: 'jamColor', type: 'string', default: '"#d3123c"', description: 'Colour of the jam.' },
    { name: 'crustColor', type: 'string', default: '"#c9782c"', description: 'Colour of the crust.' },
    { name: 'bagColor', type: 'string', default: '"#4f8fd6"', description: 'Colour of the piping bag.' },
    { name: 'speed', type: 'number', default: '1', range: [0.3, 3, 0.1], description: 'How fast pressing fills it.' },
    { name: 'onSquirt', type: '() => void', description: 'Called when it is too full and squirts.' },
    ...COMMON_PROPS,
  ],
  usage: `<SufganiyahJamFill value={progress} />`,
  tryIt: 'Press and hold the doughnut until it cannot take any more.',
  since: '0.4.0',
}
