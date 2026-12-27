import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'daylight-hourglass-flip',
  name: 'DaylightHourglassFlip',
  title: 'Daylight Hourglass Flip',
  category: 'cursor-toys',
  goes: ['card', 'bar', 'page'],
  catalogId: 'M0365',
  description:
    'An hourglass stands on a card, holding as much sand as there is daylight left today. Turn it over, with a tap or by hand, and the sand tumbles through the glass, changes colour and shows the hours of night instead. Left alone it keeps real time.',
  tags: ['hourglass', 'sand', 'daylight', 'time', 'flip', 'night'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'spin', 'keys'],
  reducedMotion: 'Turning it over switches straight between day and night, without the spin or the rush of sand.',
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar the hourglass stands on. Leave about 190 px above it.' },
    { name: 'sunrise', type: 'string', default: '"06:30"', description: 'Sunrise where your user is, "HH:MM" in their local time.' },
    { name: 'sunset', type: 'string', default: '"19:30"', description: 'Sunset where your user is, "HH:MM" in their local time.' },
    { name: 'size', type: 'number', default: '150', range: [80, 190, 5], description: 'Height of the hourglass in px.' },
    { name: 'at', type: 'number', default: '0.2', range: [0, 1, 0.01], description: 'Where it stands, 0 left to 1 right.' },
    { name: 'dayColor', type: 'string', default: '"#ffc04d"', description: 'Sand and caption colour for daylight.' },
    { name: 'nightColor', type: 'string', default: '"#8f8bff"', description: 'Sand and caption colour for the night.' },
    { name: 'frameColor', type: 'string', default: '"#a8683c"', description: 'Frame colour.' },
    { name: 'caption', type: 'boolean', default: 'true', description: 'Show the time left beside the glass.' },
    { name: 'onFlip', type: "(shows: 'day' | 'night') => void", description: 'Called when it has been turned over.' },
    ...COMMON_PROPS,
  ],
  usage: `<DaylightHourglassFlip sunrise="05:48" sunset="20:52">
  <Card />
</DaylightHourglassFlip>`,
  tryIt: 'Tap the hourglass to turn it over, or grab one end and spin it by hand.',
  since: '0.4.0',
}
