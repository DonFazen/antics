import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'lanyard-id-badge',
  name: 'LanyardIdBadge',
  title: 'Lanyard ID Badge',
  category: 'cursor-toys',
  description:
    'An ID badge hanging from a printed lanyard. Drag it and the band swings, goes slack and snaps tight; flick it to spin it round, or tap to turn it over. A foil shine slides across the card as it moves. Set the name, role, photo and colour, or put your own content on either side.',
  tags: ['badge', 'id-card', 'lanyard', 'physics', 'drag', 'shine'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'hover', 'keys'],
  reducedMotion: 'Hangs still. Tapping it still shows the other side, without the spin.',
  maxObjects: 11,
  props: [
    { name: 'name', type: 'string', default: '"Your Name"', description: 'Name on the badge.' },
    { name: 'role', type: 'string', default: '"Guest"', description: 'Line under the name.' },
    { name: 'org', type: 'string', default: '"antics"', description: 'Company or event, shown at the top of the badge.' },
    { name: 'photo', type: 'string', description: 'Photo URL. Without one the badge shows initials.' },
    { name: 'color', type: 'string', default: '"#6d5dfc"', description: 'Accent colour of the badge and the band.' },
    { name: 'bandText', type: 'string', default: 'org', description: 'Text printed along the band.' },
    { name: 'children', type: 'ReactNode', description: 'Your own front, instead of the built-in layout.' },
    { name: 'back', type: 'ReactNode', description: 'Your own back, instead of the barcode.' },
    { name: 'length', type: 'number', default: '90', description: 'Band length in px.' },
    { name: 'width', type: 'number', default: '180', description: 'Card width in px.' },
    { name: 'shine', type: 'number', default: '0.7', description: 'Strength of the shine, 0 to 1.' },
    { name: 'onFlip', type: "(side: 'front' | 'back') => void", description: 'Called when the badge turns over.' },
    ...COMMON_PROPS,
  ],
  usage: `<LanyardIdBadge
  name="Ada Park"
  role="Speaker"
  org="DevConf"
  photo="/ada.jpg"
  color="#6d5dfc"
/>`,
  tryIt: 'Drag the badge and let it go, flick it sideways to spin it, or tap it to turn it over.',
  since: '0.3.0',
}
