import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'daisy-petal-decider',
  name: 'DaisyPetalDecider',
  title: 'Daisy Petal Decider',
  category: 'holidays',
  catalogId: 'M0159',
  description:
    'A daisy grows around any round avatar or spinner. Pluck its petals one at a time and they flutter down while the answer flips between two labels; the last petal decides, then a fresh flower with a new number of petals grows back.',
  tags: ['valentines', 'daisy', 'oracle', 'yes-no', 'avatar'],
  tech: 'dom',
  interaction: ['click', 'keys'],
  reducedMotion: 'Petals appear and vanish without growing or fluttering.',
  season: { from: '02-10', to: '02-14', label: "Valentine's Day" },
  maxObjects: 16,
  props: [
    { name: 'children', type: 'ReactNode', description: 'A round element that becomes the middle of the daisy. It keeps working as normal.' },
    { name: 'labels', type: '[string, string]', default: '["Yes", "No"]', description: 'The two answers the petals alternate between.' },
    { name: 'petals', type: 'number', description: 'Number of petals, 2 to 16. Leave it out for a different number on every flower.' },
    { name: 'size', type: 'number', default: '30', description: 'Petal length in px.' },
    { name: 'color', type: 'string', default: '"#fff"', description: 'Petal colour.' },
    { name: 'center', type: 'string', default: '"#f6c343"', description: 'Colour of the ring around the middle and of the final answer.' },
    { name: 'regrow', type: 'number', default: '3', description: 'Seconds after the last petal before a new flower grows. 0 never regrows.' },
    { name: 'showLabel', type: 'boolean', default: 'true', description: 'Show the current answer in a small chip under the flower.' },
    { name: 'onPluck', type: '(label: string, left: number) => void', description: 'Called for each plucked petal with its answer and how many are left.' },
    { name: 'onDecide', type: '(label: string) => void', description: 'Called with the answer of the last petal.' },
    ...COMMON_PROPS,
  ],
  usage: `<DaisyPetalDecider from="02-10" to="02-14" labels={['Loves me', 'Loves me not']}>
  <Avatar />
</DaisyPetalDecider>`,
  tryIt: 'Click the petals one by one (or Tab to one and press Enter). The last petal gives the answer.',
  since: '0.2.0',
}
