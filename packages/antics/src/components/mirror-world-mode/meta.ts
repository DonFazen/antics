import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'mirror-world-mode',
  name: 'MirrorWorldMode',
  title: 'Mirror World Mode',
  category: 'easter-eggs',
  catalogId: 'M0909',
  description:
    'Type the app\'s name backwards and whatever you wrap swings round like a door and stays mirrored, left to right. The pointer carries a looking glass: the button, link or line of text it hovers (or that has keyboard focus) turns the right way round. Clicks still land where they should, and Escape steps back through the mirror.',
  tags: ['mirror', 'flip', 'typed word', 'hover', 'whole area'],
  tech: 'dom',
  interaction: ['type', 'hover', 'keys'],
  reducedMotion: 'No swing: the mirrored layout fades in and out, and hovered elements turn round instantly.',
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area that flips. Clicks still land on the right controls.' },
    { name: 'open', type: 'boolean', description: 'Step through the mirror without typing, for a toggle or a demo button.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The mirror switched itself (word typed, Escape).' },
    { name: 'name', type: 'string', default: '"mirror"', description: 'Your app\'s name. Typing it backwards, outside any text field, toggles the mirror.' },
    {
      name: 'selector',
      type: 'string',
      default: '"a, button, input, …, p, li, [data-mirror]"',
      description: 'What the looking glass turns the right way round. Outermost match under the pointer wins.',
    },
    { name: 'lens', type: 'boolean', default: 'true', description: 'Show the looking-glass ring that follows the pointer.' },
    { name: 'color', type: 'string', default: '"#cfe3ff"', description: 'Colour of the looking glass.' },
    ...COMMON_PROPS,
  ],
  usage: `<MirrorWorldMode name="acme">
  <App />
</MirrorWorldMode>`,
  tryIt: 'Type "emca" ("acme" backwards) or press "Step through the mirror", then hover the text and buttons to read them the right way round. Escape, or typing "emca" again, steps back.',
  since: '0.2.0',
}
