import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pride-flag-cloth',
  name: 'PrideFlagCloth',
  title: 'Pride Flag Cloth',
  category: 'holidays',
  catalogId: 'M0205',
  description:
    'A small simulated cloth flag flies from a pole standing on your navbar and ripples in a light breeze. Cursor movement and scrolling blow it about, and clicking it sweeps the next pride flag out from the pole.',
  tags: ['pride', 'flag', 'cloth', 'navbar', 'wind'],
  tech: 'canvas',
  interaction: ['move', 'click', 'scroll'],
  reducedMotion: 'A still flag. Clicking still changes it, without the sweep.',
  season: { from: '06-01', to: '06-30', label: 'Pride Month' },
  maxObjects: 96,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the flagpole stands on, usually a navbar.' },
    {
      name: 'flags',
      type: 'string[][]',
      default: 'rainbow, trans, bi, pan, lesbian, non-binary',
      description: 'Flags to cycle through, each a list of stripe colours from top to bottom.',
    },
    { name: 'offset', type: 'number', default: '30', description: 'Where the pole stands, in px from the left edge. Negative counts from the right.' },
    { name: 'breeze', type: 'number', default: '1', description: 'Steady background wind, 0 to 2. At 0 the flag droops and the loop sleeps until the cursor stirs it.' },
    { name: 'pole', type: 'string', default: '"#c3c9d4"', description: 'Pole colour.' },
    { name: 'onCycle', type: '(index: number) => void', description: 'Called with the new flag index after a click.' },
    ...COMMON_PROPS,
  ],
  usage: `<PrideFlagCloth from="06-01" to="06-30">
  <Navbar />
</PrideFlagCloth>`,
  tryIt: 'Sweep the cursor past the flag to gust it, then click the flag to raise the next one.',
  since: '0.2.0',
}
