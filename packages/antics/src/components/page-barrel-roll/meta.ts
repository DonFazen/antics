import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'page-barrel-roll',
  name: 'PageBarrelRoll',
  title: 'Page Barrel Roll',
  category: 'easter-eggs',
  catalogId: 'M0904',
  description:
    'Press R twice and whatever you wrap spins through one full turn, shrinking just enough that its corners stay inside its own box. Keep the second press held and it keeps rolling and gathers speed; let go and it coasts round to land exactly upright. Escape stops it level.',
  tags: ['barrel roll', 'rotate', 'key trigger', 'momentum', 'whole area'],
  tech: 'dom',
  interaction: ['keys', 'hold'],
  reducedMotion: 'No rotation: the area dips to a faint fade and back once.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area that rolls. It keeps working while it turns.' },
    { name: 'open', type: 'boolean', description: 'Do one roll now without the keys, for a demo button. `false` stops it level.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'A roll started (keys) or ended (landed upright, Escape).' },
    { name: 'hotkey', type: 'string', default: '"r"', description: 'Key to press twice quickly. Keep the second press held to keep rolling.' },
    { name: 'direction', type: '1 | -1', default: '1', description: '1 rolls clockwise, -1 anticlockwise.' },
    { name: 'duration', type: 'number', default: '1100', description: 'Length of a single roll, in ms.' },
    { name: 'fit', type: 'boolean', default: 'true', description: 'Shrink while turning so the corners never leave the element\'s own box.' },
    ...COMMON_PROPS,
  ],
  usage: `<PageBarrelRoll hotkey="r">
  <Dashboard />
</PageBarrelRoll>`,
  tryIt: 'Press R twice quickly (or press "Do a barrel roll"). Keep the second R held down to keep rolling faster, then let go and it lands upright. Escape stops it level.',
  since: '0.2.0',
}
