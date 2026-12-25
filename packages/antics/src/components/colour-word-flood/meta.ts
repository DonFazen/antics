import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'colour-word-flood',
  name: 'ColourWordFlood',
  title: 'Colour Word Flood',
  category: 'easter-eggs',
  catalogId: 'M0881',
  description:
    'Type a colour name such as "teal" and a wave of paint spreads out from the cursor, recolouring the accent of whatever you wrap: buttons, links, highlights. Type another colour to repaint; type "reset" or press Escape and the original colour washes back.',
  tags: ['typed word', 'colour', 'theme', 'paint wave', 'accent'],
  tech: 'dom',
  interaction: ['type', 'click', 'keys'],
  reducedMotion: 'No spreading wave: the colour changes under one soft fade of the whole area.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area that gets repainted. Its accent must come from a CSS variable.' },
    { name: 'open', type: 'boolean', description: 'Paint with `paint` without typing, for a demo button. `false` washes it back.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The area was painted (colour typed) or washed back (reset word, Escape, the chip).' },
    { name: 'paint', type: 'string', default: '"teal"', description: 'Colour used when `open` switches it on.' },
    { name: 'colors', type: 'string[]', default: '24 CSS colour names', description: 'Colour words to listen for, typed outside any text field.' },
    { name: 'resetWord', type: 'string', default: '"reset"', description: 'Word that washes the original colour back.' },
    { name: 'variable', type: 'string', default: '"--accent"', description: 'CSS variable holding the accent colour.' },
    { name: 'fgVariable', type: 'string', default: '"--accent-fg"', description: 'CSS variable for text on the accent; set to black or white so it stays readable.' },
    { name: 'chip', type: 'boolean', default: 'true', description: 'Show the small chip that names the colour and resets it.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the wrapped element, in px, so the wave is clipped to it.' },
    ...COMMON_PROPS,
  ],
  usage: `<ColourWordFlood variable="--accent" fgVariable="--accent-fg">
  <App />
</ColourWordFlood>`,
  tryIt: 'Point at the card and type "teal", "coral", "gold" or "violet" (or press "Paint it teal"). Type "reset" or press Escape to wash the colour back.',
  since: '0.2.0',
}
