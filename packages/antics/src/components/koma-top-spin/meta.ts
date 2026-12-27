import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'koma-top-spin',
  name: 'KomaTopSpin',
  title: 'Koma Spinning Top',
  category: 'asian-festivals',
  goes: ['card', 'bar', 'input'],
  catalogId: 'M0092',
  description:
    'Painted wooden tops lie on the edge of a card with their strings wound on. Pull a string and the top whirls up and off along the edge, bouncing from end to end. Set both going and they clash in a shower of sparks until they wobble and fall over.',
  tags: ['new-year', 'spinning-top', 'battle', 'sparks', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'click'],
  reducedMotion: 'Tops lie still; pulling the string stands one upright while you hold it.',
  season: { from: '12-26', to: '01-15', label: 'Japanese New Year' },
  maxObjects: 94,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar the tops spin on.' },
    { name: 'colors', type: 'string[]', default: '["#e23b3b","#ffd34d","#1f9d6b","#fff3d6","#e23b3b"]', description: 'Rings painted on the first top, from the rim inwards.' },
    { name: 'rivalColors', type: 'string[]', default: '["#3557d6","#fff3d6","#ff8a3d","#ffd34d","#3557d6"]', description: 'Rings painted on the other tops.' },
    { name: 'tops', type: 'number', default: '2', description: 'How many tops.', range: [1, 4, 1] },
    { name: 'size', type: 'number', default: '78', description: 'Width of a top, in px.', range: [44, 96, 2] },
    { name: 'spinTime', type: 'number', default: '9', description: 'Seconds a good pull keeps one spinning.', range: [3, 20, 1] },
    { name: 'onClash', type: '() => void', description: 'Called when two spinning tops clash.' },
    ...COMMON_PROPS,
  ],
  usage: `<KomaTopSpin tops={2}>
  <Card />
</KomaTopSpin>`,
  tryIt: 'Grab a top and pull its string away fast. Then set the other one going.',
  since: '0.4.0',
}
