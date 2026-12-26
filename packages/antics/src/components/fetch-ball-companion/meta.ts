import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'fetch-ball-companion',
  name: 'FetchBallCompanion',
  title: 'Fetch Companion',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  catalogId: 'M0764',
  description:
    'A puppy sits at the bottom of the page with a ball. Pick the ball up and throw it, or double-click empty space to toss it from there. It bounces off the real cards and buttons while the puppy tears after it, leaps to catch it and brings it back to you.',
  tags: ['dog', 'ball', 'throw', 'pet', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'double-click'],
  reducedMotion: 'The puppy sits still, and a thrown ball is straight away back in front of it.',
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the dog lives in. It runs along the bottom edge.' },
    { name: 'color', type: 'string', default: '"#f0b26b"', description: 'Coat colour.' },
    { name: 'patchColor', type: 'string', default: '"#a9642f"', description: 'Colour of the ears and the patch.' },
    { name: 'collarColor', type: 'string', default: '"#ff4d5e"', description: 'Collar colour.' },
    { name: 'ballColor', type: 'string', default: '"#c6f135"', description: 'Ball colour.' },
    { name: 'size', type: 'number', default: '74', range: [40, 130, 2], description: 'Height of the dog in px.' },
    { name: 'bounce', type: 'number', default: '0.72', range: [0, 0.95, 0.05], description: 'How much speed the ball keeps when it bounces.' },
    { name: 'speed', type: 'number', default: '520', range: [120, 1200, 20], description: 'Running speed in px/s.' },
    { name: 'surfaces', type: 'string', default: '"[data-solid], button, input, textarea, select"', description: 'CSS selector for the elements the ball bounces off.' },
    { name: 'onFetch', type: '(total: number) => void', description: 'Called each time the ball is brought back.' },
    ...COMMON_PROPS,
  ],
  usage: `<FetchBallCompanion surfaces=".card, button">
  <Dashboard />
</FetchBallCompanion>`,
  tryIt: 'Grab the ball and throw it. The puppy will bring it back.',
  since: '0.4.0',
}
