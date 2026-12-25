import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'tuho-arrow-pot',
  name: 'TuhoArrowPot',
  title: 'Tuho Arrow Toss',
  category: 'asian-festivals',
  catalogId: 'M0098',
  description:
    'A narrow-necked bronze pot stands at one end of the top edge of whatever you wrap and a blunt arrow waits at the other. Pull back from the arrow to aim, let go to toss it in an arc: arrows that drop into the mouth stay in the pot, misses clatter along the edge or bounce off the pot.',
  tags: ['chuseok', 'seollal', 'folk game', 'aim', 'throw'],
  tech: 'canvas',
  interaction: ['press and drag', 'release'],
  reducedMotion: 'No flight. Aiming still shows the dotted arc, and letting go places the arrow straight where it would have ended up.',
  season: { from: '09-08', to: '10-08', label: 'Chuseok (dates vary by year)' },
  maxObjects: 12,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element whose top edge is the playing field.' },
    { name: 'goal', type: 'number', default: '5', description: 'Arrows in the pot that count as a full game, 1 to 8. The pot then empties.' },
    { name: 'color', type: 'string', default: '"#e3c590"', description: 'Arrow shaft colour.' },
    { name: 'accent', type: 'string', default: '"#e0483e"', description: 'Arrow tip and feather colour.' },
    { name: 'pot', type: 'string', default: '"#b58a4c"', description: 'Pot colour.' },
    { name: 'onScore', type: '(inPot: number) => void', description: 'Called when an arrow lands in the pot, with how many are in it.' },
    ...COMMON_PROPS,
  ],
  usage: `<TuhoArrowPot from="09-08" to="10-08" onScore={(n) => console.log(n)}>
  <Card />
</TuhoArrowPot>`,
  tryIt: 'Press the arrow on the left, pull back down and to the left like a slingshot, and let go to lob it into the pot.',
  since: '0.2.0',
}
