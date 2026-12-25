import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'patang-firki-tether',
  name: 'PatangFirkiTether',
  title: 'Patang and Firki',
  category: 'asian-festivals',
  catalogId: 'M0032',
  description:
    'A paper kite and its string spool sit docked on top of a button. Move the cursor above it and the kite takes off on a line that runs through your hand: it trails behind you, bobs in the gusts, bumps along the ceiling and dips when you press to tug the line.',
  tags: ['makar sankranti', 'uttarayan', 'kite', 'spring', 'cursor'],
  tech: 'canvas',
  interaction: ['hover', 'move', 'press'],
  reducedMotion: 'Shows the kite held still in the air on its line. It does not follow the cursor.',
  season: { from: '01-10', to: '01-16', label: 'Makar Sankranti and Uttarayan' },
  maxObjects: 9,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the spool and kite are docked on, usually a button.' },
    { name: 'colors', type: '[string, string]', default: '["#ff4f79", "#ffd23f"]', description: 'The two paper colours of the kite.' },
    { name: 'tailColor', type: 'string', default: '"#38c6d9"', description: 'Ribbon tail colour.' },
    { name: 'lineColor', type: 'string', default: '"rgba(170,180,200,.85)"', description: 'Kite line colour.' },
    { name: 'spoolColor', type: 'string', default: '"#c58a4a"', description: 'Wood colour of the spool.' },
    { name: 'reach', type: 'number', default: '220', description: 'How far above the element the kite can fly, in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<PatangFirkiTether from="01-10" to="01-16" style={{ display: 'inline-block' }}>
  <button>Share</button>
</PatangFirkiTether>`,
  tryIt: 'Move the cursor into the space above the button to fly the kite, and press to tug the line.',
}
