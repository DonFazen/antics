import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'kash-grass-footer',
  name: 'KashGrassFooter',
  title: 'Kash Grass Footer',
  category: 'asian-festivals',
  catalogId: 'M0020',
  description:
    'Feathery white kash grass, the sign of Bengali autumn, grows along the top edge of a footer or card and sways in a light breeze. It leans away from the cursor, and a quick brush through the plumes shakes loose fluffy seeds that float away.',
  tags: ['durga puja', 'autumn', 'grass', 'wind', 'footer'],
  tech: 'canvas',
  interaction: ['hover', 'swipe'],
  reducedMotion: 'A still field of grass. No breeze, no leaning, no seeds.',
  season: { from: '09-20', to: '10-25', label: 'Durga Puja and Sharad (dates vary by year)' },
  maxObjects: 120,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the grass grows on, usually a footer.' },
    { name: 'density', type: 'number', default: '10', description: 'Stalks per 100 px of width (at most 80 stalks).' },
    { name: 'height', type: 'number', default: '56', description: 'Height of the tallest stalks in px, at most 70.' },
    { name: 'color', type: 'string', default: '"#f7f2e6"', description: 'Colour of the plumes and seeds. Pick a darker tone on light pages.' },
    { name: 'stemColor', type: 'string', default: '"#93a46b"', description: 'Colour of the stems and blades.' },
    { name: 'breeze', type: 'number', default: '1', description: 'Ambient breeze, 0 to 1. At 0 the grass only moves when touched and the loop sleeps in between.' },
    ...COMMON_PROPS,
  ],
  usage: `<KashGrassFooter from="09-20" to="10-25">
  <Footer />
</KashGrassFooter>`,
  tryIt: 'Run the cursor through the grass: it leans out of the way, and a quick brush across the plumes shakes seeds loose.',
  since: '0.2.0',
}
