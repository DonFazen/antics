import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'inbox-zero-zen-garden',
  name: 'InboxZeroZenGarden',
  title: 'Inbox Zero Zen Garden',
  category: 'downtime',
  catalogId: 'M0465',
  description:
    'An empty inbox becomes a patch of raked sand behind your empty-state message. Press and drag to rake your own patterns around the stones; each new message drops in as a pebble with a spreading ripple.',
  tags: ['empty state', 'inbox zero', 'sand', 'rake', 'calm'],
  tech: 'canvas',
  interaction: ['press and drag'],
  reducedMotion: 'Raking still follows the pointer directly; new pebbles appear in place with no drop or ripple animation.',
  maxObjects: 712,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The empty-state message and actions. They sit on top of the sand and stay clickable.' },
    { name: 'pebbles', type: 'number', default: '0', description: 'Each time this goes up, a pebble drops into the sand (a new message arriving). Up to 12.' },
    { name: 'sand', type: 'string', default: '"#252a37"', description: 'Sand colour. Pass a warm beige on light pages.' },
    { name: 'groove', type: 'string', default: '"#181c26"', description: 'Shadow side of a raked groove.' },
    { name: 'ridge', type: 'string', default: '"#363d50"', description: 'Lit side of a raked groove.' },
    { name: 'stone', type: 'string', default: '"#b9c0cf"', description: 'Pebble colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<InboxZeroZenGarden pebbles={unreadCount}>
  <EmptyState title="Inbox zero" action={<ComposeButton />} />
</InboxZeroZenGarden>`,
  tryIt: 'Press and drag across the sand to rake it. The New message button simulates mail arriving as a pebble.',
}
