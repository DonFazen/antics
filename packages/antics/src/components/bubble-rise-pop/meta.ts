import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'bubble-rise-pop',
  name: 'BubbleRisePop',
  title: 'Bubble Rise Pop',
  category: 'seasons',
  goes: ['page', 'card'],
  catalogId: 'M0324',
  since: '0.4.0',
  description:
    'Soap bubbles rise through your layout. They get caught under buttons and cards, slide along the underside and slip out at the end. Click to pop them, or press an empty spot and hold to blow a big one. Hold too long and it bursts into a crowd of little bubbles.',
  tags: ['summer', 'bubbles', 'soap', 'pop', 'float'],
  tech: 'canvas',
  interaction: ['click', 'press and hold', 'drag'],
  reducedMotion: 'Still bubbles that can be popped. Nothing rises.',
  season: { from: '06-01', to: '08-31', label: 'Summer' },
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the bubbles rise through.' },
    { name: 'selector', type: 'string', default: '"button, input, img, [data-solid]"', description: 'Which elements inside block the bubbles, as a CSS selector.' },
    { name: 'rate', type: 'number', default: '1.6', description: 'Bubbles per second. 0 leaves only the ones you blow.', range: [0, 6, 0.2] },
    { name: 'size', type: 'number', default: '17', description: 'Radius of an ordinary bubble in px.', range: [8, 30, 1] },
    { name: 'maxSize', type: 'number', default: '72', description: 'Radius at which a bubble you blow bursts, in px.', range: [40, 120, 2] },
    { name: 'speed', type: 'number', default: '75', description: 'Rising speed in px per second.', range: [20, 200, 5] },
    { name: 'filmColors', type: 'string[]', default: '["#7df9ff","#ff9df5","#ffe98a","#9d8bff"]', description: 'Colours that swim in the film.' },
    { name: 'onPop', type: '() => void', description: 'Called for every bubble the user pops.' },
    ...COMMON_PROPS,
  ],
  usage: `<BubbleRisePop>
  <SignUpForm />
</BubbleRisePop>`,
  tryIt: 'Pop a few bubbles, then press an empty spot and hold until your own bubble bursts.',
}
