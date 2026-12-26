import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'comet-dust-trail',
  name: 'CometDustTrail',
  title: 'Comet Dust Trail',
  category: 'cursor-toys',
  catalogId: 'M0752',
  description:
    'Sparks shed by the cursor fall under gravity, bounce once on the top edges of the real cards and buttons inside the wrapped area and rest there, glowing, until they fade. Whip the cursor to throw a longer arc and aim it.',
  tags: ['cursor', 'trail', 'particles', 'gravity', 'pile-up'],
  tech: 'canvas',
  interaction: ['move', 'whip', 'swipe'],
  reducedMotion: 'Shows a still, light dusting on each edge. Nothing falls.',
  maxObjects: 180,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the trail lives in.' },
    {
      name: 'surfaces',
      type: 'string',
      default: '"[data-dust], button, input, textarea, select"',
      description: 'CSS selector for the elements inside the area whose top edges catch dust (up to 32).',
    },
    { name: 'colors', type: 'string[]', default: 'gold, coral, pink, sky', description: 'Spark colours, picked at random.' },
    { name: 'density', type: 'number', default: '12', description: 'Sparks shed per 100 px of pointer travel.' },
    { name: 'size', type: 'number', default: '1', description: 'Scale of the sparks.' },
    { name: 'gravity', type: 'number', default: '900', description: 'Downward pull in px/s².' },
    ...COMMON_PROPS,
  ],
  usage: `<CometDustTrail surfaces=".card, button">
  <Dashboard />
</CometDustTrail>`,
  tryIt: 'Wave the cursor above the cards, then whip it sideways to throw dust onto them. Sweep through resting dust to kick it off.',
}
