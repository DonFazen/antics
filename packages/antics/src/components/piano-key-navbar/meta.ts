import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'piano-key-navbar',
  name: 'PianoKeyNavbar',
  title: 'Piano Navbar',
  category: 'cursor-toys',
  goes: ['bar'],
  catalogId: 'M0849',
  description:
    'A navigation bar that is a piano. Every link is a white key that dips and plays its note, with black keys in between. Press one, or hold and slide for a run while notes fly up. Links work as normal, and a slide never follows one by accident. It stays silent until the first press.',
  tags: ['navbar', 'piano', 'music', 'instrument', 'sound'],
  tech: 'dom',
  interaction: ['click', 'slide', 'hover', 'keys'],
  reducedMotion: 'Keys darken and play when pressed. They do not tilt and no notes fly up.',
  maxObjects: 25,
  props: [
    { name: 'items', type: '{ label, href?, onClick? }[]', description: 'The links, one for each white key from the left.' },
    { name: 'current', type: 'string', description: 'Label of the current page. Its key gets a dot.' },
    { name: 'keys', type: 'number', default: '10', range: [5, 15, 1], description: 'White keys in all, where there is room for them.' },
    { name: 'height', type: 'number', default: '128', range: [70, 190, 2], description: 'Height of the keys, in px.' },
    { name: 'caseColor', type: 'string', default: '"#1b1518"', description: 'Colour of the case.' },
    { name: 'feltColor', type: 'string', default: '"#b3243b"', description: 'Colour of the felt strip and the dot.' },
    { name: 'noteColors', type: 'string[]', default: '["#ff7a90","#ffc857","#5fd6a2","#6cb8ff","#c79bff"]', description: 'Colours of the notes that fly up.' },
    { name: 'sound', type: "'hover' | 'press' | 'off'", default: "'hover'", description: 'Sound while sweeping over the keys (after a first press), only while pressing, or never.' },
    { name: 'volume', type: 'number', default: '0.35', range: [0, 1, 0.05], description: 'Loudness.' },
    { name: 'label', type: 'string', default: '"Main"', description: 'Accessible label of the navigation.' },
    ...COMMON_PROPS,
  ],
  usage: `<PianoKeyNavbar
  current="Home"
  items={[
    { label: 'Home', href: '/' },
    { label: 'Lessons', href: '/lessons' },
    { label: 'Contact', href: '/contact' },
  ]}
/>`,
  tryIt: 'Press a key, then hold and slide along the bar for a run.',
  since: '0.4.0',
}
