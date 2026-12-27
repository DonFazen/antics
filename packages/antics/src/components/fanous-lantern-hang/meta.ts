import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'fanous-lantern-hang',
  name: 'FanousLanternHang',
  title: 'Fanous Lanterns',
  category: 'holidays',
  goes: ['bar', 'page'],
  catalogId: 'M0173',
  description:
    'Brass and coloured-glass lanterns hang from your navbar on chains. Tap one to light it and it throws a pattern of coloured stars over the page. Pull it or bat it and it swings, and the pattern swings with it.',
  tags: ['ramadan', 'lantern', 'light', 'glass', 'swing'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'hover', 'scroll', 'keys'],
  reducedMotion: 'The lanterns hang still. They can still be lit and put out.',
  season: { from: '02-07', to: '03-10', label: 'Ramadan' },
  maxObjects: 65,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar the lanterns hang from.' },
    { name: 'count', type: 'number', default: '3', range: [1, 5, 1], description: 'How many lanterns.' },
    { name: 'size', type: 'number', default: '120', range: [70, 150, 5], description: 'Height of a lantern in px.' },
    { name: 'chain', type: 'number', default: '56', range: [20, 100, 4], description: 'Length of the longest chain in px.' },
    { name: 'colors', type: 'string[]', default: '["#e0304e","#1fa37a","#2f6fe0","#e58a1c"]', description: 'Glass colours, used in turn.' },
    { name: 'metalColor', type: 'string', default: '"#d6a243"', description: 'Colour of the metal.' },
    { name: 'lit', type: 'number', default: '1', range: [0, 5, 1], description: 'How many are lit to begin with.' },
    { name: 'glow', type: 'number', default: '0.7', range: [0, 1, 0.05], description: 'Strength of the light on the page.' },
    { name: 'onLight', type: '(index: number, lit: boolean) => void', description: 'Called when one is lit or put out.' },
    ...COMMON_PROPS,
  ],
  usage: `<FanousLanternHang count={3}>
  <Navbar />
</FanousLanternHang>`,
  tryIt: 'Tap the lanterns to light them, then pull one and let it swing.',
  since: '0.4.0',
}
