import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'campfire-ember-poke',
  name: 'CampfireEmberPoke',
  title: 'Campfire',
  category: 'seasons',
  goes: ['card', 'page'],
  catalogId: 'M0291',
  since: '0.4.0',
  description:
    'A campfire burns under your empty state. Poke it with the cursor for a shower of sparks, or throw on one of the spare logs and watch it roar. Embers float up and slide along the undersides of what is above. Left alone it sinks to a glow; poke it to bring it back.',
  tags: ['autumn', 'fire', 'sparks', 'empty state', 'drag'],
  tech: 'canvas',
  interaction: ['hover', 'click', 'drag', 'throw'],
  reducedMotion: 'The fire is drawn still with no sparks. Logs can still be moved onto it.',
  season: { from: '09-15', to: '11-30', label: 'Autumn' },
  maxObjects: 266,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What sits above the fire, for example an empty state. Embers bump along under it.' },
    { name: 'size', type: 'number', default: '110', range: [60, 150, 5], description: 'Width of the fire in px.' },
    { name: 'colors', type: 'string[]', default: '["#ff4a1c","#ff9a1f","#ffe27a"]', description: 'Flame colours, outside to inside.' },
    { name: 'logColor', type: 'string', default: '"#7a4a2a"', description: 'Colour of the logs.' },
    { name: 'embers', type: 'number', default: '1', range: [0.2, 2.5, 0.1], description: 'How many embers and sparks fly.' },
    { name: 'logs', type: 'number', default: '3', range: [0, 6, 1], description: 'Spare logs lying beside the fire.' },
    { name: 'burnTime', type: 'number', default: '25', range: [3, 90, 1], description: 'Seconds the fire burns before it sinks to a glow if nobody touches it.' },
    { name: 'onLog', type: '() => void', description: 'Called when a log lands on the fire.' },
    ...COMMON_PROPS,
  ],
  usage: `<CampfireEmberPoke>
  <EmptyState title="Nothing here yet" />
</CampfireEmberPoke>`,
  tryIt: 'Swish the cursor through the flames, then throw a log on the fire.',
}
