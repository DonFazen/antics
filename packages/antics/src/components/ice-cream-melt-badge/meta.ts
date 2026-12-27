import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'ice-cream-melt-badge',
  name: 'IceCreamMeltBadge',
  title: 'Ice Cream Melt Badge',
  category: 'seasons',
  goes: ['card', 'bar'],
  catalogId: 'M0276',
  since: '0.4.0',
  description:
    'An ice cream cone stands on your card, melting and dripping. Click it to drop another scoop on top. The taller it gets the more it wobbles, and one too many, or a hard swipe, sends the whole stack over to splat on the card. Scoops can also be picked up, thrown and put back.',
  tags: ['summer', 'ice cream', 'stackable', 'melting', 'wobble'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'throw', 'swipe'],
  reducedMotion: 'A still cone. Scoops appear on it at once and it does not melt.',
  season: { from: '06-01', to: '08-31', label: 'Summer' },
  maxObjects: 45,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the cone stands on.' },
    { name: 'scoops', type: 'number', default: '2', description: 'Scoops to begin with.', range: [0, 5, 1] },
    { name: 'maxScoops', type: 'number', default: '5', description: 'Scoops the cone can carry before one more topples them.', range: [1, 6, 1] },
    { name: 'add', type: 'number', description: 'Change this number to drop another scoop on.' },
    { name: 'size', type: 'number', default: '26', description: 'Scoop radius in px.', range: [16, 32, 1] },
    { name: 'melt', type: 'number', default: '1', description: 'How fast it melts. 0 for never.', range: [0, 3, 0.5] },
    { name: 'position', type: 'number', default: '0.85', description: 'Where the cone stands along the top, 0 (left) to 1 (right).', range: [0, 1, 0.05] },
    { name: 'flavorColors', type: 'string[]', default: '["#ff9dbb","#a5e6c8","#fff0c4","#8a563b","#9db8ff"]', description: 'Ice cream colours, served in this order.' },
    { name: 'cone', type: 'string', default: '"#dc9a4c"', description: 'Cone colour.' },
    { name: 'cherry', type: 'boolean', default: 'true', description: 'Put a cherry on top.' },
    ...COMMON_PROPS,
  ],
  usage: `<IceCreamMeltBadge scoops={2}>
  <Card />
</IceCreamMeltBadge>`,
  tryIt: 'Click the ice cream to stack scoops until it topples, or pick one up and throw it.',
}
