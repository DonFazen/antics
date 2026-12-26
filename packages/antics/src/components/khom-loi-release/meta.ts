import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'khom-loi-release',
  name: 'KhomLoiRelease',
  title: 'Sky Lantern Release',
  category: 'asian-festivals',
  catalogId: 'M0104',
  description:
    'A limp paper sky lantern waits on top of a button. Press and hold the button to fill it with warm air; let go once it is taut and it lifts off, drifts up, shies away from the cursor and fades out high above. Let go too early and it sags back.',
  tags: ['loy krathong', 'yi peng', 'lantern', 'hold', 'glow'],
  tech: 'canvas',
  interaction: ['press and hold', 'release', 'hover'],
  reducedMotion: 'Nothing fills or drifts. Each press hangs one more still, lit lantern above the element, five at most.',
  season: { from: '11-01', to: '11-30', label: 'Loy Krathong and Yi Peng (dates vary by year)' },
  maxObjects: 9,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button (or other element) the lantern is filled on.' },
    { name: 'color', type: 'string', default: '"#e8662a"', description: 'Paper colour at the edges.' },
    { name: 'glow', type: 'string', default: '"#ffc35a"', description: 'Colour of the light inside.' },
    { name: 'fillTime', type: 'number', default: '1.3', description: 'Seconds of holding to fill a lantern.' },
    { name: 'size', type: 'number', default: '1', description: 'Scale of the lanterns, up to 2.' },
    { name: 'trigger', type: 'unknown', description: 'Change this value to release a full lantern from code.' },
    { name: 'onRelease', type: '() => void', description: 'Called each time a lantern lifts off.' },
    ...COMMON_PROPS,
  ],
  usage: `<KhomLoiRelease from="11-01" to="11-30">
  <button>Send</button>
</KhomLoiRelease>`,
  tryIt: 'Press and hold the button until the lantern is taut, then let go. Push the floating lanterns around with the cursor.',
  since: '0.2.0',
}
