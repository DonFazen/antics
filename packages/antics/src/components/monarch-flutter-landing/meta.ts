import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'monarch-flutter-landing',
  name: 'MonarchFlutterLanding',
  title: 'Monarch Landing',
  category: 'seasons',
  goes: ['input', 'card', 'page'],
  catalogId: 'M0241',
  since: '0.4.0',
  description:
    'Monarch butterflies settle along the top of whatever has focus, slowly opening and closing their wings, and move over when the focus moves. Come near and they lift off. Hold the press on empty space and the whole swarm circles your cursor; let go and they burst away.',
  tags: ['butterflies', 'autumn', 'focus', 'swarm', 'nature'],
  tech: 'canvas',
  interaction: ['hold', 'hover', 'focus'],
  reducedMotion: 'The butterflies sit still on the focused element and appear on the next one without flying.',
  season: { from: '09-15', to: '11-15', label: 'Monarch migration' },
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'A form, a card, or any piece of page.' },
    { name: 'count', type: 'number', default: '9', range: [1, 40, 1], description: 'How many butterflies.' },
    { name: 'size', type: 'number', default: '1', range: [0.5, 2, 0.1], description: 'Butterfly size.' },
    { name: 'color', type: 'string', default: '"#ff8a1f"', description: 'Wing colour.' },
    { name: 'edgeColor', type: 'string', default: '"#241a26"', description: 'Colour of the veins and wing edges.' },
    { name: 'dotColor', type: 'string', default: '"#ffffff"', description: 'Colour of the dots along the edge.' },
    { name: 'speed', type: 'number', default: '1', range: [0.4, 2, 0.1], description: 'How fast they fly.' },
    { name: 'onRelease', type: '() => void', description: 'Called when the gathered swarm is let go.' },
    ...COMMON_PROPS,
  ],
  usage: `<MonarchFlutterLanding>
  <form>…</form>
</MonarchFlutterLanding>`,
  tryIt: 'Hold the mouse down on empty space to gather the swarm, then let go. Click a field to call them over.',
}
