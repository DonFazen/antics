import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rabbit-lantern-pull',
  name: 'RabbitLanternPull',
  title: 'Rabbit Lantern Pull-along',
  category: 'asian-festivals',
  goes: ['bar', 'card', 'input'],
  catalogId: 'M0065',
  description:
    'A glowing paper rabbit on wheels stands on top of your navbar with its string lying beside it. Take the stick and walk it along: it trundles after you, hops when you jerk the string and dangles off the end of the bar. Scrolling the page tugs it along too.',
  tags: ['mid-autumn', 'lantern', 'rabbit', 'physics', 'pull-toy'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'scroll'],
  reducedMotion: 'The rabbit moves straight to where you lead it, without rolling, hopping or swinging.',
  season: { from: '09-01', to: '10-10', label: 'Mid-autumn' },
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar or card the lantern rolls along.' },
    { name: 'color', type: 'string', default: '"#fff4ea"', description: 'Paper colour.' },
    { name: 'trim', type: 'string', default: '"#ff5d73"', description: 'Colour of the ears, frame, wheels and tassel.' },
    { name: 'glow', type: 'string', default: '"#ffc25a"', description: 'Colour of the light inside.' },
    { name: 'scale', type: 'number', default: '1', description: 'Size; 1 is about 90 px long.', range: [0.6, 1.4, 0.05] },
    { name: 'string', type: 'number', default: '96', description: 'Length of the string, in px.', range: [50, 150, 2] },
    { name: 'scrollPull', type: 'number', default: '1', description: 'How much scrolling the page tugs it along.', range: [0, 3, 0.1] },
    ...COMMON_PROPS,
  ],
  usage: `<RabbitLanternPull>
  <Navbar />
</RabbitLanternPull>`,
  tryIt: 'Take the stick, pull the rabbit along, then jerk it up to make it hop.',
  since: '0.4.0',
}
