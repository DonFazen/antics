import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'akash-kandil-swing',
  name: 'AkashKandilSwing',
  title: 'Akash Kandil Lantern',
  category: 'asian-festivals',
  goes: ['card', 'page'],
  catalogId: 'M0007',
  description:
    'A paper star lantern hangs on a string from the corner of a card. Drag it, throw it and it swings with its paper tails trailing behind. Tap it to light the lamp: it casts a pattern of stars that slides across the card as it swings.',
  tags: ['diwali', 'lantern', 'pendulum', 'light', 'paper'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'Hangs still. Tapping still switches the light and its pattern on.',
  season: { from: '10-15', to: '11-15', label: 'Diwali' },
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or panel it hangs from.' },
    { name: 'colors', type: '[string, string, string]', default: '["#ff4f6d","#ff9a3c","#ffe27a"]', description: 'Paper colours: points, facets and trim.' },
    { name: 'glowColor', type: 'string', default: '"#ffc45c"', description: 'Colour of the light.' },
    { name: 'size', type: 'number', default: '46', range: [22, 60, 2], description: 'Lantern radius in px.' },
    { name: 'length', type: 'number', default: '58', range: [20, 120, 2], description: 'String length in px.' },
    { name: 'glow', type: 'number', default: '0.55', range: [0, 1, 0.05], description: 'How strong the pattern on the card is.' },
    { name: 'lit', type: 'boolean', default: 'false', description: 'Whether the lamp starts on. Tapping still toggles it.' },
    { name: 'corner', type: "'left' | 'right'", default: "'right'", description: 'Which top corner it hangs from.' },
    ...COMMON_PROPS,
  ],
  usage: `<AkashKandilSwing>
  <Card />
</AkashKandilSwing>`,
  tryIt: 'Tap the lantern to light it, then drag it and let go.',
  since: '0.4.0',
}
