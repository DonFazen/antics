import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pull-cord-lamp',
  name: 'PullCordLamp',
  title: 'Pull Cord Lamp',
  category: 'cursor-toys',
  goes: ['bar', 'card', 'page'],
  catalogId: 'M0359',
  description:
    'A lamp hangs from a navbar on its flex, with a pull cord. Tug the cord and the light goes on or off, which your app can use to switch between a light and a dark theme, while the lamp bounces, sways and throws its light about. Take hold of the shade and it swings too.',
  tags: ['lamp', 'theme', 'dark-mode', 'cord', 'light', 'navbar'],
  tech: 'canvas',
  interaction: ['pull', 'drag', 'click', 'keys'],
  reducedMotion: 'The lamp hangs still. Tapping the cord still switches it.',
  maxObjects: 8,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The navbar or card the lamp hangs from. It hangs over whatever is below, and clicks go through.' },
    { name: 'on', type: 'boolean', description: 'Is the lamp lit? Leave it out to let the lamp keep its own state.' },
    { name: 'onToggle', type: '(on: boolean) => void', description: 'Called with the new state each time the cord is tugged. Switch your theme here.' },
    { name: 'at', type: 'number', default: '0.7', range: [0, 1, 0.01], description: 'Where it hangs, 0 left to 1 right.' },
    { name: 'length', type: 'number', default: '70', range: [20, 120, 2], description: 'Length of the flex in px.' },
    { name: 'size', type: 'number', default: '104', range: [60, 150, 2], description: 'Width of the shade in px.' },
    { name: 'color', type: 'string', default: '"#e2574c"', description: 'Shade colour.' },
    { name: 'lightColor', type: 'string', default: '"#ffdf8f"', description: 'Colour of the light.' },
    { name: 'glow', type: 'number', default: '0.6', range: [0, 1, 0.05], description: 'Strength of the light.' },
    ...COMMON_PROPS,
  ],
  usage: `<PullCordLamp on={theme === 'light'} onToggle={(on) => setTheme(on ? 'light' : 'dark')}>
  <Navbar />
</PullCordLamp>`,
  tryIt: 'Pull the little knob down until it clicks. Then grab the lampshade and swing it.',
  since: '0.4.0',
}
