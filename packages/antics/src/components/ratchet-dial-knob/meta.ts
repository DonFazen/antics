import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'ratchet-dial-knob',
  name: 'RatchetDialKnob',
  title: 'Ratchet Dial Knob',
  category: 'cursor-toys',
  goes: ['input', 'card'],
  catalogId: 'M0805',
  description:
    'A big rotary knob on a toothed wheel, with a sprung pawl that rides over every tooth. Drag it round and it clicks from notch to notch; flick it and it spins on, ratcheting until it catches. Arrow keys, Home and End step it like any slider, and so does the scroll wheel while it has the focus.',
  tags: ['dial', 'knob', 'slider', 'form', 'ratchet'],
  tech: 'svg',
  interaction: ['drag', 'flick', 'scroll', 'keys'],
  reducedMotion: 'The knob jumps straight to each notch, without spinning on.',
  maxObjects: 1,
  props: [
    { name: 'value', type: 'number', description: 'Value, when you control it.' },
    { name: 'defaultValue', type: 'number', description: 'Starting value, when you do not.' },
    { name: 'onChange', type: '(value: number) => void', description: 'The dial clicked round to a new value.' },
    { name: 'min', type: 'number', default: '0', description: 'Lowest value.' },
    { name: 'max', type: 'number', default: '10', range: [2, 100, 1], description: 'Highest value.' },
    { name: 'step', type: 'number', default: '1', description: 'Size of one notch.' },
    { name: 'color', type: 'string', default: '"#2f3546"', description: 'Colour of the knob.' },
    { name: 'accent', type: 'string', default: '"#ff8a3d"', description: 'Colour of the pointer and the lit marks.' },
    { name: 'gearColor', type: 'string', default: '"#c9a25a"', description: 'Colour of the toothed wheel behind it.' },
    { name: 'size', type: 'number', default: '240', range: [100, 320, 10], description: 'Diameter in px, numbers included.' },
    { name: 'spin', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'How freely it spins after a flick.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Tick on every notch.' },
    { name: 'volume', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'Loudness of the tick.' },
    { name: 'name, valueText, disabled', type: 'string, (value) => string, boolean', description: 'Name in a form, how a value is read aloud, and switching it off.' },
    ...COMMON_PROPS,
  ],
  usage: `<RatchetDialKnob
  aria-label="Strength"
  min={0}
  max={10}
  value={strength}
  onChange={setStrength}
/>`,
  tryIt: 'Drag the knob round, then flick it and let it spin. Arrow keys step it one notch at a time.',
  since: '0.4.0',
}
