import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'caught-up-sunrise-line',
  name: 'CaughtUpSunriseLine',
  title: 'Caught-Up Sunrise',
  category: 'wins',
  catalogId: 'M0637',
  description:
    'The "all caught up" divider in a feed. When the last item is read a small sun rises from behind the line and tints it warm. Drag the sun along the line to move the day from pink dawn through gold noon to an ember dusk.',
  tags: ['inbox-zero', 'caught-up', 'divider', 'sun', 'drag'],
  tech: 'dom',
  interaction: ['drag', 'keys'],
  reducedMotion: 'The sun and tint appear at once, with no rise; dragging still works.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The label under the line, e.g. "You\'re all caught up".' },
    { name: 'caughtUp', type: 'boolean', default: 'true', description: 'Nothing left to read: the sun rises. Turning it off sets the sun.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'A plain disc, a disc with rays, or longer rays and a wider glow.' },
    { name: 'at', type: 'number', default: '0.3', description: 'Where the sun comes up along the line, 0 (dawn, left) to 1 (dusk, right).' },
    { name: 'size', type: 'number', default: '26', description: 'Sun diameter in px.' },
    { name: 'colors', type: '[string, string, string]', default: 'pink, gold, ember', description: 'Sun and tint colours at dawn, noon and dusk.' },
    { name: 'lineColor', type: 'string', default: '"rgba(128,136,152,.4)"', description: 'Colour of the divider line before it is tinted.' },
    ...COMMON_PROPS,
  ],
  usage: `<CaughtUpSunriseLine caughtUp={unread === 0}>
  <p>You're all caught up</p>
</CaughtUpSunriseLine>`,
  tryIt: 'Drag the sun along the line from dawn to dusk. Press "2 new messages", then mark them read to watch it rise again.',
  since: '0.2.0',
}
