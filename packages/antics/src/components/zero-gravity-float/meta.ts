import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'zero-gravity-float',
  name: 'ZeroGravityFloat',
  title: 'Zero Gravity Float',
  category: 'easter-eggs',
  goes: ['page', 'card'],
  catalogId: 'M0907',
  description:
    'Type "float" and the real headings, buttons and pictures lift out of the page into space. They drift, bump off each other, get carried along by your cursor and can be grabbed and thrown. Scrolling over them fires the thrusters. Escape or Dock glides every piece back into its slot.',
  tags: ['space', 'gravity', 'physics', 'secret-word', 'throw'],
  tech: 'dom',
  interaction: ['type', 'drag', 'throw', 'scroll', 'keys'],
  reducedMotion: 'Pieces tilt a little and can be dragged, but nothing drifts. They go straight back at the end.',
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area that loses gravity.' },
    { name: 'open', type: 'boolean', description: 'Switch it on without the secret word.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when it switches itself on or off.' },
    { name: 'word', type: 'string', default: '"float"', description: 'Secret word to type outside a text field.' },
    { name: 'selector', type: 'string', description: 'What comes loose. Add data-float to anything else that should.' },
    { name: 'drift', type: 'number', default: '26', range: [5, 90, 1], description: 'How fast things drift, in px/s.' },
    { name: 'push', type: 'number', default: '1', range: [0, 3, 0.1], description: 'How hard the cursor pushes.' },
    { name: 'spaceColor', type: 'string', default: '"#0a0c24"', description: 'Colour of space.' },
    { name: 'starColor', type: 'string', default: '"#dfe6ff"', description: 'Colour of the stars.' },
    ...COMMON_PROPS,
  ],
  usage: `<ZeroGravityFloat>
  <Page />
</ZeroGravityFloat>`,
  tryIt: 'Type "float" or press the button, then push, grab and throw the pieces. Escape puts it all back.',
  since: '0.4.0',
}
