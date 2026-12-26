import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'ink-splat-click',
  name: 'InkSplatClick',
  title: 'Ink Splat Click',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  catalogId: 'M0772',
  description:
    'Every click throws a wet ink splat on the page: it bursts, runs down in drips and dries away. Hold the button and a drop swells under the pointer; let go for a much bigger blot. Buttons and links underneath still get their clicks.',
  tags: ['click', 'ink', 'splat', 'paint', 'drip'],
  tech: 'canvas',
  interaction: ['click', 'hold'],
  reducedMotion: 'The splat appears at full size with its drips in place, then fades.',
  maxObjects: 14,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The surface to splat. It keeps every click.' },
    { name: 'colors', type: 'string[]', default: '["#7c4dff","#ff3d81","#00c2a8","#ffb020"]', description: 'Ink colours, used in turn.' },
    { name: 'size', type: 'number', default: '34', range: [10, 90, 1], description: "Radius of a quick click's splat in px." },
    { name: 'maxGrowth', type: 'number', default: '3', range: [1, 6, 0.5], description: 'How many times bigger a fully held splat is.' },
    { name: 'holdTime', type: 'number', default: '1.2', range: [0.2, 4, 0.1], description: 'Seconds of holding for the biggest splat.' },
    { name: 'drip', type: 'number', default: '1', range: [0, 2, 0.1], description: 'How far the ink runs down.' },
    { name: 'life', type: 'number', default: '7', range: [1, 30, 1], description: 'Seconds before a splat has dried away.' },
    ...COMMON_PROPS,
  ],
  usage: `<InkSplatClick colors={['#7c4dff', '#ff3d81']}>
  <PosterPage />
</InkSplatClick>`,
  tryIt: 'Click anywhere to splat ink. Hold, then let go, for a huge one.',
  since: '0.4.0',
}
