import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sandcastle-stack-builder',
  name: 'SandcastleStackBuilder',
  title: 'Sandcastle Stack Builder',
  category: 'seasons',
  goes: ['card', 'input', 'bar'],
  catalogId: 'M0278',
  since: '0.4.0',
  description:
    'Your card gets a sandy top and a bucket that follows the cursor. Click to stamp out a tower, click a tower to stack a smaller one on it, and the last floor gets a flag. Neighbouring towers grow a wall between them. Stack one too many and it crumbles; leave it alone and a wave washes the sand smooth.',
  tags: ['summer', 'beach', 'sand', 'stackable', 'build'],
  tech: 'canvas',
  interaction: ['hover', 'click'],
  reducedMotion: 'Towers appear and vanish at once. The bucket stays parked and the wave is not shown.',
  season: { from: '06-01', to: '08-31', label: 'Summer' },
  maxObjects: 190,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element that gets a sandy top.' },
    { name: 'size', type: 'number', default: '50', description: 'Width of the bucket and of a ground floor tower, in px.', range: [30, 64, 1] },
    { name: 'maxFloors', type: 'number', default: '3', description: 'Floors a tower can have before one more brings it down.', range: [1, 4, 1] },
    { name: 'tide', type: 'number', default: '30', description: 'Seconds without building before a wave comes. 0 for never.', range: [0, 60, 5] },
    { name: 'wave', type: 'number', description: 'Change this number to send a wave right now.' },
    { name: 'starter', type: 'boolean', default: 'true', description: 'Start with a small castle already built.' },
    { name: 'sand', type: 'string', default: '"#e9c27b"', description: 'Sand colour.' },
    { name: 'bucket', type: 'string', default: '"#ff5a5f"', description: 'Bucket colour.' },
    { name: 'flagColors', type: 'string[]', default: '["#3aa0ff","#ffd23f","#ff5a9e","#3ecf8e"]', description: 'Colours of the flags.' },
    ...COMMON_PROPS,
  ],
  usage: `<SandcastleStackBuilder tide={30}>
  <Card />
</SandcastleStackBuilder>`,
  tryIt: 'Click along the sand to stamp towers, click a tower to stack on it, then send a wave.',
}
