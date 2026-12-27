import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spider-web-corner',
  name: 'SpiderWebCorner',
  title: 'Spider Web Corner',
  category: 'holidays',
  goes: ['card', 'page'],
  catalogId: 'M0288',
  since: '0.4.0',
  description:
    'A small spider spins a web across the corner of your card and hangs it with dew. Push the cursor through it: threads stick, stretch and snap, dew falls and torn ends dangle. Leave it alone and the spider comes out to mend every strand.',
  tags: ['halloween', 'spider', 'web', 'dew', 'tear'],
  tech: 'canvas',
  interaction: ['hover', 'swipe'],
  reducedMotion: 'The finished web is shown still. Threads you touch disappear and come back after a moment; the spider stays hidden.',
  season: { from: '10-20', to: '11-02', label: 'Halloween' },
  maxObjects: 180,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card, or anything with a corner.' },
    { name: 'corner', type: '"top-left" | "top-right"', default: '"top-right"', description: 'Which corner the web hangs in.' },
    { name: 'size', type: 'number', default: '130', range: [70, 220, 5], description: 'How far the web reaches along both edges, in px.' },
    { name: 'color', type: 'string', default: '"#e3e9f5"', description: 'Thread colour.' },
    { name: 'dewColor', type: 'string', default: '"#bfe6ff"', description: 'Colour of the dew.' },
    { name: 'dew', type: 'number', default: '1', range: [0, 2, 0.1], description: 'Size of the dew beads. 0 keeps the web dry.' },
    { name: 'spiderColor', type: 'string', default: '"#8d76bd"', description: 'Spider colour.' },
    { name: 'speed', type: 'number', default: '1', range: [0.2, 3, 0.1], description: 'How fast the spider spins and mends.' },
    { name: 'onClear', type: '() => void', description: 'Called when the last thread is torn off.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpiderWebCorner corner="top-right">
  <Card />
</SpiderWebCorner>`,
  tryIt: 'Sweep the cursor through the web to tear it. Then wait a moment for the spider.',
}
