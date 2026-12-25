import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'advent-door-grid',
  name: 'AdventDoorGrid',
  title: 'Advent Door Grid',
  category: 'holidays',
  catalogId: 'M0127',
  description:
    'A grid of numbered cardboard doors. Today\'s and earlier doors swing open on a paper hinge to show a tip, sticker or changelog item you put behind them; doors for later days only rattle.',
  tags: ['christmas', 'advent', 'calendar', 'doors', 'reveal'],
  tech: 'dom',
  interaction: ['click', 'keys'],
  reducedMotion: 'Doors switch between shut and open with no swing, and locked doors do not rattle.',
  season: { from: '12-01', to: '12-24', label: 'Advent' },
  maxObjects: 31,
  props: [
    { name: 'day', type: 'number', description: "Doors up to this number can be opened. Default: today's date in December, otherwise 0." },
    { name: 'days', type: 'number', default: '24', description: 'How many doors, at most 31.' },
    { name: 'columns', type: 'number', default: '6', description: 'Doors per row.' },
    { name: 'renderDoor', type: '(n: number) => ReactNode', description: 'What sits behind door n. Default: a small drawn decoration.' },
    { name: 'defaultOpen', type: 'number[]', description: 'Doors that start open.' },
    { name: 'onOpen', type: '(n: number) => void', description: 'Called when a door is opened.' },
    { name: 'onLocked', type: '(n: number) => void', description: 'Called when someone tries a door that is still locked.' },
    { name: 'colors', type: 'string[]', default: '["#b23a48", "#2f6f4f", "#c08a2b"]', description: 'Door colours, used in turn.' },
    { name: 'glow', type: 'string', default: '"#f5d36b"', description: "Colour of the ring around today's door." },
    { name: 'shuffle', type: 'boolean', default: 'true', description: 'Scatter the numbers like a printed calendar instead of counting in order.' },
    ...COMMON_PROPS,
  ],
  usage: `<AdventDoorGrid
  from="12-01" to="12-24"
  renderDoor={(n) => <Tip number={n} />}
  onOpen={(n) => markSeen(n)}
/>`,
  tryIt: 'Open the glowing door (today) or any lower number. Then try a higher number and watch it rattle.',
  since: '0.2.0',
}
