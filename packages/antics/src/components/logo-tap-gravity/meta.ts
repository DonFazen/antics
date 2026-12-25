import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'logo-tap-gravity',
  name: 'LogoTapGravity',
  title: 'Logo Tap Gravity',
  category: 'easter-eggs',
  catalogId: 'M0886',
  description:
    'Tap the logo five times and gravity switches on: the real buttons, links and text inside whatever you wrap come loose and tumble into a heap you can drag, stack and throw. Tap the logo again or press Escape and every piece springs back exactly where it was.',
  tags: ['gravity', 'physics', 'logo', 'click count', 'draggable'],
  tech: 'dom',
  interaction: ['click', 'drag', 'throw', 'keys'],
  reducedMotion: 'No tumbling: the pieces fade straight into their settled heap, and fade back home on dismiss. Dragging still works.',
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area gravity applies to. Its box is the floor and walls.' },
    { name: 'open', type: 'boolean', description: 'Switch gravity on without the secret taps, for a toggle or a demo button.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Gravity switched itself (logo tapped, Escape pressed).' },
    { name: 'trigger', type: 'string', default: '"[data-logo]"', description: 'Selector for the logo inside the area. It stays put.' },
    { name: 'clicks', type: 'number', default: '5', description: 'Quick taps on the logo that switch gravity on. One more tap switches it off.' },
    {
      name: 'selector',
      type: 'string',
      default: '"a, button, input, …, p, li, [data-gravity]"',
      description: 'Selector for the pieces that fall. Outermost matches win.',
    },
    { name: 'gravity', type: 'number', default: '1800', description: 'Pull in px/s².' },
    { name: 'bounce', type: 'number', default: '0.35', description: 'How much speed a bounce keeps, 0 to 1.' },
    { name: 'maxObjects', type: 'number', default: '40', description: 'Most pieces that will fall.' },
    ...COMMON_PROPS,
  ],
  usage: `<LogoTapGravity>
  <header>
    <img data-logo src={logo} alt="Acme" />
    <nav>…</nav>
  </header>
  <main>…</main>
</LogoTapGravity>`,
  tryIt: 'Click the "acme" logo five times quickly (or press "Drop everything"), then drag and throw the fallen pieces. Click the logo once more, or press Escape, to spring them home.',
}
