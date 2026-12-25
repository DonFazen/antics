import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'skipping-stone-flick',
  name: 'SkippingStoneFlick',
  title: 'Skipping Stone Flick',
  category: 'seasons',
  catalogId: 'M0333',
  description:
    'A strip of still water sits on a divider or along the top of a footer. Flick the cursor across it and a flat stone skips away, each touch leaving a ripple ring; faster flicks skip further, and every throw shows its skip count next to your best.',
  tags: ['summer', 'water', 'lake', 'flick', 'ripples', 'footer'],
  tech: 'canvas',
  interaction: ['flick', 'hover'],
  reducedMotion: 'Shows the still water only. No stones, ripples or drifting glints.',
  season: { from: '06-01', to: '08-31', label: 'Lake days, summer (northern hemisphere)' },
  maxObjects: 44,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Optional footer or card the water sits on top of. Without it the strip is a divider.' },
    { name: 'height', type: 'number', default: '52', description: 'Height of the water strip, in px.' },
    { name: 'color', type: 'string', default: '"#2c78a8"', description: 'Water colour.' },
    { name: 'ripple', type: 'string', default: '"#e6f4ff"', description: 'Colour of ripples, glints and the skip count. Go darker on light pages.' },
    { name: 'stone', type: 'string', default: '"#d9dee6"', description: 'Stone colour.' },
    { name: 'radius', type: 'number', default: '10', description: 'Corner radius of the strip, in px.' },
    { name: 'intro', type: 'boolean', default: 'true', description: 'Throw one stone when it first appears, to show how it works.' },
    { name: 'showCount', type: 'boolean', default: 'true', description: 'Show the skip count of each throw and the best so far.' },
    { name: 'bestLabel', type: 'string', default: '"best"', description: 'Word in front of the best count.' },
    { name: 'onSkip', type: '(skips: number) => void', description: 'Called when a stone sinks or leaves, with its number of skips.' },
    ...COMMON_PROPS,
  ],
  usage: `<SkippingStoneFlick from="06-01" to="08-31">
  <Footer />
</SkippingStoneFlick>`,
  tryIt: 'Flick the cursor sideways across the water, fast, and try to beat your best number of skips.',
  since: '0.2.0',
}
