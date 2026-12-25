import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'mirrorwork-glint-border',
  name: 'MirrorworkGlintBorder',
  title: 'Mirror-work Border',
  category: 'asian-festivals',
  catalogId: 'M0018',
  description:
    'An embroidered border of tiny abhla mirrors runs around whatever you wrap. Each mirror glints when the cursor reaches its angle, like a chaniya choli under garba lights; click a mirror to flip it to its thread side and leave your own pattern.',
  tags: ['navratri', 'embroidery', 'mirrors', 'border', 'glint'],
  tech: 'canvas',
  interaction: ['move', 'click'],
  reducedMotion: 'Glints stay fixed instead of following the cursor, and mirrors flip instantly.',
  season: { from: '09-22', to: '10-24', label: 'Navratri (dates vary by year)' },
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element that gets the embroidered border.' },
    { name: 'spacing', type: 'number', default: '30', description: 'Distance between mirrors in px (at most 40 mirrors).' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the wrapped element in px.' },
    { name: 'colors', type: 'string[]', default: 'pink, saffron, teal, violet, orange', description: 'Thread colours, used in turn.' },
    { name: 'mirrorColor', type: 'string', default: '"#aebccb"', description: 'Colour of the mirror glass.' },
    { name: 'pattern', type: 'number', default: '0', description: 'Start with every nth mirror flipped to its thread side.' },
    { name: 'onFlip', type: '(flipped: number) => void', description: 'Called with the number of flipped mirrors after each click.' },
    ...COMMON_PROPS,
  ],
  usage: `<MirrorworkGlintBorder radius={12} from="09-22" to="10-24">
  <Card />
</MirrorworkGlintBorder>`,
  tryIt: 'Move the cursor around the card to chase the glints, then click mirrors to flip them into a pattern.',
  since: '0.2.0',
}
