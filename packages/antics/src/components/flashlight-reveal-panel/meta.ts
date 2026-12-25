import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'flashlight-reveal-panel',
  name: 'FlashlightRevealPanel',
  title: 'Flashlight Reveal',
  category: 'cursor-toys',
  catalogId: 'M0836',
  description:
    'Keeps a panel in the dark except for a soft pool of light that trails the pointer and shows the content underneath. Clicking widens the beam for a moment, and keyboard focus moves the light onto the focused control. The content stays clickable and readable by screen readers throughout.',
  tags: ['hover', 'reveal', 'spotlight', 'flashlight', 'panel'],
  tech: 'dom',
  interaction: ['hover', 'click', 'focus'],
  reducedMotion: 'The light sits exactly on the pointer or the focused control with no trailing, and clicking does not widen it.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The content kept in the dark.' },
    { name: 'radius', type: 'number', default: '90', description: 'Radius of the pool of light, in px.' },
    { name: 'cover', type: 'string', default: '"#05060a"', description: 'Colour of the darkness.' },
    { name: 'dim', type: 'number', default: '0.94', description: 'How dark the darkness is, 0 to 1. A little under 1 leaves a faint ghost of the content.' },
    { name: 'tint', type: 'string', default: '"rgba(255,221,160,.14)"', description: 'Warm tint in the middle of the light. Pass "transparent" for none.' },
    { name: 'rest', type: '[number, number]', default: '[0.3, 0.42]', description: 'Where the light waits when nobody is pointing, as fractions of the panel.' },
    ...COMMON_PROPS,
  ],
  usage: `<FlashlightRevealPanel radius={100} style={{ borderRadius: 16 }}>
  <SecretLineup />
</FlashlightRevealPanel>`,
  tryIt: 'Move the cursor over the dark panel to look around, click to widen the beam, and press Tab to send the light to the button.',
  since: '0.2.0',
}
