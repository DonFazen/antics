import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'countdown-fuse-spark',
  name: 'CountdownFuseSpark',
  title: 'Fuse Countdown',
  category: 'waiting',
  catalogId: 'M0596',
  description:
    'A countdown drawn as a coiled fuse that burns down in exact proportion to the real time left, with the remaining time as text underneath. Swipe near the spark and it flares and scatters in the direction of your swipe, but it can be neither put out nor hurried. At zero the launch content takes its place in the same render.',
  tags: ['countdown', 'timer', 'launch', 'fuse', 'sparks'],
  tech: 'canvas',
  interaction: ['hover', 'swipe'],
  reducedMotion: 'A still fuse and a steady glow that move once a second with the clock. No sparks or flicker.',
  maxObjects: 48,
  props: [
    { name: 'target', type: 'number | Date', description: 'The real moment the countdown reaches zero.' },
    { name: 'start', type: 'number | Date', default: 'first render of this target', description: 'When the fuse was lit, so the burnt share is right across page loads.' },
    { name: 'children', type: 'ReactNode', description: 'What launches: rendered instead of the fuse from the moment of zero.' },
    { name: 'onZero', type: '() => void', description: 'Called once when zero is reached.' },
    { name: 'height', type: 'number', default: '84', description: 'Height of the fuse area in px.' },
    { name: 'fuse', type: 'string', default: '"#8a94ab"', description: 'Colour of the unburnt fuse.' },
    { name: 'spark', type: 'string', default: '"#ffc35c"', description: 'Colour of the spark and its sparks.' },
    { name: 'ember', type: 'string', default: '"#ff6b3d"', description: 'Colour of the glow around the spark.' },
    { name: 'showTime', type: 'boolean', default: 'true', description: 'Show the remaining time as text under the fuse. The timer is always exposed to assistive technology.' },
    { name: 'label', type: 'string', default: '"Time remaining"', description: 'Accessible name of the timer.' },
    ...COMMON_PROPS,
  ],
  usage: `<CountdownFuseSpark target={launch.opensAt} start={launch.announcedAt}>
  <LaunchPage />
</CountdownFuseSpark>`,
  tryIt: 'Swipe the cursor quickly past the burning spark to fan it into a flare. It never burns any faster: the fuse follows the clock.',
  since: '0.2.0',
}
