import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'empty-feed-fishing-line',
  name: 'EmptyFeedFishingLine',
  title: 'Feed Fishing Line',
  category: 'downtime',
  goes: ['page', 'card'],
  catalogId: 'M0476',
  description:
    'An empty feed becomes a quiet pond with a rod on the jetty. Pull the float back like a catapult and let go: the line sails out, the float bobs and dips, and something comes up on the hook. A wriggling fish when there is something new, an old boot, a tin can or a rubber duck when there is not.',
  tags: ['empty state', 'fishing', 'refresh', 'pond', 'cast'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'keys'],
  reducedMotion: 'Casting shows the catch at once, without the flight, ripples or splash.',
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your "nothing here yet" message, shown above the pond.' },
    { name: 'waiting', type: 'number', default: '0', range: [0, 5, 1], description: 'New things waiting for the feed. With one or more you catch a fish, and shadows swim in the pond.' },
    { name: 'onCast', type: '() => void', description: 'Called when the float hits the water. Refresh the feed here.' },
    { name: 'onCatch', type: "(what: 'fish' | 'boot' | 'can' | 'duck') => void", description: 'Called when the catch is on the hook.' },
    { name: 'bite', type: 'number', default: '1.2', range: [0.5, 4, 0.1], description: 'Seconds between the splash and the bite.' },
    { name: 'waterColor', type: 'string', default: '"#2a7fb8"', description: 'Water colour.' },
    { name: 'fishColor', type: 'string', default: '"#ff8a3d"', description: 'Fish colour.' },
    { name: 'floatColor', type: 'string', default: '"#ff3b4e"', description: 'Colour of the float.' },
    { name: 'height', type: 'number', default: '240', range: [210, 290, 10], description: 'Height of the pond scene in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<EmptyFeedFishingLine waiting={newPosts.length} onCast={refresh} onCatch={(what) => what === 'fish' && showNew()}>
  <h2>Nothing new yet</h2>
</EmptyFeedFishingLine>`,
  tryIt: 'Pull the red float down and back, then let go to cast. Press "Someone posts" and cast again.',
  since: '0.4.0',
}
