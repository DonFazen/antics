import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'ladybug-crawl-border',
  name: 'LadybugCrawlBorder',
  title: 'Ladybug Crawl Border',
  category: 'seasons',
  goes: ['input', 'card', 'button'],
  catalogId: 'M0347',
  description:
    'Ladybugs walk all the way round the border of an input or card, upside down along the bottom. Poke one: its wing cases spring open and it whirrs off to another spot. Hold the cursor still and one flies over, sits on it for a while, then takes off again.',
  tags: ['ladybug', 'insect', 'spring', 'border', 'fly', 'cursor'],
  tech: 'canvas',
  interaction: ['click', 'hover', 'move'],
  reducedMotion: 'The ladybugs sit still. Poking one moves it straight to another spot.',
  season: { from: '03-20', to: '08-31', label: 'Spring and summer (northern hemisphere)' },
  maxObjects: 6,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The input, card or button they crawl round.' },
    { name: 'count', type: 'number', default: '2', range: [1, 6, 1], description: 'How many ladybugs, at most 6.' },
    { name: 'size', type: 'number', default: '48', range: [20, 72, 2], description: 'Length of a ladybug in px.' },
    { name: 'colors', type: 'string[]', default: '["#ee3f36","#f7a92f"]', description: 'Wing case colours, used in turn.' },
    { name: 'spotColor', type: 'string', default: '"#2b2230"', description: 'Colour of the spots, head and legs.' },
    { name: 'speed', type: 'number', default: '1', range: [0.2, 3, 0.1], description: 'Walking speed.' },
    { name: 'radius', type: 'number', default: '14', range: [0, 40, 1], description: 'Corner radius of the wrapped element, in px.' },
    { name: 'onVisit', type: '() => void', description: 'Called when one lands on the cursor.' },
    ...COMMON_PROPS,
  ],
  usage: `<LadybugCrawlBorder radius={12}>
  <SearchBox />
</LadybugCrawlBorder>`,
  tryIt: 'Poke a ladybug to make it fly, then hold the cursor still and wait for one to land on it.',
  since: '0.4.0',
}
