import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'plate-smash-doorstep',
  name: 'PlateSmashDoorstep',
  title: 'Plate Smash Doorstep',
  category: 'holidays',
  goes: ['card'],
  description:
    'A stack of plates waits under your card. Grab one and throw it at the card: it shatters, and the pieces heap up on the step below. It is a Danish New Year custom, where a big heap at your door means plenty of friends.',
  tags: ['new-year', 'denmark', 'throw', 'smash', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'No flying or shaking. Each press adds a broken plate to the heap.',
  season: { from: '12-26', to: '01-01', label: "New Year's Eve" },
  maxObjects: 122,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card that plays the door.' },
    { name: 'color', type: 'string', default: '"#f4f1ea"', description: 'Plate colour.' },
    { name: 'rim', type: 'string', default: '"#3f6fb5"', description: 'Colour of the painted ring.' },
    { name: 'size', type: 'number', default: '46', range: [30, 72, 2], description: 'Plate size in px.' },
    { name: 'stack', type: 'number', default: '5', range: [1, 8, 1], description: 'Plates shown in the stack. It never runs out.' },
    { name: 'maxPieces', type: 'number', default: '110', range: [20, 200, 10], description: 'Most broken pieces kept in the heap.' },
    { name: 'onSmash', type: '(total: number) => void', description: 'Called on every smash with the total so far.' },
    ...COMMON_PROPS,
  ],
  usage: `<PlateSmashDoorstep onSmash={(n) => setLuck(n)}>
  <FriendCard />
</PlateSmashDoorstep>`,
  tryIt: 'Take a plate from the stack and throw it at the card. Clicking the stack throws one for you.',
  since: '0.4.0',
}
