import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'goldfish-bowl-corner',
  name: 'GoldfishBowlCorner',
  title: 'Goldfish Bowl Corner',
  category: 'easter-eggs',
  goes: ['card', 'bar', 'input'],
  catalogId: 'M0171',
  description:
    'A round goldfish bowl stands on the corner of a card and the fish follows the cursor around the glass. Tap the fish and it leaps out, somersaults and splashes back in; knock on the glass and it darts off. Drag the bowl along the edge and the water slops over the rim. Scrolling stirs it too.',
  tags: ['goldfish', 'fish', 'water', 'pet', 'cursor', 'slosh'],
  tech: 'canvas',
  interaction: ['move', 'click', 'drag', 'scroll'],
  reducedMotion: 'The bowl is still and the fish only turns to face the cursor. The bowl can still be moved.',
  maxObjects: 61,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar the bowl stands on.' },
    { name: 'size', type: 'number', default: '120', range: [70, 180, 5], description: 'Width of the bowl in px.' },
    { name: 'side', type: '"left" | "right"', default: '"right"', description: 'Which top corner it stands on.' },
    { name: 'color', type: 'string', default: '"#ff7a1a"', description: 'Fish colour.' },
    { name: 'waterColor', type: 'string', default: '"#4fb8e8"', description: 'Water colour.' },
    { name: 'gravelColors', type: 'string[]', default: '["#f4c95d","#e8e2d0","#6fc3a8","#e58a7b"]', description: 'Pebble colours.' },
    { name: 'leap', type: 'number', default: '70', range: [20, 90, 5], description: 'How high the fish leaps out of the bowl, in px.' },
    { name: 'onLeap', type: '() => void', description: 'Called each time the fish leaps.' },
    ...COMMON_PROPS,
  ],
  usage: `<GoldfishBowlCorner>
  <Card />
</GoldfishBowlCorner>`,
  tryIt: 'Move the cursor around the bowl, tap the fish to make it leap out, then drag the bowl quickly from side to side.',
  since: '0.4.0',
}
