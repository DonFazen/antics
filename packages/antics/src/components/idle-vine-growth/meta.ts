import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'idle-vine-growth',
  name: 'IdleVineGrowth',
  title: 'Creeping Vines',
  category: 'cursor-toys',
  catalogId: 'M0866',
  description:
    'Leave the wrapped card alone and two vines creep out of its bottom-left corner and along its border, putting out leaves and the odd flower. Type, click or scroll inside it and they retreat to a small sprout. Sweep the pointer across a stem to trim it and watch the cuttings flutter down.',
  tags: ['idle', 'card', 'border', 'vines', 'grow', 'trim'],
  tech: 'canvas',
  interaction: ['wait', 'sweep', 'type', 'click'],
  reducedMotion: 'Shows the vines fully grown and still. They do not grow, retreat or get trimmed.',
  maxObjects: 184,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or panel the vines grow around.' },
    { name: 'idleAfter', type: 'number', default: '4', description: 'Seconds without a key press, click or wheel inside the element before the vines grow.' },
    { name: 'speed', type: 'number', default: '40', description: 'Growth speed in px per second.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the wrapped element, in px, so the vines follow its border.' },
    { name: 'color', type: 'string', default: '"#4c9a5b"', description: 'Stem colour.' },
    { name: 'leaf', type: 'string', default: '"#79c780"', description: 'Leaf colour.' },
    { name: 'flower', type: 'string', default: '"#ffd27a"', description: 'Flower colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<IdleVineGrowth idleAfter={30} radius={12}>
  <DraftCard />
</IdleVineGrowth>`,
  tryIt: 'Wait a second and the vines start up the border. Sweep the cursor across a stem to trim it, or type in the field to send them back.',
  since: '0.2.0',
}
