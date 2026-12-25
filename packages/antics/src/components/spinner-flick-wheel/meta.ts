import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spinner-flick-wheel',
  name: 'SpinnerFlickWheel',
  title: 'Flick Wheel Spinner',
  category: 'waiting',
  catalogId: 'M0501',
  description:
    'An ordinary ring spinner that can be grabbed and flicked like a fidget spinner. It carries momentum, the arc stretches the faster it goes, and friction eases it back to its idle speed. The moment the wait ends it is replaced by your content.',
  tags: ['spinner', 'loading', 'fidget', 'momentum', 'draggable'],
  tech: 'canvas',
  interaction: ['drag', 'flick', 'arrow keys'],
  reducedMotion: 'A still ring with a fixed arc. It turns only while you drag it.',
  maxObjects: 1,
  props: [
    { name: 'done', type: 'boolean', default: 'false', description: 'The wait is over: render `children` instead, in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once `done` is true.' },
    { name: 'size', type: 'number', default: '44', description: 'Diameter in px.' },
    { name: 'thickness', type: 'number', default: 'size / 9', description: 'Ring thickness in px.' },
    { name: 'color', type: 'string', default: '"#6ea8fe"', description: 'Arc colour.' },
    { name: 'trackColor', type: 'string', default: '"rgba(128,140,165,.28)"', description: 'Colour of the ring behind the arc.' },
    { name: 'speed', type: 'number', default: '1.1', description: 'Idle speed in turns per second.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpinnerFlickWheel done={!isLoading}>
  <Results />
</SpinnerFlickWheel>`,
  tryIt: 'Grab the spinner and flick it round, in either direction. Arrow keys work too.',
}
