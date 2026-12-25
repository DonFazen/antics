import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'bird-perch-navbar',
  name: 'BirdPerchNavbar',
  title: 'Bird Perch Navbar',
  category: 'seasons',
  catalogId: 'M0344',
  description:
    'Small birds perch along the top edge of a navbar or card, hopping, turning and pecking. Whip the cursor past and the nearby ones take off; click in the air above the edge to drop crumbs and they fly back, hop over and eat them one by one.',
  tags: ['spring', 'birds', 'navbar', 'feed', 'perch', 'ambient'],
  tech: 'canvas',
  interaction: ['click', 'hover'],
  reducedMotion: 'Shows the birds perched and still. No hopping, flying or crumbs.',
  season: { from: '03-20', to: '06-20', label: 'Spring (northern hemisphere)' },
  maxObjects: 20,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The navbar or card whose top edge the birds perch on.' },
    { name: 'count', type: 'number', default: '3', description: 'How many birds, at most 8.' },
    { name: 'colors', type: 'string[]', default: 'tan, blue, rust, olive', description: 'Feather colours, used in turn.' },
    { name: 'belly', type: 'string', default: '"#f4ead8"', description: 'Belly colour.' },
    { name: 'crumb', type: 'string', default: '"#ecd9a6"', description: 'Crumb colour. Go darker on light pages.' },
    { name: 'scare', type: 'number', default: '650', description: 'Cursor speed, in px/s, that startles a nearby bird.' },
    { name: 'size', type: 'number', default: '1', description: 'Scale of the birds.' },
    { name: 'headroom', type: 'number', default: '76', description: 'Room above the element for flying and for dropping crumbs, in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<BirdPerchNavbar from="03-20" to="06-20">
  <Navbar />
</BirdPerchNavbar>`,
  tryIt: 'Click just above the navbar to drop crumbs and watch the birds hop over. Whip the cursor past them to send them flying.',
  since: '0.2.0',
}
