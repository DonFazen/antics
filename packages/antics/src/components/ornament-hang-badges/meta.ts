import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'ornament-hang-badges',
  name: 'OrnamentHangBadges',
  title: 'Hanging Ornaments',
  category: 'holidays',
  goes: ['card', 'bar'],
  catalogId: 'M0128',
  description:
    'Glass baubles hang on threads from the bottom edge of a card or bar. Bat them and they swing and knock together. Pull one hard and it comes off its thread, then shatters when you drop or throw it, and a new one is let down.',
  tags: ['christmas', 'bauble', 'glass', 'physics', 'throw'],
  tech: 'canvas',
  interaction: ['hover', 'drag', 'throw', 'scroll'],
  reducedMotion: 'They hang still. You can still pull one off and break it.',
  season: { from: '12-01', to: '01-06', label: 'Christmas' },
  maxObjects: 98,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the ornaments hang from.' },
    { name: 'count', type: 'number', default: '5', range: [1, 8, 1], description: 'How many ornaments.' },
    { name: 'size', type: 'number', default: '46', range: [24, 64, 2], description: 'Width of an ornament in px.' },
    { name: 'length', type: 'number', default: '70', range: [20, 120, 5], description: 'Length of the longest thread in px.' },
    { name: 'colors', type: 'string[]', default: '["#e11d48","#f5b301","#0f9d6b","#2563eb","#a855f7"]', description: 'Glass colours, used in turn.' },
    { name: 'capColor', type: 'string', default: '"#e3b34c"', description: 'Colour of the metal caps and threads.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Soft glass sounds when they touch or break.' },
    { name: 'onSmash', type: '() => void', description: 'Called when an ornament breaks.' },
    ...COMMON_PROPS,
  ],
  usage: `<OrnamentHangBadges count={5} colors={['#e11d48', '#f5b301', '#0f9d6b']}>
  <Card />
</OrnamentHangBadges>`,
  tryIt: 'Swipe across the baubles, then pull one off its thread and throw it.',
  since: '0.4.0',
}
