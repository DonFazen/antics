import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'skeleton-jelly-cards',
  name: 'SkeletonJellyCards',
  title: 'Jelly Skeleton Cards',
  category: 'waiting',
  goes: ['card'],
  catalogId: 'M0533',
  description:
    'Skeleton cards made of see-through jelly. Grab one and stretch it, prod it, or scroll the list and watch the whole stack wobble. The moment the data for a card arrives, its jelly bursts into drops and the real card is there.',
  tags: ['skeleton', 'loading', 'jelly', 'wobble', 'cards'],
  tech: 'canvas',
  interaction: ['drag', 'hover', 'scroll', 'keys'],
  reducedMotion: 'Still jelly cards that stretch only while held.',
  maxObjects: 90,
  props: [
    { name: 'ready', type: 'boolean | boolean[]', description: 'Which cards have their data: one flag for all of them, or one per card.' },
    { name: 'children', type: 'ReactNode', description: 'The real cards, in order. Only ready ones are rendered.' },
    { name: 'count', type: 'number', default: '3', range: [1, 8, 1], description: 'How many placeholders to show if there are fewer children than that.' },
    { name: 'cardHeight', type: 'number', default: '78', range: [48, 160, 2], description: 'Height of a placeholder in px.' },
    { name: 'gap', type: 'number', default: '12', range: [0, 30, 1], description: 'Space between cards in px.' },
    { name: 'colors', type: 'string[]', default: '["#ff6fa3","#8f7bff","#35c4b5"]', description: 'Colours of the jelly, in turn.' },
    { name: 'wobble', type: 'number', default: '1', range: [0, 2, 0.1], description: 'How soft the jelly is.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<SkeletonJellyCards ready={posts.map((p) => p.loaded)}>
  {posts.map((p) => <PostCard key={p.id} post={p} />)}
</SkeletonJellyCards>`,
  tryIt: 'Grab a jelly card and pull, or scroll the list.',
  since: '0.4.0',
}
