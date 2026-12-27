import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'banderitas-repin-bunting',
  name: 'BanderitasRepinBunting',
  title: 'Banderitas Bunting',
  category: 'asian-festivals',
  goes: ['card', 'page', 'bar'],
  catalogId: 'M0113',
  description:
    'A string of bright fiesta flags is pinned along your card. Pull a pin out and push it in anywhere else, tap a flag to change its colour, or yank until the pins pop one by one and the whole string comes tumbling down. It hangs itself up again.',
  tags: ['fiesta', 'bunting', 'flags', 'pins', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'hover', 'scroll'],
  reducedMotion: 'The string follows your hand and stays put, with no swinging or fluttering.',
  season: { from: '05-01', to: '05-31', label: 'Fiesta season' },
  maxObjects: 145,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Whatever the bunting is pinned to.' },
    { name: 'colors', type: 'string[]', default: '["#ff3d68","#ffc928","#27c46b","#2aa7ff","#ff7a1f","#b05cff"]', description: 'Flag colours, in order.' },
    { name: 'pinColor', type: 'string', default: '"#ffffff"', description: 'Colour of the pin heads.' },
    { name: 'pins', type: 'number', default: '3', description: 'How many pins hold it up.', range: [2, 5, 1] },
    { name: 'flags', type: 'number', default: '8', description: 'Flags between two pins.', range: [3, 14, 1] },
    { name: 'flagSize', type: 'number', default: '34', description: 'Height of a flag, in px.', range: [16, 50, 1] },
    { name: 'slack', type: 'number', default: '0.4', description: 'How far it sags, 0 tight to 1 loose.', range: [0, 1, 0.05] },
    ...COMMON_PROPS,
  ],
  usage: `<BanderitasRepinBunting>
  <Card style={{ paddingTop: 108 }} />
</BanderitasRepinBunting>`,
  tryIt: 'Pull a pin down onto the button, then yank the string until it all comes off.',
  since: '0.4.0',
}
