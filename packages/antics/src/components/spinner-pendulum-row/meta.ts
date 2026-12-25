import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spinner-pendulum-row',
  name: 'SpinnerPendulumRow',
  title: 'Pendulum Row',
  category: 'waiting',
  catalogId: 'M0508',
  description:
    'A row of hanging balls clacks back and forth as the loading indicator. Pull any ball back and let go to set your own amplitude and rhythm: pull two and two fly out the other side. The moment the wait ends it is replaced by your content.',
  tags: ['spinner', 'loading', 'pendulum', 'physics', 'draggable'],
  tech: 'canvas',
  interaction: ['drag', 'release', 'arrow keys'],
  reducedMotion: 'A still cradle with one ball raised. Balls move only while you drag them.',
  maxObjects: 7,
  props: [
    { name: 'done', type: 'boolean', default: 'false', description: 'The wait is over: render `children` instead, in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once `done` is true.' },
    { name: 'size', type: 'number', default: '120', description: 'Overall width in px.' },
    { name: 'balls', type: 'number', default: '5', description: 'Number of hanging balls, 3 to 7.' },
    { name: 'color', type: 'string', default: '"#6ea8fe"', description: 'Ball colour.' },
    { name: 'frameColor', type: 'string', default: '"rgba(128,140,165,.55)"', description: 'Colour of the beam and the strings.' },
    { name: 'speed', type: 'number', default: '1', description: 'Swing tempo multiplier.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpinnerPendulumRow done={!isLoading}>
  <Results />
</SpinnerPendulumRow>`,
  tryIt: 'Pull an end ball back and let go. Then try pulling two at once. Left and right arrow keys knock an end ball too.',
  since: '0.2.0',
}
