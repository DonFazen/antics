import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rakhi-thread-tie',
  name: 'RakhiThreadTie',
  title: 'Rakhi Thread Tie',
  category: 'asian-festivals',
  goes: ['button', 'card'],
  catalogId: 'M0041',
  description:
    'A rakhi hangs on a peg above a button or avatar. Drag it onto the element and let go: the thread whips round the outline and ties itself in a bow, with tassels that sway as you scroll. Tap the charm to change it, or pull it to undo the knot.',
  tags: ['raksha-bandhan', 'thread', 'bow', 'avatar', 'charm'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'hover', 'scroll', 'keys'],
  reducedMotion: 'It is tied, changed and undone at once, without the whip or swaying.',
  season: { from: '08-01', to: '08-31', label: 'Raksha Bandhan' },
  maxObjects: 78,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button, avatar or card to tie it around.' },
    { name: 'charm', type: "'flower' | 'sun' | 'star' | 'feather'", default: "'flower'", description: 'Design of the charm. Tapping the tied charm shows the next one.' },
    { name: 'charmColors', type: '[string, string, string]', default: '["#ff9f1c","#e3265f","#35d0c4"]', description: 'Charm colours: outside, inside and the stone.' },
    { name: 'threadColors', type: '[string, string]', default: '["#e8203f","#ffd257"]', description: 'The two strands of the thread.' },
    { name: 'tasselColor', type: 'string', default: '"#ff3d77"', description: 'Tassel colour.' },
    { name: 'size', type: 'number', default: '21', range: [14, 32, 1], description: 'Radius of the charm in px.' },
    { name: 'onTie', type: '(tied: boolean) => void', description: 'Called when it is tied or pulled off.' },
    ...COMMON_PROPS,
  ],
  usage: `<RakhiThreadTie charm="flower">
  <Avatar />
</RakhiThreadTie>`,
  tryIt: 'Drag the rakhi onto the picture and let go. Then tap the charm, or pull it off.',
  since: '0.4.0',
}
