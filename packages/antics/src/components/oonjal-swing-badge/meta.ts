import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'oonjal-swing-badge',
  name: 'OonjalSwingBadge',
  title: 'Oonjal Swing',
  category: 'asian-festivals',
  catalogId: 'M0031',
  description:
    'A flower-decked plank swing, the oonjal of Onam, hangs on two garlanded ropes under a navbar or card with a badge seated on it. Push it with the cursor or drag it back and let go, and it swings with real pendulum motion until it settles.',
  tags: ['onam', 'swing', 'pendulum', 'badge', 'flowers'],
  tech: 'canvas',
  interaction: ['push', 'drag', 'release'],
  reducedMotion: 'The swing hangs still with its badge. No swinging, no petals.',
  season: { from: '08-15', to: '09-15', label: 'Onam (dates vary by year)' },
  maxObjects: 15,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the swing hangs under.' },
    { name: 'label', type: 'string', default: '"new"', description: 'Text of the badge seated on the swing.' },
    { name: 'at', type: 'number', default: '0.8', description: 'Where along the bottom edge it hangs, 0 (left) to 1 (right).' },
    { name: 'length', type: 'number', default: '64', description: 'Rope length in px.' },
    { name: 'plankColor', type: 'string', default: '"#8b5a2b"', description: 'Colour of the wooden plank.' },
    { name: 'ropeColor', type: 'string', default: '"#c9a46a"', description: 'Colour of the ropes.' },
    { name: 'flowerColors', type: 'string[]', default: 'marigold, yellow, jasmine', description: 'Flower colours for the garlands, used in turn.' },
    { name: 'badgeColor', type: 'string', default: '"#ffb627"', description: 'Badge fill.' },
    { name: 'badgeTextColor', type: 'string', default: '"#231503"', description: 'Badge text colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<OonjalSwingBadge label="new" at={0.8} from="08-15" to="09-15">
  <Navbar />
</OonjalSwingBadge>`,
  tryIt: 'Sweep the cursor through the swing to push it, or drag the seat to one side and let go.',
  since: '0.2.0',
}
