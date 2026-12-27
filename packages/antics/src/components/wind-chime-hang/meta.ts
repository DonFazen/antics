import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'wind-chime-hang',
  name: 'WindChimeHang',
  title: 'Wind Chime Hang',
  category: 'seasons',
  goes: ['bar', 'card'],
  catalogId: 'M0307',
  since: '0.4.0',
  description:
    'A wind chime hangs under your navbar. Run the cursor through the tubes, or pull the wooden sail and let go: the clapper knocks the tubes, they knock each other, and each one shimmers as it rings. Scrolling the page is a gust of wind. Soft notes are there if you turn sound on.',
  tags: ['spring', 'wind chime', 'metal', 'swing', 'sound'],
  tech: 'canvas',
  interaction: ['hover', 'drag', 'scroll'],
  reducedMotion: 'The chime hangs still. You can move a part while you hold it.',
  maxObjects: 9,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar the chime hangs from.' },
    { name: 'tubes', type: 'number', default: '6', description: 'How many tubes.', range: [2, 8, 1] },
    { name: 'length', type: 'number', default: '150', description: 'Length of the longest tube in px.', range: [90, 190, 5] },
    { name: 'position', type: 'number', default: '0.5', description: 'Where it hangs along the bar, 0 (left) to 1 (right).', range: [0, 1, 0.05] },
    { name: 'tubeColors', type: 'string[]', default: '["#b9c6dc","#d8c08a","#b9c6dc","#d8c08a"]', description: 'Tube colours, used in turn from left to right.' },
    { name: 'wood', type: 'string', default: '"#b0713a"', description: 'Colour of the wooden parts.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Ring softly when tubes touch.' },
    { name: 'volume', type: 'number', default: '0.4', description: 'Loudness of the ringing.', range: [0, 1, 0.05] },
    ...COMMON_PROPS,
  ],
  usage: `<WindChimeHang tubes={6} sound>
  <Navbar />
</WindChimeHang>`,
  tryIt: 'Sweep the cursor through the tubes, then pull the wooden sail at the bottom and let go.',
}
