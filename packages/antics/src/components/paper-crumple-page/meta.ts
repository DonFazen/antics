import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'paper-crumple-page',
  name: 'PaperCrumplePage',
  title: 'Paper Crumple Page',
  category: 'easter-eggs',
  goes: ['page', 'card'],
  catalogId: 'M0908',
  description:
    'Type "paper" and the page turns into a sheet with a loose corner. Drag the corner inwards to crumple the whole thing into a ball, then flick it at the wastebasket. A hit brings a fresh sheet; a miss unfolds again, creases and all. Escape irons it flat.',
  tags: ['paper', 'crumple', 'throw', 'secret-word', 'wastebasket'],
  tech: 'canvas',
  interaction: ['type', 'drag', 'throw', 'keys'],
  reducedMotion: 'Pulling the corner shows the ball in the basket for a second, then the page is back.',
  maxObjects: 98,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What turns into paper.' },
    { name: 'open', type: 'boolean', description: 'Switch it on without the secret word.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when it switches itself on or off.' },
    { name: 'word', type: 'string', default: '"paper"', description: 'Secret word to type outside a text field.' },
    { name: 'paperColor', type: 'string', default: '"#f3efe4"', description: 'Colour of the paper.' },
    { name: 'binColor', type: 'string', default: '"#5f6f8c"', description: 'Colour of the wastebasket.' },
    { name: 'ballSize', type: 'number', default: '92', range: [60, 110, 2], description: 'Size of the paper ball, in px.' },
    { name: 'gravity', type: 'number', default: '1700', range: [500, 3000, 100], description: 'Pull of gravity on the ball, in px/s².' },
    { name: 'onBin', type: '() => void', description: 'Called when the ball lands in the basket.' },
    ...COMMON_PROPS,
  ],
  usage: `<PaperCrumplePage onBin={() => play('swish')}>
  <Page />
</PaperCrumplePage>`,
  tryIt: 'Pull the bottom right corner inwards to crumple the page, then flick the ball into the basket.',
  since: '0.4.0',
}
