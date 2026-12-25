import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'crooked-frame-fix',
  name: 'CrookedFrameFix',
  title: 'Crooked Frame Fix',
  category: 'holidays',
  catalogId: 'M0185',
  description:
    'A card or image hangs slightly askew from a single nail. Drag a bottom corner to straighten it against a tiny spirit level; let go off-level and it swings back crooked, and a straightened frame quietly slips again later.',
  tags: ['april-fools', 'prank', 'tilt', 'pendulum', 'draggable'],
  tech: 'dom',
  interaction: ['drag', 'keys'],
  reducedMotion: 'No swinging. The frame jumps straight to where it comes to rest.',
  season: { from: '04-01', to: '04-01', label: "April Fools' Day" },
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or image that hangs askew. It keeps every click and keystroke.' },
    { name: 'tilt', type: 'number', default: '-4', description: 'How crooked it hangs, in degrees. Negative leans left.' },
    { name: 'slipAfter', type: 'number', default: '45', description: 'Seconds a straightened frame stays level before it slips again. 0 never slips.' },
    { name: 'tolerance', type: 'number', default: '1.2', description: 'How close to level, in degrees, counts as straight.' },
    { name: 'onLevel', type: '() => void', description: 'Called when the frame is let go level.' },
    { name: 'wire', type: 'string', default: '"#8b93a7"', description: 'Colour of the hanging wire and the corner grips.' },
    { name: 'level', type: 'string', default: '"#e9c54a"', description: 'Colour of the spirit level. It turns green when the frame is straight.' },
    ...COMMON_PROPS,
  ],
  usage: `<CrookedFrameFix from="04-01" to="04-01">
  <PricingCard />
</CrookedFrameFix>`,
  tryIt: 'Drag a bottom corner until the bubble sits between the marks, then let go. Miss and it swings back; get it right and wait a few seconds.',
  since: '0.2.0',
}
