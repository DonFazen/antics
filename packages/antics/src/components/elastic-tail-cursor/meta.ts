import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'elastic-tail-cursor',
  name: 'ElasticTailCursor',
  title: 'Elastic Tail Cursor',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  catalogId: 'M0757',
  description:
    'A string of beads with a charm on the end, tied to your pointer. It swings with real weight, drapes over the edges of buttons and cards, wraps round corners and cracks like a whip. Take the pointer away and it drops and lies where it landed.',
  tags: ['cursor', 'rope', 'beads', 'physics', 'swing'],
  tech: 'canvas',
  interaction: ['move', 'whip', 'swing'],
  reducedMotion: 'The string hangs straight down from the pointer without swinging.',
  maxObjects: 31,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the tail lives in.' },
    { name: 'colors', type: 'string[]', default: '["#ff6b6b","#ffd166","#4ecdc4","#6c8cff","#f78fd3"]', description: 'Bead colours, repeated along the string.' },
    { name: 'charm', type: "'star' | 'heart' | 'ball'", default: "'star'", description: 'What hangs on the end.' },
    { name: 'charmColor', type: 'string', default: '"#ffc93c"', description: 'Colour of the charm.' },
    { name: 'beads', type: 'number', default: '14', range: [4, 30, 1], description: 'Number of beads.' },
    { name: 'size', type: 'number', default: '13', range: [5, 20, 1], description: 'Size of a bead in px.' },
    { name: 'gravity', type: 'number', default: '2200', range: [0, 5000, 100], description: 'Downward pull in px/s².' },
    { name: 'surfaces', type: 'string', default: '"[data-solid], button, input, textarea, select"', description: 'CSS selector for the elements it drapes over.' },
    ...COMMON_PROPS,
  ],
  usage: `<ElasticTailCursor charm="star" surfaces=".card, button">
  <Dashboard />
</ElasticTailCursor>`,
  tryIt: 'Swing the beads, drape them over a card or wrap them round its corner, then whip the pointer to make them crack.',
  since: '0.4.0',
}
