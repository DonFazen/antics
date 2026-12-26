import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'duckling-row-follower',
  name: 'DucklingRowFollower',
  title: 'Duckling Row',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  catalogId: 'M0761',
  description:
    'A row of ducklings decides your pointer is their mother. They waddle after it in single file, hop over the edges of cards and buttons, bunch up on sharp turns and flap when they fall behind. Click to scatter breadcrumbs and they break ranks to eat.',
  tags: ['cursor', 'ducklings', 'follow', 'animals', 'cute'],
  tech: 'canvas',
  interaction: ['move', 'click'],
  reducedMotion: 'The ducklings stand still in their row. Press somewhere and the row stands there instead.',
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the ducklings live in.' },
    { name: 'count', type: 'number', default: '6', range: [1, 12, 1], description: 'How many ducklings.' },
    { name: 'size', type: 'number', default: '34', range: [18, 64, 1], description: 'Size of a duckling in px.' },
    { name: 'color', type: 'string', default: '"#ffd23f"', description: 'Down colour.' },
    { name: 'beakColor', type: 'string', default: '"#ff8a1f"', description: 'Colour of beaks and feet.' },
    { name: 'speed', type: 'number', default: '720', range: [150, 1500, 50], description: 'Top speed in px/s.' },
    { name: 'surfaces', type: 'string', default: '"[data-solid], button, input, textarea, select"', description: 'CSS selector for the elements whose edges they hop over.' },
    ...COMMON_PROPS,
  ],
  usage: `<DucklingRowFollower count={6} surfaces=".card, button">
  <Dashboard />
</DucklingRowFollower>`,
  tryIt: 'Lead the ducklings around and across the card, then click to throw them some bread.',
  since: '0.4.0',
}
