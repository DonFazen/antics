import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'star-lantern-glow',
  name: 'StarLanternGlow',
  title: 'Star Lantern Glow',
  category: 'asian-festivals',
  goes: ['card', 'bar'],
  catalogId: 'M0070',
  description:
    'A star lantern made of coloured cellophane hangs from a bamboo stick over your card, and its light falls on it. Flick it and it whirls on its string, sweeping coloured beams across the card. Tap it to blow the candle out or light it again.',
  tags: ['mid-autumn', 'lantern', 'light', 'star', 'spin'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'hover'],
  reducedMotion: 'Hangs still. It can still be moved, lit and put out, but it does not spin or swing.',
  season: { from: '09-01', to: '10-10', label: 'Mid-autumn' },
  maxObjects: 71,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the lantern lights up.' },
    { name: 'colors', type: 'string[]', default: '["#ff3b4e","#ffb300","#28c76f","#2f9bff","#c04dff"]', description: 'Cellophane colours, one for each point of the star.' },
    { name: 'trim', type: 'string', default: '"#ffd45e"', description: 'Colour of the ring, tassels and string.' },
    { name: 'size', type: 'number', default: '56', description: 'Radius of the star, in px.', range: [30, 60, 1] },
    { name: 'brightness', type: 'number', default: '0.5', description: 'How bright the light on the card is, 0 to 1.', range: [0, 1, 0.05] },
    { name: 'lit', type: 'boolean', default: 'true', description: 'Whether the candle is lit.' },
    { name: 'onLight', type: '(lit: boolean) => void', description: 'Called when a tap lights the candle or puts it out.' },
    ...COMMON_PROPS,
  ],
  usage: `<StarLanternGlow>
  <Card />
</StarLanternGlow>`,
  tryIt: 'Grab the star and flick it sideways to make it whirl.',
  since: '0.4.0',
}
