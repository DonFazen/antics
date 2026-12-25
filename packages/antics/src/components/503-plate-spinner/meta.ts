import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: '503-plate-spinner',
  name: 'PlateSpinner503',
  title: 'Plate Spinner',
  category: 'downtime',
  catalogId: 'M0452',
  description:
    'Busy servers as plates wobbling on sticks above your "we are at capacity" message. Click or flick a plate to spin it back up and see how long you can keep them all going. When capacity frees up the plates steady themselves and take a bow.',
  tags: ['503', 'overloaded', 'busy', 'plates', 'keep-up game'],
  tech: 'canvas',
  interaction: ['click', 'flick', 'keys'],
  reducedMotion: 'The plates sit level and still on their sticks; there is no game and no score.',
  maxObjects: 6,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The "we are busy" message and its retry action. Shown under the plates the whole time.' },
    { name: 'ready', type: 'boolean', default: 'false', description: 'The service has capacity again: the plates steady themselves, take a bow and stay level.' },
    { name: 'plates', type: 'number', default: '4', description: 'How many plates, 2 to 6.' },
    { name: 'height', type: 'number', default: '120', description: 'Height of the plate area in px.' },
    { name: 'plate', type: 'string', default: '"#e8ecf3"', description: 'Plate colour.' },
    { name: 'rim', type: 'string', default: '"#7aa2ff"', description: 'Rim colour.' },
    { name: 'warn', type: 'string', default: '"#fbbf24"', description: 'Rim colour of a plate that is about to stop.' },
    { name: 'stick', type: 'string', default: '"#7d8699"', description: 'Stick colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<PlateSpinner503 ready={hasCapacity}>
  <p>We are at capacity. You will get in automatically.</p>
  <button onClick={retry}>Try now</button>
</PlateSpinner503>`,
  tryIt: 'Click a wobbling plate, or sweep the pointer across the row, to spin the plates back up before one stops. The outline button simulates capacity freeing up.',
  since: '0.2.0',
}
