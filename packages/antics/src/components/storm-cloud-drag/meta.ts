import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'storm-cloud-drag',
  name: 'StormCloudDrag',
  title: 'Storm Cloud Drag',
  category: 'seasons',
  catalogId: 'M0299',
  description:
    'A small grey cloud floats inside the area you wrap. Drag it over a card to rain on just that spot: drops splash on the card’s top edge and leave it glistening. Click the cloud to wring out a downpour with a flicker of lightning.',
  tags: ['rain', 'storm', 'cloud', 'drag', 'lightning', 'weather'],
  tech: 'canvas',
  interaction: ['drag', 'click'],
  reducedMotion: 'A still cloud with a few fixed rain streaks. It can still be dragged; no falling rain, splashes or lightning.',
  maxObjects: 150,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the cloud lives in.' },
    { name: 'selector', type: 'string', default: '"[data-rain]"', description: 'Elements inside whose top edges catch the rain (up to 12).' },
    { name: 'start', type: '[number, number]', default: '[0.3, 0.2]', description: 'Where the cloud starts, as fractions of the area.' },
    { name: 'color', type: 'string', default: '"#8691a8"', description: 'Cloud colour.' },
    { name: 'rain', type: 'string', default: '"#8ec5ff"', description: 'Rain colour. Go deeper on light pages.' },
    { name: 'size', type: 'number', default: '1', description: 'Scale of the cloud, 0.5 to 2.' },
    {
      name: 'onWater',
      type: '(target: Element) => void',
      description: 'Called a few times a second for each matching element that is being rained on.',
    },
    ...COMMON_PROPS,
  ],
  usage: `<StormCloudDrag selector=".plant-card" onWater={(el) => water(el.id)}>
  <Dashboard />
</StormCloudDrag>`,
  tryIt: 'Drag the cloud over a plant to water it, then click the cloud to wring out a downpour.',
  since: '0.2.0',
}
