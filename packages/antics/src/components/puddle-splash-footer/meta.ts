import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'puddle-splash-footer',
  name: 'PuddleSplashFooter',
  title: 'Puddle Splash Footer',
  category: 'seasons',
  goes: ['page', 'bar', 'card'],
  catalogId: 'M0264',
  since: '0.4.0',
  description:
    'Rain has left puddles on the ground above your footer, and they really mirror what stands above them. Stomp in one and water flies up and rains back down while the reflection wobbles. Each stomp empties the puddle a little, and it slowly fills up again.',
  tags: ['spring', 'rain', 'puddle', 'reflection', 'splash'],
  tech: 'canvas',
  interaction: ['click', 'hover'],
  reducedMotion: 'Still puddles with a still reflection. Clicking does not splash.',
  season: { from: '03-01', to: '05-31', label: 'Spring showers' },
  maxObjects: 260,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What stands above the puddles. It is mirrored in them, so it renders twice.' },
    { name: 'footer', type: 'ReactNode', description: 'Your footer, shown under the wet ground.' },
    { name: 'puddles', type: 'number', default: '2', description: 'How many puddles.', range: [1, 5, 1] },
    { name: 'depth', type: 'number', default: '104', description: 'Height of the wet ground in px.', range: [50, 140, 2] },
    { name: 'power', type: 'number', default: '1', description: 'Size of a splash.', range: [0.4, 1.5, 0.1] },
    { name: 'splash', type: 'number', description: 'Change this number to splash the fullest puddle.' },
    { name: 'water', type: 'string', default: '"#5fa8e8"', description: 'Colour of the water.' },
    ...COMMON_PROPS,
  ],
  usage: `<PuddleSplashFooter footer={<Footer />}>
  <CallToAction />
</PuddleSplashFooter>`,
  tryIt: 'Click a puddle to stomp in it, a few times over.',
}
