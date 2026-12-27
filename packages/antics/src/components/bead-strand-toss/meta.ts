import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'bead-strand-toss',
  name: 'BeadStrandToss',
  title: 'Bead Toss',
  category: 'holidays',
  goes: ['page', 'card'],
  catalogId: 'M0160',
  description:
    'Strands of shiny party beads hang from a hook. Grab one and fling it: it drops over the corner of a card and swings there. Pull it off and throw it again, or tap the hook and a strand tosses itself.',
  tags: ['mardi-gras', 'carnival', 'beads', 'throw', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'hover', 'keys'],
  reducedMotion: 'Beads hang still. A strand let go over a corner hangs there at once.',
  season: { from: '01-06', to: '03-10', label: 'Mardi Gras' },
  maxObjects: 360,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the beads are thrown across.' },
    { name: 'colors', type: 'string[]', default: '["#8b3fd9","#16a34a","#f2b705"]', description: 'Bead colours, one per strand.' },
    { name: 'beadSize', type: 'number', default: '11', range: [7, 16, 1], description: 'Width of a bead in px.' },
    { name: 'beads', type: 'number', default: '24', range: [14, 30, 1], description: 'Beads in a strand.' },
    { name: 'hook', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'Where the hook with the spare strands is, 0 to 1 across.' },
    { name: 'maxStrands', type: 'number', default: '9', range: [1, 9, 1], description: 'Most strands on the page at once. The oldest drops off.' },
    { name: 'targets', type: 'string', default: '"[data-hang]"', description: 'CSS selector, inside this area, of what strands can hang from.' },
    { name: 'onCatch', type: '(element: Element) => void', description: 'Called with the element a strand has caught on.' },
    ...COMMON_PROPS,
  ],
  usage: `<BeadStrandToss>
  <Card data-hang />
  <Card data-hang />
</BeadStrandToss>`,
  tryIt: 'Grab a strand from the hook and throw it at a card.',
  since: '0.4.0',
}
