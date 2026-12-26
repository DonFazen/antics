import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'audio-wave-pluck',
  name: 'AudioWavePluck',
  title: 'Pluckable Waveform',
  category: 'waiting',
  goes: ['bar', 'card'],
  catalogId: 'M0583',
  description:
    'Audio that is still being processed shows as a row of tight strings between two rails. Run the pointer across and they twang like a harp, with a soft note each if you turn sound on. As real chunks finish, their strings snap into solid waveform bars, and at 100% the whole strip gives a last ripple and becomes your player.',
  tags: ['audio', 'waveform', 'strings', 'harp', 'progress'],
  tech: 'canvas',
  interaction: ['hover', 'swipe', 'drag', 'keys'],
  reducedMotion: 'Still strings and bars that follow the progress.',
  maxObjects: 96,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. At 1 `children` show in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'peaks', type: 'number[]', description: 'The real waveform, each 0 to 1, for the bars of the finished part. Without it they get an even shape.' },
    { name: 'strings', type: 'number', default: '44', range: [12, 96, 1], description: 'How many strings, 12 to 96.' },
    { name: 'height', type: 'number', default: '120', range: [56, 200, 4], description: 'Height in px.' },
    { name: 'color', type: 'string', default: '"#7c6cff"', description: 'Colour of the finished bars at the start of the strip.' },
    { name: 'endColor', type: 'string', default: '"#ff6fae"', description: 'Colour at the end of the strip.' },
    { name: 'stringColor', type: 'string', default: '"#aab4cc"', description: 'Colour of the strings.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Play a soft note per pluck, once the visitor has pressed something.' },
    { name: 'volume', type: 'number', default: '0.4', range: [0, 1, 0.05], description: 'Loudness of the notes.' },
    { name: 'label', type: 'string', default: '"Processing audio"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<AudioWavePluck value={processed / total} peaks={peaks}>
  <Player src={url} />
</AudioWavePluck>`,
  tryIt: 'Run the cursor across the strings.',
  since: '0.4.0',
}
