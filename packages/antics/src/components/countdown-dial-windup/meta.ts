import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'countdown-dial-windup',
  name: 'CountdownDialWindup',
  title: 'Wind-up Timer Dial',
  category: 'waiting',
  goes: ['card', 'page'],
  catalogId: 'M0601',
  description:
    'A countdown on a chunky kitchen timer. The knob and its red wedge always show the real time left. Twist the knob as far as you like, clicking over every notch, and let go: it whirrs back to the true time. At zero it hits the stop, rings and shakes itself off your launch content.',
  tags: ['countdown', 'timer', 'dial', 'twist', 'launch'],
  tech: 'canvas',
  interaction: ['drag', 'twist', 'keys'],
  reducedMotion: 'A still dial that moves once a second. It can still be twisted and goes straight back.',
  maxObjects: 8,
  props: [
    { name: 'target', type: 'number | Date', description: 'The real moment the countdown reaches zero.' },
    { name: 'start', type: 'number | Date', default: 'first render of this target', description: 'When the countdown began, so the wedge is right across page loads.' },
    { name: 'children', type: 'ReactNode', description: 'What launches: shown in the same render the time runs out.' },
    { name: 'onZero', type: '() => void', description: 'Called once when zero is reached.' },
    { name: 'size', type: 'number', default: '230', range: [140, 320, 5], description: 'Diameter in px.' },
    { name: 'color', type: 'string', default: '"#ff5a4f"', description: 'Colour of the body.' },
    { name: 'faceColor', type: 'string', default: '"#fdf6ea"', description: 'Colour of the face.' },
    { name: 'wedgeColor', type: 'string', default: '"#ff5a4f"', description: 'Colour of the time left on the face.' },
    { name: 'showTime', type: 'boolean', default: 'true', description: 'Print the time left on the knob.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Tick while it is twisted, and ring at zero.' },
    { name: 'volume', type: 'number', default: '0.4', range: [0, 1, 0.05], description: 'Loudness.' },
    { name: 'label', type: 'string', default: '"Time remaining"', description: 'Accessible name of the timer.' },
    ...COMMON_PROPS,
  ],
  usage: `<CountdownDialWindup target={launch.opensAt} start={launch.announcedAt}>
  <LaunchPage />
</CountdownDialWindup>`,
  tryIt: 'Grab the knob, wind it right round and let go.',
  since: '0.4.0',
}
