import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'browse-lazy-susan',
  name: 'BrowseLazySusan',
  title: 'Lazy Susan Browse',
  category: 'downtime',
  goes: ['page', 'card'],
  catalogId: 'M0483',
  description:
    'When a search finds nothing, serve something else: a wooden lazy susan of silver covered dishes. Give it a spin and the dishes slide outwards as it whirls; when it stops, the lid at the front lifts off to show a category and the link below takes you there. Tap any dish to bring it round.',
  tags: ['no results', 'browse', 'turntable', 'spin', 'food'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'It turns with your hand and snaps to the nearest dish, without spinning on.',
  maxObjects: 8,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your "no results" message, shown above the table.' },
    { name: 'items', type: '{ label: string; href: string; icon: string }[]', default: 'six kinds of food', description: 'Categories to browse, four to eight. The icon is any character or emoji.' },
    { name: 'linkText', type: 'string', default: '"Browse"', description: 'Words before the category on the link.' },
    { name: 'onPick', type: '(item) => void', description: 'Called when a category stops at the front.' },
    { name: 'woodColor', type: 'string', default: '"#b9783f"', description: 'Wood colour.' },
    { name: 'lidColor', type: 'string', default: '"#d5dce8"', description: 'Lid colour.' },
    { name: 'linkColor', type: 'string', default: '"#ffd166"', description: 'Link button colour.' },
    { name: 'spin', type: 'number', default: '1', range: [0.3, 3, 0.1], description: 'How long a flick keeps it spinning.' },
    ...COMMON_PROPS,
  ],
  usage: `<BrowseLazySusan items={categories}>
  <h2>No results for “pinapple”</h2>
</BrowseLazySusan>`,
  tryIt: 'Flick the table to spin it hard, or tap a dish to bring it to the front.',
  since: '0.4.0',
}
