import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'koinobori-wind-pole',
  name: 'KoinoboriWindPole',
  title: 'Koinobori Wind Pole',
  category: 'asian-festivals',
  goes: ['card', 'bar'],
  catalogId: 'M0123',
  description:
    'Three carp streamers ripple from a pole on your card. Scroll the page or wave the cursor and they fill with wind while the pinwheel whirls. Pull one hard and it comes right off the pole, swims a lap through the open air and ties itself back on.',
  tags: ['childrens-day', 'carp', 'streamers', 'wind', 'swim'],
  tech: 'canvas',
  interaction: ['drag', 'hover', 'scroll'],
  reducedMotion: 'The carp hang still in mid-flight. They can be pulled and go straight back when let go.',
  season: { from: '04-20', to: '05-10', label: 'Children\'s Day' },
  maxObjects: 63,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar the pole stands on.' },
    { name: 'carpColors', type: 'string[]', default: '["#2b3350","#e8343f","#2f8fe8"]', description: 'One carp for each colour, top to bottom, up to four.' },
    { name: 'trim', type: 'string', default: '"#ffd24a"', description: 'Colour of the pinwheel.' },
    { name: 'length', type: 'number', default: '210', description: 'Length of the top carp, in px; the others are shorter.', range: [120, 300, 5] },
    { name: 'breeze', type: 'number', default: '0.6', description: 'The wind that always blows, 0 to 1.', range: [0, 1, 0.05] },
    { name: 'freeTime', type: 'number', default: '5', description: 'Seconds a loose carp swims about before it comes home.', range: [1, 15, 1] },
    ...COMMON_PROPS,
  ],
  usage: `<KoinoboriWindPole>
  <Card />
</KoinoboriWindPole>`,
  tryIt: 'Grab a carp by the tail and pull until it comes off the pole.',
  since: '0.4.0',
}
