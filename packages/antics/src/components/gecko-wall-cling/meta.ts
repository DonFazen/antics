import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'gecko-wall-cling',
  name: 'GeckoWallCling',
  title: 'Gecko Wall Cling',
  category: 'easter-eggs',
  goes: ['card', 'input'],
  catalogId: 'M0350',
  description:
    'A gecko clings to the outside edge of a card and dashes round it. Pull it off, toe by toe, and throw it: it slaps back on wherever it lands. Pull its tail and the tail comes off in your hand, still wriggling, and the gecko runs for it while a new one grows.',
  tags: ['gecko', 'lizard', 'sticky', 'pet', 'throw', 'tail'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'pull', 'move'],
  reducedMotion: 'The gecko keeps still. It can still be moved to another edge, and its tail still comes off.',
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or panel the gecko clings to. Leave about 40 px of room round it.' },
    { name: 'size', type: 'number', default: '150', range: [90, 210, 5], description: 'Length of the gecko, nose to tail, in px.' },
    { name: 'color', type: 'string', default: '"#57c98a"', description: 'Skin colour.' },
    { name: 'spotColor', type: 'string', default: '"#ffb454"', description: 'Colour of the spots and toe pads.' },
    { name: 'speed', type: 'number', default: '1', range: [0.2, 3, 0.1], description: 'Running speed.' },
    { name: 'regrow', type: 'number', default: '5', range: [1, 20, 1], description: 'Seconds a lost tail takes to grow back.' },
    { name: 'radius', type: 'number', default: '14', range: [0, 40, 1], description: 'Corner radius of the wrapped element, in px.' },
    { name: 'onTailDrop', type: '() => void', description: 'Called when the tail comes off.' },
    ...COMMON_PROPS,
  ],
  usage: `<GeckoWallCling>
  <Card />
</GeckoWallCling>`,
  tryIt: 'Grab the gecko by its back and throw it, then grab its tail and pull.',
  since: '0.4.0',
}
