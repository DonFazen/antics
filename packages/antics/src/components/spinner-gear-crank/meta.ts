import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spinner-gear-crank',
  name: 'SpinnerGearCrank',
  title: 'Gear Crank',
  category: 'waiting',
  goes: ['card'],
  catalogId: 'M0507',
  description:
    'A spinner of three meshed metal gears. Drag any one of them to crank the whole train, faster or backwards: the teeth stay locked together, and at speed they glow and shower sparks before coasting back to idle. When the wait ends the gears fly apart over your content.',
  tags: ['spinner', 'gears', 'crank', 'sparks', 'drag'],
  tech: 'canvas',
  interaction: ['drag', 'flick', 'keys'],
  reducedMotion: 'Still gears that turn only while you drag them.',
  maxObjects: 60,
  props: [
    { name: 'done', type: 'boolean', description: 'The wait is over: `children` show in the same render, and the ending plays over them without blocking anything.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'size', type: 'number', default: '190', range: [90, 260, 5], description: 'Width in px.' },
    { name: 'colors', type: 'string[]', default: '["#ffb02e","#4cc2ff","#ff6b6b"]', description: 'Colours of the large, middle and small gear.' },
    { name: 'sparkColor', type: 'string', default: '"#ffe08a"', description: 'Colour of the sparks.' },
    { name: 'speed', type: 'number', default: '0.12', range: [0.02, 1, 0.02], description: 'Idle speed of the large gear, in turns per second.' },
    { name: 'coast', type: 'number', default: '2', range: [0.3, 6, 0.1], description: 'How long a cranked train keeps running, in seconds.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpinnerGearCrank done={!isLoading}>
  <Results />
</SpinnerGearCrank>`,
  tryIt: 'Grab a gear and crank it round as fast as you can.',
  since: '0.4.0',
}
