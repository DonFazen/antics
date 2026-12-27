import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'popper-string-pull',
  name: 'PopperStringPull',
  title: 'Popper String Pull',
  category: 'holidays',
  goes: ['card', 'button'],
  description:
    'A party popper stuck to the corner of your card. Pull the string to aim it, keep pulling and it bangs: confetti and paper streamers fly over and settle along the top edge, where the cursor can brush them off.',
  tags: ['new-year', 'party', 'confetti', 'celebration', 'drag'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'Nothing flies. Pressing the string leaves confetti lying on the top edge.',
  season: { from: '12-26', to: '01-02', label: "New Year's Eve" },
  maxObjects: 171,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element it is stuck to. Confetti lands on its top edge.' },
    { name: 'side', type: "'left' | 'right'", default: "'left'", description: 'Corner the popper sits on.' },
    { name: 'count', type: 'number', default: '60', range: [10, 120, 5], description: 'Bits of confetti per pop.' },
    { name: 'streamers', type: 'number', default: '5', range: [0, 12, 1], description: 'Paper streamers per pop.' },
    { name: 'colors', type: 'string[]', default: '["#ff4d6d","#ffd23f","#2ec4b6","#6c8cff","#ff9f1c"]', description: 'Confetti colours.' },
    { name: 'color', type: 'string', default: '"#e63e6d"', description: 'Colour of the paper cone.' },
    { name: 'pull', type: 'number', default: '48', range: [20, 90, 2], description: 'How far the string stretches before it goes off, in px.' },
    { name: 'onPop', type: '() => void', description: 'Called on every pop.' },
    ...COMMON_PROPS,
  ],
  usage: `<PopperStringPull from="12-26" to="01-02">
  <PartyCard />
</PopperStringPull>`,
  tryIt: 'Grab the gold ring and pull it away from the cone. It points wherever you pull from.',
  since: '0.4.0',
}
