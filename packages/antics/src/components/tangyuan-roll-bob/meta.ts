import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'tangyuan-roll-bob',
  name: 'TangyuanRollBob',
  title: 'Tangyuan Roll and Bob',
  category: 'asian-festivals',
  goes: ['card', 'bar', 'input'],
  catalogId: 'M0064',
  description:
    'Pinch some rice dough off the board and move your hand about to roll it: it gets rounder and bigger. Drop it into the bowl of hot syrup and it splashes and bobs against the others. Fill the bowl and the lot gets eaten, ready for another round.',
  tags: ['lantern-festival', 'food', 'dough', 'bowl', 'splash'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'hover'],
  reducedMotion: 'Dough follows your hand and lands in the bowl at once. No splashes or bobbing.',
  season: { from: '02-01', to: '03-10', label: 'Lantern Festival' },
  maxObjects: 126,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar the bowl stands on.' },
    { name: 'doughColors', type: 'string[]', default: '["#fff8ee","#ffb0c4","#b9dc92"]', description: 'One lump of dough on the board for each colour, up to four.' },
    { name: 'bowl', type: 'string', default: '"#d8343c"', description: 'Colour of the bowl\'s pattern.' },
    { name: 'syrup', type: 'string', default: '"#e8b45a"', description: 'Colour of the syrup.' },
    { name: 'maxBall', type: 'number', default: '20', description: 'Biggest ball radius, in px.', range: [12, 26, 1] },
    { name: 'rolling', type: 'number', default: '700', description: 'How much rolling a full-size ball takes, in px of hand movement.', range: [100, 2000, 50] },
    { name: 'serving', type: 'number', default: '7', description: 'Balls that make a full bowl.', range: [3, 10, 1] },
    { name: 'onServed', type: '() => void', description: 'Called when the bowl is full, just before it is eaten.' },
    ...COMMON_PROPS,
  ],
  usage: `<TangyuanRollBob>
  <Card />
</TangyuanRollBob>`,
  tryIt: 'Grab a lump of dough, roll it about, then drop it in the bowl.',
  since: '0.4.0',
}
