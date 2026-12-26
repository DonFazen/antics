import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rolling-marble-radio',
  name: 'RollingMarbleRadio',
  title: 'Rolling Marble Radio',
  category: 'cursor-toys',
  goes: ['input', 'card'],
  catalogId: 'M0804',
  description:
    'A radio group with one glass marble. Choose an option and the marble climbs out of its well, rattles along the groove past the others and rocks to rest in the new one. You can also flick the marble and let it decide. Underneath are native radio buttons, arrow keys included.',
  tags: ['radio', 'marble', 'form', 'roll', 'physics'],
  tech: 'dom',
  interaction: ['click', 'drag', 'flick', 'keys'],
  reducedMotion: 'The marble is simply in the chosen well.',
  maxObjects: 1,
  props: [
    { name: 'options', type: '{ value, label?, disabled? }[]', description: 'The choices, left to right.' },
    { name: 'value', type: 'string', description: 'Chosen value, when you control it.' },
    { name: 'defaultValue', type: 'string', description: 'Starting value, when you do not.' },
    { name: 'onChange', type: '(value: string) => void', description: 'A new option was chosen.' },
    { name: 'name', type: 'string', description: 'Name of the group in a form.' },
    { name: 'marbleColor', type: 'string', default: '"#39a7ff"', description: 'Colour of the glass marble.' },
    { name: 'swirlColor', type: 'string', default: '"#ffd84d"', description: 'Colour of the twist inside it.' },
    { name: 'trackColor', type: 'string', default: '"#8a5a3c"', description: 'Colour of the groove.' },
    { name: 'size', type: 'number', default: '44', range: [22, 60, 1], description: 'Size of the marble in px.' },
    { name: 'speed', type: 'number', default: '1', range: [0.4, 2, 0.1], description: 'How lively it rolls.' },
    ...COMMON_PROPS,
  ],
  usage: `<RollingMarbleRadio
  aria-label="Roast"
  options={[{ value: 'light' }, { value: 'medium' }, { value: 'dark' }]}
  value={roast}
  onChange={setRoast}
/>`,
  tryIt: 'Choose the option furthest away, or flick the marble and see where it stops.',
  since: '0.4.0',
}
