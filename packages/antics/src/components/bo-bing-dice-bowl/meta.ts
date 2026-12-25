import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'bo-bing-dice-bowl',
  name: 'BoBingDiceBowl',
  title: 'Bo Bing Dice Bowl',
  category: 'asian-festivals',
  catalogId: 'M0069',
  description:
    'A porcelain bowl with six dice sits on the top edge of whatever you wrap. Click it to throw: the dice clatter off the wall and each other, settle, and a small tag names the Bo Bing rank of the throw, from Yixiu up to Zhuangyuan.',
  tags: ['mid-autumn', 'dice', 'game', 'physics', 'click'],
  tech: 'canvas',
  interaction: ['click', 'swipe'],
  reducedMotion: 'No tumbling. A click shows a new throw at once, with its rank.',
  season: { from: '09-08', to: '10-08', label: 'Mid-Autumn Festival (dates vary by year)' },
  maxObjects: 34,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the bowl sits on.' },
    { name: 'side', type: '"left" | "right"', default: '"right"', description: 'Which end of the top edge the bowl sits at.' },
    { name: 'color', type: 'string', default: '"#f6f7fb"', description: 'Porcelain colour.' },
    { name: 'accent', type: 'string', default: '"#2f5fd0"', description: 'Glaze line colour.' },
    { name: 'trigger', type: 'unknown', description: 'Change this value to throw the dice from code.' },
    { name: 'onRoll', type: '(faces: number[], rank: string) => void', description: 'Called when the dice settle. `rank` is "" when the throw wins nothing.' },
    ...COMMON_PROPS,
  ],
  usage: `<BoBingDiceBowl from="09-08" to="10-08" onRoll={(faces, rank) => console.log(rank)}>
  <Card />
</BoBingDiceBowl>`,
  tryIt: 'Click the bowl (or the button) to throw the six dice. Red fours score; sweep the cursor through the bowl to slide them about.',
  since: '0.2.0',
}
