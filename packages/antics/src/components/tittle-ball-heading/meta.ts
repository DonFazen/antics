import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'tittle-ball-heading',
  name: 'TittleBallHeading',
  title: 'Loose Dot Heading',
  category: 'cursor-toys',
  goes: ['text'],
  catalogId: 'M0815',
  description:
    'The dot on every i and j, and every full stop, is a loose ball. Grab one and throw it: it bounces and rolls along the tops of the letters, which dip under it, and knocks other dots loose. After a few seconds it hops back into place. The heading stays real text.',
  tags: ['text', 'heading', 'ball', 'physics', 'throw'],
  tech: 'canvas',
  interaction: ['drag', 'throw'],
  reducedMotion: 'Dots can be lifted and moved. They go straight back when you let go, without bouncing.',
  maxObjects: 24,
  props: [
    { name: 'text', type: 'string', default: '"Tiny things, big joy."', description: 'The heading. Needs an i, a j or a full stop.' },
    { name: 'as', type: "'h1' | 'h2' | 'h3' | 'p' | 'span'", default: "'h2'", description: 'Tag to render.' },
    { name: 'colors', type: 'string[]', default: '["#ff5c4d","#ffc233","#37c98b","#4d9dff"]', description: 'Colours of the balls, in turn.' },
    { name: 'ballSize', type: 'number', default: '1.35', range: [0.8, 2, 0.05], description: 'Size of the balls compared with the printed dots.' },
    { name: 'bounce', type: 'number', default: '0.72', range: [0, 0.95, 0.05], description: 'How bouncy the balls are.' },
    { name: 'gravity', type: 'number', default: '1500', range: [200, 3000, 100], description: 'Pull of gravity, in px/s².' },
    { name: 'returnAfter', type: 'number', default: '4', range: [1, 15, 0.5], description: 'Seconds before a loose dot hops back.' },
    ...COMMON_PROPS,
  ],
  usage: `<TittleBallHeading
  as="h1"
  text="Thinking in pixels."
  style={{ fontSize: 56, fontWeight: 800 }}
/>`,
  tryIt: 'Grab the dot of an i and throw it along the tops of the letters.',
  since: '0.4.0',
}
