import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'wipe-foggy-pane',
  name: 'WipeFoggyPane',
  title: 'Wipe Foggy Pane',
  category: 'seasons',
  catalogId: 'M0253',
  description:
    'A card, image or hero panel mists over like a cold window. Move the cursor or a finger across it to wipe clear streaks and doodle; drops run down from the wipes and the fog slowly creeps back.',
  tags: ['winter', 'fog', 'glass', 'wipe', 'doodle', 'reveal'],
  tech: 'canvas',
  interaction: ['hover', 'drag'],
  reducedMotion: 'The fog appears at once and wiping still works, but wipes simply stay clear: no drips, no fog creeping back.',
  season: { from: '11-15', to: '02-28', label: 'Cold months (northern hemisphere)' },
  maxObjects: 910,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card, image or panel that mists over.' },
    { name: 'color', type: 'string', default: '"#c9d6e4"', description: 'Fog colour. Go darker on light pages.' },
    { name: 'density', type: 'number', default: '0.88', description: 'How opaque the fog is, 0 to 1.' },
    { name: 'brush', type: 'number', default: '20', description: 'Radius of the fingertip, in px.' },
    { name: 'refog', type: 'number', default: '7', description: 'Seconds until a wiped streak has misted over again.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the fog, in px, to match the wrapped element.' },
    { name: 'doodle', type: 'boolean', default: 'true', description: 'Start with a small finger-drawn smiley so people get the idea.' },
    ...COMMON_PROPS,
  ],
  usage: `<WipeFoggyPane from="11-15" to="02-28" radius={16}>
  <HeroCard />
</WipeFoggyPane>`,
  tryIt: 'Move the cursor across the misted card to wipe it clear, write something, then watch the drops run and the fog return.',
}
