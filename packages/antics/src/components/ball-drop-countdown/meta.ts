import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'ball-drop-countdown',
  name: 'BallDropCountdown',
  title: 'Ball Drop Countdown',
  category: 'holidays',
  goes: ['card', 'bar'],
  catalogId: 'M0145',
  description:
    'A crystal ball sits on a pole on top of your card, next to a live countdown. In the last ten seconds of the year it slides down by itself, and the new year lights up in a burst of sparks. Drag or click the ball to rehearse.',
  tags: ['new-year', 'countdown', 'midnight', 'celebration', 'drag'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The countdown still ticks. Clicking the ball switches between waiting and landed, with no movement or sparks.',
  season: { from: '12-26', to: '01-01', label: "New Year's Eve" },
  maxObjects: 141,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card, header or button the pole stands on.' },
    { name: 'target', type: 'Date | string | number', description: 'When the ball lands. Leave it out for the next new year, in the visitor’s own time zone.' },
    { name: 'seconds', type: 'number', default: '10', range: [3, 20, 1], description: 'How long the drop takes.' },
    { name: 'height', type: 'number', default: '210', range: [150, 240, 5], description: 'Height of the pole in px.' },
    { name: 'color', type: 'string', default: '"#ffd76a"', description: 'Colour of the ball and the lit year.' },
    { name: 'colors', type: 'string[]', default: '["#ffd76a","#ff6b8b","#6bd6ff","#b79cff"]', description: 'Spark colours.' },
    { name: 'text', type: 'string', description: 'What lights up at the bottom. Leave it out for the year.' },
    { name: 'onLand', type: '() => void', description: 'Called every time the ball lands, rehearsals included.' },
    ...COMMON_PROPS,
  ],
  usage: `<BallDropCountdown from="12-26" to="01-01">
  <PartyCard />
</BallDropCountdown>`,
  tryIt: 'Drag the ball partway down the pole and let go, or click it for the full drop.',
  since: '0.4.0',
}
