import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'flytrap-snap-corner',
  name: 'FlytrapSnapCorner',
  title: 'Flytrap Snap Corner',
  category: 'seasons',
  catalogId: 'M0340',
  description:
    'A flytrap grows on a top corner of a card and turns its jaws toward a fly buzzing overhead. The fly follows your cursor, so lead it into the jaws: the plant lunges, snaps, gulps it down the stalk and chews happily. Bring the cursor too close and it snaps at you instead.',
  tags: ['summer', 'plant', 'flytrap', 'fly', 'lure', 'corner'],
  tech: 'canvas',
  interaction: ['hover', 'lure'],
  reducedMotion: 'Shows the plant still, with its jaws open. No fly, no tracking and no snapping.',
  season: { from: '05-15', to: '09-15', label: 'Growing season, late spring to summer (northern hemisphere)' },
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the flytrap grows on.' },
    { name: 'corner', type: '"left" | "right"', default: '"right"', description: 'Which top corner it grows near.' },
    { name: 'color', type: 'string', default: '"#78c84e"', description: 'Colour of the jaws.' },
    { name: 'stem', type: 'string', default: '"#3f8c3b"', description: 'Colour of the stalk and base leaves.' },
    { name: 'mouth', type: 'string', default: '"#e4567c"', description: 'Colour inside the jaws.' },
    { name: 'fly', type: 'string', default: '"#d5dbe6"', description: 'Colour of the fly. Use a dark one on light pages.' },
    { name: 'size', type: 'number', default: '1', description: 'Scale of the plant.' },
    { name: 'flies', type: 'boolean', default: 'true', description: 'Keep a fly buzzing about for it to hunt.' },
    { name: 'onCatch', type: '(total: number) => void', description: 'Called each time it catches a fly, with the running total.' },
    ...COMMON_PROPS,
  ],
  usage: `<FlytrapSnapCorner corner="right">
  <Card />
</FlytrapSnapCorner>`,
  tryIt: 'Move the cursor above the card: the fly follows it. Lead the fly into the open jaws, or dare to bring the cursor close yourself.',
  since: '0.2.0',
}
