import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rage-click-soother',
  name: 'RageClickSoother',
  title: 'Rage Click Soother',
  category: 'easter-eggs',
  catalogId: 'M0982',
  description:
    'Notices four quick, frustrated presses on the same element and answers with a slow breathing ring around it, a soft ripple under every further press and a short apology that fades by itself. The element keeps every click, and a callback lets your app offer real help.',
  tags: ['rage click', 'calm', 'breathing', 'feedback', 'personality'],
  tech: 'dom',
  interaction: ['click'],
  reducedMotion: 'A still ring and the note, fading in and out; no breathing pulse and no ripples.',
  maxObjects: 3,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area to watch. Its elements keep every click.' },
    { name: 'clicks', type: 'number', default: '4', description: 'Presses on the same element that count as frustration.' },
    { name: 'within', type: 'number', default: '1500', description: 'They must all land within this many milliseconds.' },
    {
      name: 'targets',
      type: 'string',
      default: '"button, a, input, select, summary, [role=button]"',
      description: 'Presses are grouped by the nearest match, else by the exact element pressed.',
    },
    { name: 'message', type: 'ReactNode', default: '"That did not work, sorry."', description: 'The short apology.' },
    { name: 'action', type: 'ReactNode', description: 'Something helpful to put after the message, such as a "Get help" link.' },
    { name: 'duration', type: 'number', default: '6000', description: 'How long the note stays before it fades by itself, in ms.' },
    { name: 'open', type: 'boolean', description: '`true` soothes the last pressed (or first matching) element now; `false` dismisses.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The soother appeared or went away (faded, Escape, dismissed).' },
    { name: 'onRage', type: '(element: Element) => void', description: 'Frustration detected on this element.' },
    { name: 'color', type: 'string', default: '"#8fd3ff"', description: 'Ring, ripple and breathing dot colour.' },
    { name: 'background', type: 'string', default: '"rgba(20,26,38,.97)"', description: 'Note background.' },
    { name: 'textColor', type: 'string', default: '"#e8ecf3"', description: 'Note text colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<RageClickSoother onRage={(el) => support.offerHelp(el)}>
  <CheckoutForm />
</RageClickSoother>`,
  tryIt: 'Click the stuck "Save changes" button four times fast (or press "Soothe it for me"). Keep clicking for ripples; the note fades by itself, or press its × or Escape.',
  since: '0.2.0',
}
