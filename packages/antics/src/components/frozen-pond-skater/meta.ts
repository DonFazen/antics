import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'frozen-pond-skater',
  name: 'FrozenPondSkater',
  title: 'Frozen Pond Skater',
  category: 'seasons',
  goes: ['page', 'card'],
  catalogId: 'M0261',
  since: '0.4.0',
  description:
    'An empty space frozen into a pond with a snowy bank. A little skater glides after your cursor and carves every curve into the ice, so you can draw or write with them; a click makes them leap and spin. The oldest lines slowly disappear under fresh ones.',
  tags: ['winter', 'ice skating', 'drawing', 'empty state', 'cursor'],
  tech: 'canvas',
  interaction: ['hover', 'click'],
  reducedMotion: 'The skater stands still. A click moves them there and draws a straight line on the ice.',
  season: { from: '12-01', to: '02-28', label: 'Winter' },
  maxObjects: 175,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Optional content printed on the ice, such as an empty-state message. Keep its background clear.' },
    { name: 'height', type: 'number', default: '260', range: [160, 420, 10], description: 'Height of the pond in px when it has no taller content.' },
    { name: 'iceColor', type: 'string', default: '"#a9d3ec"', description: 'Ice colour.' },
    { name: 'coatColor', type: 'string', default: '"#e4475b"', description: 'Coat colour.' },
    { name: 'scarfColor', type: 'string', default: '"#ffd166"', description: 'Scarf and hat colour.' },
    { name: 'size', type: 'number', default: '1', range: [0.6, 1.8, 0.1], description: 'Skater size.' },
    { name: 'slip', type: 'number', default: '0.6', range: [0, 1, 0.05], description: 'How slippery the ice is.' },
    { name: 'trail', type: 'number', default: '900', range: [100, 2000, 50], description: 'How much of the line stays on the ice, in dots of about 4 px.' },
    { name: 'onJump', type: '() => void', description: 'Called when a jump lands.' },
    ...COMMON_PROPS,
  ],
  usage: `<FrozenPondSkater height={260}>
  <p>No messages. The pond is all yours.</p>
</FrozenPondSkater>`,
  tryIt: 'Move the cursor over the ice to lead the skater. Click to jump.',
}
