import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'confetti-broom-sweep',
  name: 'ConfettiBroomSweep',
  title: 'Confetti Broom Sweep',
  category: 'holidays',
  goes: ['card', 'bar'],
  catalogId: 'M0149',
  description:
    'It is 1 January and last night’s confetti is still lying all over your card. The cursor carries a broom: push the litter over the edge and it tumbles away. Sweep off the last bit and the card gleams.',
  tags: ['new-year', 'confetti', 'cursor', 'cleaning', 'party'],
  tech: 'canvas',
  interaction: ['hover', 'sweep'],
  reducedMotion: 'Confetti under the broom disappears instead of sliding, and there is no gleam.',
  season: { from: '01-01', to: '01-04', label: "New Year's Day" },
  maxObjects: 91,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the party happened on. It stays clickable.' },
    { name: 'count', type: 'number', default: '90', range: [10, 200, 10], description: 'Bits of paper lying around. Changing it throws a fresh lot.' },
    { name: 'colors', type: 'string[]', default: '["#ff4d6d","#ffd23f","#2ec4b6","#6c8cff","#ff9f1c"]', description: 'Paper colours.' },
    { name: 'broom', type: 'number', default: '44', range: [24, 90, 2], description: 'Width of the broom in px.' },
    { name: 'bristle', type: 'string', default: '"#e0b354"', description: 'Colour of the bristles.' },
    { name: 'onClean', type: '() => void', description: 'Called once when the last bit is swept off.' },
    ...COMMON_PROPS,
  ],
  usage: `<ConfettiBroomSweep from="01-01" to="01-04">
  <YourCard />
</ConfettiBroomSweep>`,
  tryIt: 'Sweep the cursor across the card and push everything over the edge.',
  since: '0.4.0',
}
