import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'tide-wash-footer',
  name: 'TideWashFooter',
  title: 'Tide Wash Footer',
  category: 'seasons',
  goes: ['page', 'bar'],
  catalogId: 'M0274',
  since: '0.4.0',
  description:
    'A strip of beach above your footer. Draw in the sand with the cursor, and a wave rolls up and washes it smooth. Pick shells up, move them or throw them into the sea; every wave leaves them somewhere else. Click the water to send a big wave.',
  tags: ['summer', 'beach', 'waves', 'sand', 'drawing'],
  tech: 'canvas',
  interaction: ['hover', 'drag', 'click'],
  reducedMotion: 'A still beach. You can draw and move shells; clicking the water clears the sand at once.',
  season: { from: '06-01', to: '08-31', label: 'Summer' },
  maxObjects: 14,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your footer. The beach is laid out above it.' },
    { name: 'height', type: 'number', default: '190', description: 'Height of the beach in px.', range: [110, 280, 10] },
    { name: 'every', type: 'number', default: '9', description: 'Seconds between waves.', range: [5, 40, 1] },
    { name: 'wave', type: 'number', description: 'Change this number to send a big wave now.' },
    { name: 'shells', type: 'number', default: '6', description: 'How many shells lie about.', range: [0, 14, 1] },
    { name: 'finger', type: 'number', default: '13', description: 'Width of the line your finger draws, in px.', range: [4, 30, 1] },
    { name: 'sand', type: 'string', default: '"#ecc98f"', description: 'Sand colour.' },
    { name: 'sea', type: 'string', default: '"#19a7c9"', description: 'Sea colour.' },
    { name: 'shellColors', type: 'string[]', default: '["#ff9c8a","#fff1df","#f7b0cf","#ffc46b"]', description: 'Shell colours, picked at random.' },
    ...COMMON_PROPS,
  ],
  usage: `<TideWashFooter>
  <Footer />
</TideWashFooter>`,
  tryIt: 'Write something in the sand, then click the water to send a big wave over it.',
}
