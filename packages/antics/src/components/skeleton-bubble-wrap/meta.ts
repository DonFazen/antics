import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'skeleton-bubble-wrap',
  name: 'SkeletonBubbleWrap',
  title: 'Bubble Wrap Skeleton',
  category: 'waiting',
  catalogId: 'M0531',
  description:
    'Skeleton placeholder rows made of bubble wrap, with a slow sheen instead of a shimmer. Click a bubble, or press and drag along a row, and each one pops flat with a small burst, then reinflates a few seconds later. The whole sheet becomes your real content the moment it arrives.',
  tags: ['skeleton', 'loading', 'placeholder', 'bubble wrap', 'pop'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'hover'],
  reducedMotion: 'No sheen or burst. Bubbles go flat at once when pressed and stay flat.',
  maxObjects: 320,
  props: [
    { name: 'done', type: 'boolean', default: 'false', description: 'The data has arrived: render `children` instead, in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'The real content, shown once `done` is true.' },
    { name: 'lines', type: 'number[]', default: '[0.94, 1, 0.82, 0.55]', description: 'Width of each row as a fraction of the container. Up to 8 rows.' },
    { name: 'bubble', type: 'number', default: '18', description: 'Bubble diameter in px, which is also the row height.' },
    { name: 'gap', type: 'number', default: '5', description: 'Space between rows in px.' },
    { name: 'color', type: 'string', default: '"rgba(128,140,165,.34)"', description: 'Bubble colour.' },
    { name: 'shine', type: 'string', default: '"rgba(255,255,255,.55)"', description: 'Colour of the glint and the pop burst. Use a dark one on light pages.' },
    { name: 'reinflate', type: 'number', default: '5', description: 'Seconds a popped bubble stays flat.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the status region.' },
    ...COMMON_PROPS,
  ],
  usage: `<SkeletonBubbleWrap done={!!post} lines={[0.95, 1, 0.7]}>
  <p>{post?.body}</p>
</SkeletonBubbleWrap>`,
  tryIt: 'Click a bubble to pop it, or press and drag along a row to pop a whole strip.',
  since: '0.2.0',
}
