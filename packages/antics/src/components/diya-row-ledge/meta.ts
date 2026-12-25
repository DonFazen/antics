import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'diya-row-ledge',
  name: 'DiyaRowLedge',
  title: 'Diya Row on the Ledge',
  category: 'asian-festivals',
  catalogId: 'M0001',
  description:
    'A row of clay diyas sits along the top edge of whatever you wrap. Hover or tap a wick to light it; sweep the cursor past quickly and the flames lean over and blow out in a wisp of smoke, ready to be lit again.',
  tags: ['diwali', 'diya', 'lights', 'flame', 'hover'],
  tech: 'canvas',
  interaction: ['hover', 'tap', 'swipe'],
  reducedMotion: 'Flames are still: no flicker, lean or smoke. Hovering still lights a wick.',
  season: { from: '10-15', to: '11-15', label: 'Diwali (dates vary by year)' },
  maxObjects: 36,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the diyas sit on.' },
    { name: 'count', type: 'number', default: 'width / 60', description: 'How many diyas, at most 12.' },
    { name: 'startLit', type: 'number', default: '1', description: 'How many are already burning at the start.' },
    { name: 'flameColor', type: 'string', default: '"#ffab2e"', description: 'Flame colour.' },
    { name: 'clayColor', type: 'string', default: '"#b4552d"', description: 'Clay colour of the bowls.' },
    { name: 'glow', type: 'number', default: '1', description: 'Strength of the warm halo around each flame, 0 to 1.' },
    { name: 'onAllLit', type: '() => void', description: 'Called each time the whole row ends up lit.' },
    ...COMMON_PROPS,
  ],
  usage: `<DiyaRowLedge from="10-15" to="11-15">
  <PromptBox />
</DiyaRowLedge>`,
  tryIt: 'Hover each diya to light it, then swipe fast across the row to blow them out.',
}
