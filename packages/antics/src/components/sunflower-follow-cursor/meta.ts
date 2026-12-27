import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sunflower-follow-cursor',
  name: 'SunflowerFollowCursor',
  title: 'Sunflower Follow Cursor',
  category: 'seasons',
  goes: ['card', 'input', 'bar'],
  catalogId: 'M0281',
  since: '0.4.0',
  description:
    'A row of sunflowers stands on your card and turns to face the cursor as if it were the sun. Pull a head down and let go: it springs back and flings out seeds and petals, and the petals grow back. When the cursor leaves the area they hang their heads.',
  tags: ['summer', 'sunflower', 'cursor', 'spring', 'petals'],
  tech: 'canvas',
  interaction: ['hover', 'drag', 'click'],
  reducedMotion: 'The flowers face the cursor without swaying and nothing flies off.',
  season: { from: '07-01', to: '09-15', label: 'Late summer' },
  maxObjects: 158,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the sunflowers stand on.' },
    { name: 'count', type: 'number', default: '5', description: 'How many sunflowers. Fewer are planted when there is no room.', range: [1, 8, 1] },
    { name: 'size', type: 'number', default: '36', description: 'Radius of a flower in px.', range: [20, 54, 1] },
    { name: 'height', type: 'number', default: '128', description: 'Height of the tallest one in px.', range: [70, 180, 2] },
    { name: 'petals', type: 'number', default: '17', description: 'Petals on each flower.', range: [8, 26, 1] },
    { name: 'petal', type: 'string', default: '"#ffc21f"', description: 'Petal colour.' },
    { name: 'middle', type: 'string', default: '"#5b3218"', description: 'Colour of the middle.' },
    { name: 'stem', type: 'string', default: '"#4f9d3f"', description: 'Colour of stems and leaves.' },
    ...COMMON_PROPS,
  ],
  usage: `<SunflowerFollowCursor count={5}>
  <Card />
</SunflowerFollowCursor>`,
  tryIt: 'Move the cursor around the flowers, then pull one down as far as it goes and let go.',
}
