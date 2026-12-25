import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'firefly-cup-gather',
  name: 'FireflyCupGather',
  title: 'Firefly Cup Gather',
  category: 'seasons',
  catalogId: 'M0275',
  description:
    'Fireflies drift around the element you wrap, their blinks slowly falling into loose sync. Hold the mouse down nearby to cup them into a glowing ball at the cursor, then let go and they flash and scatter.',
  tags: ['summer', 'fireflies', 'glow', 'night', 'swarm', 'ambient'],
  tech: 'canvas',
  interaction: ['press and hold', 'release', 'focus'],
  reducedMotion: 'Shows the fireflies as still, steady glows. No drifting, blinking or gathering.',
  season: { from: '06-01', to: '07-31', label: 'Firefly season, early summer (northern hemisphere)' },
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the fireflies keep company.' },
    { name: 'count', type: 'number', default: '14', description: 'How many fireflies, at most 40.' },
    {
      name: 'color',
      type: 'string',
      default: '"#d9f76a"',
      description: 'Glow colour, any opaque CSS colour. Pick something deeper on light pages.',
    },
    { name: 'spread', type: 'number', default: '72', description: 'How far around the element they roam, in px.' },
    { name: 'glow', type: 'number', default: '16', description: 'Radius of a full flash, in px.' },
    { name: 'focusOnly', type: 'boolean', default: 'false', description: 'Only come out while focus is inside the element.' },
    ...COMMON_PROPS,
  ],
  usage: `<FireflyCupGather from="06-01" to="07-31" focusOnly>
  <PromptBox />
</FireflyCupGather>`,
  tryIt: 'Press and hold the mouse near the prompt box to cup the fireflies, move them around, then let go.',
}
