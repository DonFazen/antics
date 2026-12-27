import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'mooncake-mold-press',
  name: 'MooncakeMoldPress',
  title: 'Mooncake Mold Press',
  category: 'asian-festivals',
  goes: ['card', 'button'],
  catalogId: 'M0067',
  description:
    'Press a carved wooden mold down onto a ball of dough and let go: it lifts off a golden mooncake stamped with your own letter or symbol. Drag across the cake to slice it and show the yolk, slice it again, then tap the pieces to eat them.',
  tags: ['mid-autumn', 'food', 'stamp', 'slice', 'mooncake'],
  tech: 'canvas',
  interaction: ['press and hold', 'drag', 'click', 'keys'],
  reducedMotion: 'Stamping, slicing and eating all work at once, without the movement or crumbs.',
  season: { from: '09-01', to: '10-10', label: 'Mid-autumn' },
  maxObjects: 116,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or button the board sits above. Leave 226 px of room above it.' },
    { name: 'glyph', type: 'string', default: '"福"', description: 'Letter, word or symbol stamped on the cake.' },
    { name: 'crust', type: 'string', default: '"#d98b3a"', description: 'Colour of the baked crust.' },
    { name: 'filling', type: 'string', default: '"#6e3b22"', description: 'Colour of the filling.' },
    { name: 'yolk', type: 'string', default: '"#ff9d1c"', description: 'Colour of the yolk.' },
    { name: 'size', type: 'number', default: '132', description: 'Width of the cake, in px.', range: [90, 150, 2] },
    { name: 'onStamp', type: '() => void', description: 'Called when the mold lifts off a new cake.' },
    { name: 'onBite', type: '(left: number) => void', description: 'Called with the number of slices left after a bite.' },
    ...COMMON_PROPS,
  ],
  usage: `<MooncakeMoldPress glyph="A" style={{ marginTop: 236 }}>
  <Card />
</MooncakeMoldPress>`,
  tryIt: 'Press the dough and let go, drag across the cake to slice it, then tap the slices.',
  since: '0.4.0',
}
