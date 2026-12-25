import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'wishbone-snap-decider',
  name: 'WishboneSnapDecider',
  title: 'Wishbone Snap Decider',
  category: 'holidays',
  catalogId: 'M0244',
  description:
    'A wishbone straddles a two-option choice. Drag either end outwards until it creaks and snaps: the short piece tumbles away, the side left with the bigger piece wins and a ring lights up that option. A fresh wishbone grows back for the next decision.',
  tags: ['thanksgiving', 'decider', 'drag', 'snap', 'choice'],
  tech: 'canvas',
  interaction: ['press and drag'],
  reducedMotion: 'Pressing an end shows the broken bone and the winning ring at once; press again for a whole bone.',
  season: { from: '11-20', to: '11-28', label: 'Thanksgiving (US)' },
  maxObjects: 10,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Two options side by side. The wishbone straddles them and they keep working as normal.' },
    { name: 'bone', type: 'string', default: '"#efe5cf"', description: 'Bone colour.' },
    { name: 'glow', type: 'string', default: '"#ffd166"', description: 'Colour of the ring around the winning half.' },
    { name: 'hold', type: 'number', default: '2.8', description: 'Seconds the result stays up before a fresh wishbone grows back.' },
    { name: 'onPick', type: "(side: 'left' | 'right') => void", description: 'Called with the side that kept the bigger piece. It is a fair coin.' },
    ...COMMON_PROPS,
  ],
  usage: `<WishboneSnapDecider from="11-20" to="11-28" onPick={(side) => choose(side)}>
  <div style={{ display: 'flex', gap: 10 }}>
    <button>Pumpkin pie</button>
    <button>Pecan pie</button>
  </div>
</WishboneSnapDecider>`,
  tryIt: 'Press one end of the wishbone and drag it outwards until it snaps.',
  since: '0.2.0',
}
