import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'desk-cactus-bloom',
  name: 'DeskCactusBloom',
  title: 'Desk Cactus Bloom',
  category: 'seasons',
  goes: ['card', 'bar', 'page'],
  catalogId: 'M0339',
  description:
    'A potted cactus stands on a card with a watering can beside it. Hold the can over it and it drinks: it swells up and flowers pop open one after the other. Keep pouring and it gets rounder and rounder, until it bursts into a fountain. Poking it is not a good idea.',
  tags: ['cactus', 'plant', 'water', 'flowers', 'pour', 'burst'],
  tech: 'canvas',
  interaction: ['drag', 'pour', 'click'],
  reducedMotion: 'Nothing sways or sprays. Holding the can over the cactus still makes it swell and flower.',
  maxObjects: 240,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the cactus stands on. Leave about 220 px above it.' },
    { name: 'size', type: 'number', default: '150', range: [90, 190, 5], description: 'Height of the cactus with its pot in px.' },
    { name: 'at', type: 'number', default: '0.3', range: [0, 1, 0.01], description: 'Where it stands, 0 left to 1 right.' },
    { name: 'color', type: 'string', default: '"#4fae6a"', description: 'Cactus colour.' },
    { name: 'flowerColors', type: 'string[]', default: '["#ff6fa5","#ffb43d","#ff8a5c"]', description: 'Flower colours, used in turn.' },
    { name: 'potColor', type: 'string', default: '"#d9774a"', description: 'Pot colour.' },
    { name: 'canColor', type: 'string', default: '"#6d8fe0"', description: 'Watering can colour.' },
    { name: 'dry', type: 'number', default: '40', range: [4, 120, 2], description: 'Seconds a full cactus takes to dry out.' },
    { name: 'onBurst', type: '() => void', description: 'Called when it is given too much and bursts.' },
    ...COMMON_PROPS,
  ],
  usage: `<DeskCactusBloom>
  <Card />
</DeskCactusBloom>`,
  tryIt: 'Pick up the watering can and hold it over the cactus. Then keep pouring.',
  since: '0.4.0',
}
