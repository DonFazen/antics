import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'dungeon-map-sitemap',
  name: 'DungeonMapSitemap',
  title: 'Dungeon Map Sitemap',
  category: 'easter-eggs',
  catalogId: 'M0939',
  description:
    'A secret word draws your sitemap over the wrapped area as a character-cell dungeon. Every page is a room and you are the @ sign: walk with the arrow keys or click a room, and unexplored rooms stay dark with their names hidden until you step inside. Escape folds the map away.',
  tags: ['text mode', 'roguelike', 'sitemap', 'keyboard', 'map'],
  tech: 'dom',
  interaction: ['type', 'keys', 'click'],
  reducedMotion: 'The map fades in without scaling, the @ does not blink, and a clicked room is reached in one jump instead of a walk.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the map covers while it is open.' },
    { name: 'rooms', type: '{ id: string; label: string }[]', description: 'Your pages, up to six. The first is where the explorer starts.' },
    { name: 'open', type: 'boolean', description: 'Open the map without the secret word, for a menu item or a demo button.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The map opened or closed itself (word typed, Escape, the ESC button).' },
    { name: 'onEnter', type: '(id: string, first: boolean) => void', description: 'The explorer walked through a door into a room. Navigate here if you like.' },
    { name: 'word', type: 'string', default: '"map"', description: 'Secret word, typed anywhere outside a text field.' },
    { name: 'color', type: 'string', default: '"#7cf5a5"', description: 'Map ink colour.' },
    { name: 'accent', type: 'string', default: '"#ffd23f"', description: 'Colour of the explorer.' },
    { name: 'background', type: 'string', default: '"rgba(8,12,16,.96)"', description: 'Backdrop colour.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the backdrop in px.' },
    { name: 'storageKey', type: 'string', description: 'Remember discovered rooms in localStorage under this key.' },
    ...COMMON_PROPS,
  ],
  usage: `<DungeonMapSitemap
  rooms={[{ id: '/', label: 'Home' }, { id: '/docs', label: 'Docs' }, { id: '/pricing', label: 'Pricing' }]}
  onEnter={(path) => router.push(path)}
>
  <AppShell />
</DungeonMapSitemap>`,
  tryIt: 'Type "map" (or press the "Unfold the map" button), then walk the @ with the arrow keys or W A S D, or click a room. Escape closes it.',
  since: '0.2.0',
}
