import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'weighted-lever-toggle',
  name: 'WeightedLeverToggle',
  title: 'Weighted Lever Toggle',
  category: 'cursor-toys',
  goes: ['button', 'input'],
  catalogId: 'M0800',
  description:
    'A switch that is a heavy lever. Click and it heaves itself over the top, falls, and lands with a jolt that shakes the housing and lights the lamp. Or grab the knob and throw it: past the middle its own weight takes over. Underneath it is a real checkbox with the switch role.',
  tags: ['toggle', 'switch', 'lever', 'form', 'physics'],
  tech: 'svg',
  interaction: ['click', 'drag', 'flick', 'keys'],
  reducedMotion: 'The lever is simply on one side or the other.',
  maxObjects: 1,
  props: [
    { name: 'checked', type: 'boolean', description: 'On or off, when you control it.' },
    { name: 'defaultChecked', type: 'boolean', description: 'Starting state, when you do not.' },
    { name: 'onChange', type: '(checked: boolean) => void', description: 'The switch has moved.' },
    { name: 'label', type: 'ReactNode', description: 'Text beside the lever.' },
    { name: 'color', type: 'string', default: '"#ff4d4d"', description: 'Colour of the knob.' },
    { name: 'lampColor', type: 'string', default: '"#7dff6b"', description: 'Colour of the lamp when on.' },
    { name: 'baseColor', type: 'string', default: '"#6d7890"', description: 'Colour of the housing.' },
    { name: 'size', type: 'number', default: '150', range: [60, 260, 5], description: 'Width of the lever in px.' },
    { name: 'weight', type: 'number', default: '1', range: [0.4, 2.5, 0.1], description: 'How heavy the knob feels. Heavier swings slower and lands harder.' },
    ...COMMON_PROPS,
  ],
  usage: `<WeightedLeverToggle
  checked={power}
  onChange={setPower}
  label="Main power"
/>`,
  tryIt: 'Click the lever, or grab the red knob and throw it over. Space and the arrow keys work too.',
  since: '0.4.0',
}
