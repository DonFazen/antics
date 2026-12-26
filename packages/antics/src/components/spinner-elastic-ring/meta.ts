import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spinner-elastic-ring',
  name: 'SpinnerElasticRing',
  title: 'Elastic Ring',
  category: 'waiting',
  goes: ['card'],
  catalogId: 'M0504',
  description:
    'A spinner made of a fat rubber ring. Grab it anywhere and stretch it as far as you like, then let go: it snaps back, overshoots and wobbles into a circle, spinning all the while. Brushing past dents it. When the wait ends it pings outwards and is gone, with your content already in its place.',
  tags: ['spinner', 'rubber', 'stretch', 'wobble', 'soft body'],
  tech: 'canvas',
  interaction: ['drag', 'hover', 'keys'],
  reducedMotion: 'A still ring. It stretches while you hold it and goes straight back.',
  maxObjects: 1,
  props: [
    { name: 'done', type: 'boolean', description: 'The wait is over: `children` show in the same render, and the ending plays over them without blocking anything.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'size', type: 'number', default: '130', range: [50, 200, 5], description: 'Diameter of the ring in px.' },
    { name: 'thickness', type: 'number', default: '19', range: [6, 30, 1], description: 'Thickness of the rubber at rest, in px.' },
    { name: 'color', type: 'string', default: '"#ff4f8b"', description: 'Colour of the bright end of the ring.' },
    { name: 'tailColor', type: 'string', default: '"#7a5cff"', description: 'Colour the ring fades to.' },
    { name: 'speed', type: 'number', default: '0.8', range: [0.1, 3, 0.1], description: 'Turns per second.' },
    { name: 'bounce', type: 'number', default: '0.6', range: [0, 1, 0.05], description: 'How long it wobbles: 0 is stiff, 1 is very springy.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpinnerElasticRing done={!isLoading}>
  <Results />
</SpinnerElasticRing>`,
  tryIt: 'Grab the ring, stretch it a long way and let go.',
  since: '0.4.0',
}
