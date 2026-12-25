import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'clover-patch-hunt',
  name: 'CloverPatchHunt',
  title: 'Clover Patch Hunt',
  category: 'holidays',
  catalogId: 'M0167',
  description:
    'A patch of shamrocks sprouts along the bottom edge of a card and parts as the cursor brushes through it. One four-leaf clover hides among them; press it and it springs up with a sparkle, then a new one hides somewhere else.',
  tags: ['st-patricks', 'clover', 'hide-and-seek', 'foliage', 'luck'],
  tech: 'canvas',
  interaction: ['hover', 'press'],
  reducedMotion: 'A still patch that does not sway. Pressing the four-leaf clover shows it found, without animation.',
  season: { from: '03-14', to: '03-17', label: "St Patrick's Day" },
  maxObjects: 97,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or container the clover grows along the bottom of.' },
    { name: 'height', type: 'number', default: '20', description: 'Height of the tallest stems in px.' },
    { name: 'colors', type: '[string, string, string]', default: '["#2e9b57", "#43b56b", "#63c97e"]', description: 'Leaf greens, dark to light.' },
    { name: 'gold', type: 'string', default: '"#ffd75e"', description: 'Colour of the glint and sparkles around the four-leaf clover.' },
    { name: 'rehide', type: 'number', default: '5', description: 'Seconds a found clover stays up before a new one hides. 0 keeps it.' },
    { name: 'onFind', type: '() => void', description: 'Called when the four-leaf clover is found.' },
    ...COMMON_PROPS,
  ],
  usage: `<CloverPatchHunt from="03-14" to="03-17" onFind={() => grantLuck()}>
  <Card />
</CloverPatchHunt>`,
  tryIt: 'Brush the cursor through the clover to part it. Look for the one with four leaves (a glint gives it away) and press it.',
  since: '0.2.0',
}
