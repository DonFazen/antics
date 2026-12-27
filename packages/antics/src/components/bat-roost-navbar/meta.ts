import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'bat-roost-navbar',
  name: 'BatRoostNavbar',
  title: 'Bat Roost',
  category: 'holidays',
  goes: ['bar', 'card', 'page'],
  catalogId: 'M0234',
  since: '0.4.0',
  description:
    'Bats hang asleep from the undersides of your navbar and cards, wrapped in their wings. Come close and they open their eyes; poke one, swish past or scroll hard and the whole colony bursts into the air, then settles in new places.',
  tags: ['halloween', 'bats', 'navbar', 'startle', 'creature'],
  tech: 'canvas',
  interaction: ['click', 'hover', 'scroll'],
  reducedMotion: 'The bats hang still with their eyes open. A poke moves them to new places without flying.',
  season: { from: '10-20', to: '11-02', label: 'Halloween' },
  maxObjects: 24,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar, or a whole piece of page with a bar and cards in it.' },
    { name: 'roosts', type: 'string', description: 'CSS selector for the elements inside with an underside to hang from. By default each direct child.' },
    { name: 'count', type: 'number', default: '6', range: [1, 24, 1], description: 'How many bats.' },
    { name: 'size', type: 'number', default: '1', range: [0.6, 1.8, 0.1], description: 'Bat size.' },
    { name: 'color', type: 'string', default: '"#7d6a9c"', description: 'Fur colour. The wings are a darker shade of it.' },
    { name: 'eyeColor', type: 'string', default: '"#ffd84d"', description: 'Eye colour.' },
    { name: 'airtime', type: 'number', default: '3.5', range: [1, 12, 0.5], description: 'Seconds they flap about before roosting again.' },
    { name: 'room', type: 'number', default: '90', range: [50, 300, 10], description: 'Room below the element to fly in, in px.' },
    { name: 'onStartle', type: '() => void', description: 'Called when something startles them.' },
    ...COMMON_PROPS,
  ],
  usage: `<BatRoostNavbar roosts="nav, .card">
  <nav>…</nav>
  <div className="card">…</div>
</BatRoostNavbar>`,
  tryIt: 'Poke a sleeping bat, or swish the cursor past them.',
}
