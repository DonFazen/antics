import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'window-blind-pull',
  name: 'WindowBlindPull',
  title: 'Window Blind Pull',
  category: 'cursor-toys',
  goes: ['card', 'page'],
  catalogId: 'M0358',
  description:
    'A slatted blind hangs over a panel with the sun coming through it, at an angle that follows the time of day. Pull the cord and it climbs; yank it and the whole thing rattles to the top. Tap the knob and it lets go and drops. You can also take hold of the bottom rail.',
  tags: ['blind', 'window', 'cord', 'light', 'reveal', 'sun'],
  tech: 'canvas',
  interaction: ['pull', 'drag', 'click', 'hover', 'keys'],
  reducedMotion: 'The blind moves straight to where it is going, without rattling or swinging.',
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The panel behind the blind. It stays clickable. The cord takes about 40 px to the right of it.' },
    { name: 'lowered', type: 'number', default: '0.62', range: [0, 1, 0.01], description: 'How far down it hangs, 0 up to 1 down. Changing it moves the blind.' },
    { name: 'tilt', type: 'number', default: '0.45', range: [0, 1, 0.05], description: 'How far the slats are turned open.' },
    { name: 'slat', type: 'number', default: '17', range: [9, 36, 1], description: 'Height of a slat in px.' },
    { name: 'color', type: 'string', default: '"#e9dcc3"', description: 'Slat colour.' },
    { name: 'cordColor', type: 'string', default: '"#c98a4b"', description: 'Colour of the cord and its knob.' },
    { name: 'lightColor', type: 'string', default: '"#ffe2a0"', description: 'Colour of the sunlight. At night it turns to blue moonlight.' },
    { name: 'hour', type: 'number', default: 'now', range: [0, 24, 0.5], description: 'Hour of the day, 0 to 24, which sets the angle of the light.' },
    { name: 'onSettle', type: '(lowered: number) => void', description: 'Called when the blind comes to rest, with how far down it is, 0 to 1.' },
    ...COMMON_PROPS,
  ],
  usage: `<WindowBlindPull lowered={0.6}>
  <Panel />
</WindowBlindPull>`,
  tryIt: 'Pull the cord down, then yank it. Tap the knob to drop the blind again.',
  since: '0.4.0',
}
