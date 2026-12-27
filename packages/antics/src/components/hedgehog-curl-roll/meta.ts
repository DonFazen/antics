import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'hedgehog-curl-roll',
  name: 'HedgehogCurlRoll',
  title: 'Hedgehog Curl Roll',
  category: 'easter-eggs',
  goes: ['bar', 'card', 'input'],
  catalogId: 'M0354',
  description:
    'A hedgehog trundles along the edge of a footer and curls into a ball when the cursor comes close. Swipe the ball or throw it: it bounces and rolls, and its spines pick up the leaves lying about. Tap it and it shakes them all off.',
  tags: ['hedgehog', 'autumn', 'leaves', 'roll', 'throw', 'pet'],
  tech: 'canvas',
  interaction: ['swipe', 'drag', 'throw', 'click'],
  reducedMotion: 'The hedgehog stands still. It can be moved, and still picks up leaves and drops them when tapped.',
  maxObjects: 25,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The footer or card whose top edge the hedgehog walks on.' },
    { name: 'size', type: 'number', default: '84', range: [44, 110, 2], description: 'Length of the hedgehog in px.' },
    { name: 'color', type: 'string', default: '"#8a5f42"', description: 'Spine colour.' },
    { name: 'faceColor', type: 'string', default: '"#f6d9b4"', description: 'Face and belly colour.' },
    { name: 'leaves', type: 'number', default: '10', range: [0, 24, 1], description: 'How many leaves lie about, at most 24.' },
    { name: 'leafColors', type: 'string[]', default: '["#e8883a","#d8543a","#f0bd4a","#a9b04a"]', description: 'Leaf colours.' },
    { name: 'bounce', type: 'number', default: '0.6', range: [0, 0.9, 0.05], description: 'Bounciness of the ball.' },
    { name: 'onShake', type: '(leaves: number) => void', description: 'Called when it shakes the leaves off, with how many there were.' },
    ...COMMON_PROPS,
  ],
  usage: `<HedgehogCurlRoll>
  <Footer />
</HedgehogCurlRoll>`,
  tryIt: 'Swipe across the hedgehog to send the ball rolling through the leaves, throw it, then tap it to shake them off.',
  since: '0.4.0',
}
