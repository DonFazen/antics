import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'navbar-string-lights',
  name: 'NavbarStringLights',
  title: 'String Lights Navbar',
  category: 'holidays',
  catalogId: 'M0126',
  description:
    'A drooping strand of coloured bulbs hangs from the bottom edge of your navbar on a small rope simulation and sways when the cursor brushes it. Click a bulb to unscrew it and the whole strand flickers until you screw it back in.',
  tags: ['christmas', 'lights', 'rope', 'navbar', 'physics'],
  tech: 'canvas',
  interaction: ['hover', 'swipe', 'click'],
  reducedMotion: 'A still strand with a steady glow. Bulbs can still be unscrewed; the strand dims instead of flickering.',
  season: { from: '12-01', to: '01-06', label: 'Christmas' },
  maxObjects: 121,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the strand hangs from, usually a navbar or header.' },
    { name: 'colors', type: 'string[]', default: 'red, amber, green, blue, violet', description: 'Bulb colours, repeated along the strand.' },
    { name: 'wire', type: 'string', default: '"#5c6b63"', description: 'Wire and socket colour.' },
    { name: 'sag', type: 'number', default: '24', description: 'How far each swag droops, in px.' },
    { name: 'swag', type: 'number', default: '150', description: 'Rough width of one swag between two nails, in px.' },
    { name: 'bulb', type: 'number', default: '1', description: 'Scale of the bulbs, 0.5 to 2.' },
    ...COMMON_PROPS,
  ],
  usage: `<NavbarStringLights from="12-01" to="01-06">
  <Navbar />
</NavbarStringLights>`,
  tryIt: 'Sweep the cursor through the lights to set them swinging, then click a bulb to unscrew it.',
}
