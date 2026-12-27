import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'party-horn-tooltip',
  name: 'PartyHornTooltip',
  title: 'Party Horn Tooltip',
  category: 'holidays',
  goes: ['button', 'bar'],
  catalogId: 'M0150',
  description:
    'A tooltip that is a party blower. Point at a button and a striped paper tube shoots out with the words on it, then curls back up when you leave. Click for a toot with confetti, or poke the tube and it bends.',
  tags: ['new-year', 'party', 'tooltip', 'confetti', 'horn'],
  tech: 'canvas',
  interaction: ['hover', 'click', 'focus'],
  reducedMotion: 'The tube appears already unrolled, with no confetti.',
  season: { from: '12-30', to: '01-02', label: "New Year's Eve" },
  maxObjects: 81,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The control the tooltip belongs to.' },
    { name: 'text', type: 'string', default: '""', description: 'What the tooltip says.' },
    { name: 'side', type: "'right' | 'left'", default: "'right'", description: 'Side it unrolls to. It changes side by itself when there is no room.' },
    { name: 'colors', type: 'string[]', default: '["#ff4d8d","#ffd23f","#2ec4b6"]', description: 'Stripe colours, used in turn.' },
    { name: 'labelColor', type: 'string', default: '"#fff6e0"', description: 'Colour of the band the words are printed on.' },
    { name: 'thickness', type: 'number', default: '34', range: [24, 46, 2], description: 'Thickness of the tube in px.' },
    { name: 'confetti', type: 'number', default: '22', range: [0, 60, 2], description: 'Bits of confetti blown out on a click.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'A honk when it is poked or clicked.' },
    { name: 'onToot', type: '() => void', description: 'Called on each toot.' },
    ...COMMON_PROPS,
  ],
  usage: `<PartyHornTooltip text="Doors open at nine">
  <button>RSVP</button>
</PartyHornTooltip>`,
  tryIt: 'Point at the buttons, then click one for a proper toot.',
  since: '0.4.0',
}
