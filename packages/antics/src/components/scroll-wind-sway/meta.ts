import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'scroll-wind-sway',
  name: 'ScrollWindSway',
  title: 'Scroll Wind Sway',
  category: 'cursor-toys',
  catalogId: 'M0829',
  description:
    'A scroll box whose cards hang from their top edge like signs in a breeze. Scrolling leans them back in proportion to scroll speed, and they swing to rest when you stop. Brushing the cursor up or down across a card pushes it too. Native scrolling is untouched.',
  tags: ['scroll', 'cards', 'list', 'pendulum', 'sway'],
  tech: 'dom',
  interaction: ['scroll', 'flick', 'hover'],
  reducedMotion: 'Nothing sways. The list scrolls as usual.',
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The scrolling content. Give the box a height through style or className.' },
    { name: 'selector', type: 'string', default: '":scope > *"', description: 'Which elements inside the box hang (the first 60 matches).' },
    { name: 'strength', type: 'number', default: '1', description: 'How hard scrolling pushes the signs.' },
    { name: 'maxAngle', type: 'number', default: '16', description: 'Furthest a sign can lean, in degrees.' },
    ...COMMON_PROPS,
  ],
  usage: `<ScrollWindSway style={{ height: 320, padding: 12 }}>
  {posts.map((post) => (
    <PostCard key={post.id} post={post} />
  ))}
</ScrollWindSway>`,
  tryIt: 'Scroll the list, gently and then hard, and watch the cards swing to rest. Brush the cursor down across a card to push it.',
  since: '0.2.0',
}
