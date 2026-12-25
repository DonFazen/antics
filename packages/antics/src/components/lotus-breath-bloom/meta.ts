import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'lotus-breath-bloom',
  name: 'LotusBreathBloom',
  title: 'Lotus Breath Bloom',
  category: 'asian-festivals',
  catalogId: 'M0053',
  description:
    'A closed lotus bud rests on a lily pad at the bottom edge of a text area. Press and hold and the petals open slowly; let go and they fold again. It works as a quiet breathing toy, in for four seconds and out for six, and never takes focus away from your typing.',
  tags: ['vesak', 'lotus', 'breathing', 'calm', 'press and hold'],
  tech: 'canvas',
  interaction: ['press and hold', 'release'],
  reducedMotion: 'A still flower. A press opens or closes it at once, with no slow motion, ripple or motes.',
  season: { from: '04-25', to: '06-05', label: 'Vesak (dates vary by year)' },
  maxObjects: 9,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the lotus rests on, such as a text area.' },
    { name: 'at', type: 'number', default: '0.86', description: 'Where along the bottom edge it sits, 0 (left) to 1 (right).' },
    { name: 'inhale', type: 'number', default: '4', description: 'Seconds of holding for the flower to open fully.' },
    { name: 'exhale', type: 'number', default: '6', description: 'Seconds for it to fold again after release.' },
    { name: 'petalColor', type: 'string', default: '"#ec5f9c"', description: 'Colour of the petal tips.' },
    { name: 'padColor', type: 'string', default: '"#3f8f5f"', description: 'Colour of the lily pad.' },
    { name: 'glow', type: 'number', default: '1', description: 'Strength of the soft glow behind the flower, 0 to 1.' },
    { name: 'onBreath', type: '(count: number) => void', description: 'Called with the running count each time the flower opens fully.' },
    ...COMMON_PROPS,
  ],
  usage: `<LotusBreathBloom from="04-25" to="06-05">
  <textarea placeholder="Write a note…" />
</LotusBreathBloom>`,
  tryIt: 'Press and hold the lotus while you breathe in until it is fully open, then let go and breathe out as it folds.',
  since: '0.2.0',
}
