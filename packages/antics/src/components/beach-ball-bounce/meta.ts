import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'beach-ball-bounce',
  name: 'BeachBallBounce',
  title: 'Beach Ball Bounce',
  category: 'seasons',
  catalogId: 'M0279',
  description:
    'A beach ball drops in and bounces on the top edge of whatever you wrap, off the sides and back. Bat it with the cursor or click it to keep it in the air while a small counter tracks the rally and your best. Left alone it rolls to a stop.',
  tags: ['summer', 'beach', 'ball', 'bounce', 'physics', 'rally'],
  tech: 'canvas',
  interaction: ['hover', 'swipe', 'click'],
  reducedMotion: 'The ball sits still on the edge of the element. No bouncing or batting.',
  season: { from: '06-01', to: '08-31', label: 'Summer (northern hemisphere)' },
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element whose top edge the ball bounces on.' },
    { name: 'size', type: 'number', default: '34', description: 'Ball diameter, in px.' },
    { name: 'height', type: 'number', default: '170', description: 'Height of the play area above the element, in px.' },
    { name: 'colors', type: 'string[]', default: 'red, yellow, blue and white', description: 'Panel colours, going round the ball.' },
    { name: 'counter', type: 'boolean', default: 'true', description: 'Show the rally counter by the top edge.' },
    { name: 'ink', type: 'string', default: '"#9aa7bd"', description: 'Colour of the counter text.' },
    {
      name: 'onRally',
      type: '(count: number) => void',
      description: 'Called on every hit with the number of hits since the ball last touched down.',
    },
    ...COMMON_PROPS,
  ],
  usage: `<BeachBallBounce from="06-01" to="08-31" height={170}>
  <PromptBox />
</BeachBallBounce>`,
  tryIt: 'Swing the cursor up into the ball from underneath, or click it, and see how many hits you can string together before it lands.',
  since: '0.2.0',
}
