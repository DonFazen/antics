import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'offline-page-doodle',
  name: 'OfflinePageDoodle',
  title: 'Offline Doodle Pad',
  category: 'downtime',
  goes: ['page', 'card'],
  catalogId: 'M0380',
  description:
    'While offline, the stale page becomes a wooden-framed chalkboard you can draw on with grainy chalk in several colours, or rub clean with a felt eraser. Buttons and links on the page keep working. When the connection returns the eraser sweeps the board and the fresh page is underneath.',
  tags: ['offline', 'chalkboard', 'draw', 'doodle', 'eraser'],
  tech: 'canvas',
  interaction: ['draw', 'click'],
  reducedMotion: 'Drawing still works. No dust, and the board clears at once when back online.',
  maxObjects: 90,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The stale page. It shows faintly through the board, and its buttons and links keep working.' },
    { name: 'offline', type: 'boolean', default: 'true', description: 'The board is up while this is true. Set it to false to wipe it away.' },
    { name: 'boardColor', type: 'string', default: '"#24483c"', description: 'Board colour.' },
    { name: 'cover', type: 'number', default: '0.86', range: [0.4, 1, 0.02], description: 'How much of the old page the board hides, 0 to 1.' },
    { name: 'chalkColors', type: 'string[]', default: '["#fdfdf5","#ffd86b","#ff9ab0","#8fd3ff"]', description: 'Chalk sticks on the ledge.' },
    { name: 'size', type: 'number', default: '6', range: [2, 16, 1], description: 'Chalk line width in px.' },
    { name: 'starter', type: 'boolean', default: 'true', description: 'Start with a little sun already drawn.' },
    { name: 'onWiped', type: '() => void', description: 'Called when the eraser has cleared the board.' },
    ...COMMON_PROPS,
  ],
  usage: `<OfflinePageDoodle offline={!isOnline}>
  <Dashboard />
</OfflinePageDoodle>`,
  tryIt: 'Draw on the board, change chalk, or pick up the eraser. Then press "Back online" and watch it get wiped.',
  since: '0.4.0',
}
