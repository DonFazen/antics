import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sticky-gum-button',
  name: 'StickyGumButton',
  title: 'Sticky Gum Button',
  category: 'cursor-toys',
  goes: ['button'],
  catalogId: 'M0798',
  description:
    'Somebody left chewing gum on this button. Press it and strands come away on your pointer: they sag, stretch and thin out, tugging the button after you, then snap back one by one. Pull away slowly and they reach much further. The button itself works as normal.',
  tags: ['button', 'gum', 'sticky', 'stretch', 'press'],
  tech: 'canvas',
  interaction: ['click', 'pull'],
  reducedMotion: 'The strands follow your pointer without swinging, and vanish when they are pulled too far. The button stays still.',
  maxObjects: 14,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your real button. It keeps its own click, focus and keyboard behaviour.' },
    { name: 'color', type: 'string', default: '"#ff7eb6"', description: 'Gum colour.' },
    { name: 'strands', type: 'number', default: '5', range: [1, 8, 1], description: 'Strands per press.' },
    { name: 'stretch', type: 'number', default: '190', range: [60, 320, 10], description: 'How far the gum stretches before it snaps, in px. Pulling slowly gets further.' },
    { name: 'thickness', type: 'number', default: '15', range: [5, 28, 1], description: 'Thickness of a fresh strand in px.' },
    { name: 'tug', type: 'number', default: '1', range: [0, 2, 0.1], description: 'How hard the gum tugs the button after the pointer.' },
    { name: 'onSnap', type: '(distance: number) => void', description: 'Called when the last strand snaps, with the distance it reached.' },
    ...COMMON_PROPS,
  ],
  usage: `<StickyGumButton color="#ff7eb6">
  <button onClick={subscribe}>Subscribe</button>
</StickyGumButton>`,
  tryIt: 'Press the button, then pull your pointer away. Go slowly to see how far the gum stretches.',
  since: '0.4.0',
}
