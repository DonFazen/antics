import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'catherine-wheel-spin',
  name: 'CatherineWheelSpin',
  title: 'Catherine Wheel',
  category: 'holidays',
  goes: ['card', 'button', 'bar'],
  catalogId: 'M0243',
  since: '0.4.0',
  description:
    'A striped paper Catherine wheel is nailed to the corner of your card or avatar. Flick or drag it round and it catches light, throwing sparks off at a tangent that bounce on the edges of the element until it winds down.',
  tags: ['fireworks', 'bonfire night', 'spin', 'sparks', 'flick'],
  tech: 'canvas',
  interaction: ['drag', 'flick', 'click'],
  reducedMotion: 'No sparks or free spinning; the wheel is still there and turns only while you drag it.',
  season: { from: '11-01', to: '11-08', label: 'Bonfire Night' },
  maxObjects: 461,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the wheel is nailed to. Sparks bounce off its edges.' },
    { name: 'corner', type: '"top-left" | "top-right"', default: '"top-right"', description: 'Which corner it is nailed to.' },
    { name: 'size', type: 'number', default: '74', range: [40, 130, 2], description: 'Wheel diameter in px.' },
    { name: 'colors', type: 'string[]', default: '["#ffd166","#ff7a3d","#fff4cf","#ff4f79"]', description: 'Spark colours.' },
    { name: 'paperColors', type: 'string[]', default: '["#e4354b","#f7e9c8"]', description: 'The two colours of the paper coil.' },
    { name: 'windDown', type: 'number', default: '5', range: [1, 14, 0.5], description: 'Seconds a hard spin takes to wind down.' },
    { name: 'sparks', type: 'number', default: '1', range: [0.2, 2, 0.1], description: 'How many sparks fly.' },
    { name: 'trigger', type: 'unknown', description: 'Change this value to spin it from code.' },
    { name: 'onStop', type: '() => void', description: 'Called when the wheel comes to rest.' },
    ...COMMON_PROPS,
  ],
  usage: `<CatherineWheelSpin corner="top-right">
  <Card />
</CatherineWheelSpin>`,
  tryIt: 'Grab the wheel and flick it round. The harder the flick, the longer it burns.',
}
