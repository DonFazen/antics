import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'hanging-vine-curtain',
  name: 'HangingVineCurtain',
  title: 'Hanging Vine Curtain',
  category: 'seasons',
  goes: ['bar', 'card', 'page'],
  catalogId: 'M0338',
  description:
    'A curtain of leafy vines hangs from the bottom of a navbar. Push through it and it parts and swings; left in peace it bursts into flower, and the next push shakes the petals off. Grab a vine and pull hard and it comes away in your hand, then grows back.',
  tags: ['vines', 'leaves', 'flowers', 'navbar', 'curtain', 'spring'],
  tech: 'canvas',
  interaction: ['move', 'drag', 'pull'],
  reducedMotion: 'The vines hang still, in flower.',
  season: { from: '03-20', to: '06-20', label: 'Spring (northern hemisphere)' },
  maxObjects: 260,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The navbar or card the vines hang from. They hang over whatever is below it, and clicks go through.' },
    { name: 'spacing', type: 'number', default: '30', range: [16, 80, 2], description: 'Space between vines in px.' },
    { name: 'length', type: 'number', default: '190', range: [60, 260, 5], description: 'Length of the longest vines in px.' },
    { name: 'scale', type: 'number', default: '1', range: [0.5, 1.8, 0.1], description: 'Size of the leaves and flowers.' },
    { name: 'leafColors', type: 'string[]', default: '["#4f9e58","#74b84f","#3b8a5c"]', description: 'Leaf colours, used in turn.' },
    { name: 'flowerColors', type: 'string[]', default: '["#ff9ec4","#ffd76a","#c9a2ff"]', description: 'Flower colours, used in turn.' },
    { name: 'bloomAfter', type: 'number', default: '1.5', range: [0, 10, 0.5], description: 'Seconds a vine must hang undisturbed before its flowers open.' },
    { name: 'onSnap', type: '() => void', description: 'Called when a vine is pulled off.' },
    ...COMMON_PROPS,
  ],
  usage: `<HangingVineCurtain>
  <Navbar />
</HangingVineCurtain>`,
  tryIt: 'Sweep the cursor through the vines, let them settle until they flower, then grab one and pull it off.',
  since: '0.4.0',
}
