import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'conker-string-swing',
  name: 'ConkerStringSwing',
  title: 'Conker String Swing',
  category: 'seasons',
  goes: ['bar', 'card'],
  catalogId: 'M0289',
  since: '0.4.0',
  description:
    'Two shiny conkers hang on strings under your navbar. Pull one back and let it swing into the other. Hard knocks crack them, and after a few good hits one smashes to bits and a fresh conker is let down in its place.',
  tags: ['autumn', 'conkers', 'pendulum', 'smash', 'navbar'],
  tech: 'canvas',
  interaction: ['drag', 'swing'],
  reducedMotion: 'The conkers hang still. You can hold one, but nothing swings.',
  season: { from: '09-15', to: '11-15', label: 'Autumn' },
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar the conkers hang from.' },
    { name: 'length', type: 'number', default: '120', description: 'Length of the strings in px.', range: [70, 170, 5] },
    { name: 'size', type: 'number', default: '25', description: 'Conker radius in px.', range: [14, 34, 1] },
    { name: 'toughness', type: 'number', default: '4', description: 'Good hard hits a conker survives before it smashes.', range: [1, 10, 1] },
    { name: 'position', type: 'number', default: '0.5', description: 'Where the pair hangs along the bar, 0 (left) to 1 (right).', range: [0, 1, 0.05] },
    { name: 'color', type: 'string', default: '"#8f3d16"', description: 'Conker colour.' },
    { name: 'stringColor', type: 'string', default: '"#e6dcc4"', description: 'String colour.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Play a wooden knock on every hit.' },
    { name: 'onSmash', type: '() => void', description: 'Called when a conker smashes.' },
    ...COMMON_PROPS,
  ],
  usage: `<ConkerStringSwing length={120}>
  <Navbar />
</ConkerStringSwing>`,
  tryIt: 'Pull one conker to the side and let go. Keep swinging until one of them smashes.',
}
