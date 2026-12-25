import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'snow-pile',
  name: 'SnowPile',
  title: 'Snow Pile',
  category: 'seasons',
  description:
    'Snow falls and piles up along the top edge of whatever you wrap. Move through it to roll a snowball, or hold a ball to carry it. Balls bump and trip each other and roll off the ends. Stack two for a snowman, three for a scarf; one more and it slumps into a heap.',
  tags: ['winter', 'snow', 'snowman', 'snowball', 'pile-up', 'stackable'],
  tech: 'canvas',
  interaction: ['hover', 'press and hold', 'drag', 'throw'],
  reducedMotion: 'Shows a still pile and snowman. Nothing falls or moves.',
  season: { from: '12-15', to: '01-05', label: 'Winter holidays' },
  maxObjects: 192,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element snow should land on.' },
    { name: 'density', type: 'number', default: '16', description: 'Flakes per second.' },
    { name: 'maxDepth', type: 'number', default: '18', description: 'How deep the pile can get, in px.' },
    { name: 'color', type: 'string', default: '"#fff"', description: 'Snow colour.' },
    { name: 'maxBall', type: 'number', default: '26', description: 'Biggest snowball radius, in px.' },
    { name: 'snowman', type: 'boolean', default: 'true', description: 'Start with one snowman already built.' },
    { name: 'onSnowman', type: '(balls: 2 | 3) => void', description: 'Called when a stack becomes a snowman (2) or gets its scarf (3).' },
    ...COMMON_PROPS,
  ],
  usage: `<SnowPile from="12-15" to="01-05">
  <PromptBox />
</SnowPile>`,
  tryIt: 'Move the cursor along the snow to roll a ball. Hold a ball to lift it onto another and build a snowman, then slide a ball into it, or push one off the end.',
}
