import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'falling-deleted-letters',
  name: 'FallingDeletedLetters',
  title: 'Falling Deleted Letters',
  category: 'cursor-toys',
  catalogId: 'M0820',
  description:
    'Characters you remove with Backspace, Delete or cut drop out of the wrapped text field, tumble and pile up just below it. Sweep the pointer through the pile to flick the letters away. The field itself is never touched: value, caret, selection and IME work as usual, and password fields drop dots.',
  tags: ['input', 'typing', 'backspace', 'letters', 'pile'],
  tech: 'canvas',
  interaction: ['type', 'delete', 'sweep'],
  reducedMotion: 'Deleted letters appear on the pile without falling, and cannot be flicked.',
  maxObjects: 80,
  props: [
    { name: 'children', type: 'ReactNode', description: 'An <input> or <textarea>, or something that contains one.' },
    { name: 'drop', type: 'number', default: '40', description: 'How far below the field the letters land, in px. Leave that much room under it.' },
    { name: 'color', type: 'string', description: "Letter colour. Defaults to the field's own text colour." },
    { name: 'seed', type: 'string', default: '""', description: 'Letters already lying on the pile when it first appears.' },
    { name: 'max', type: 'number', default: '48', description: 'Most letters kept on screen (up to 80). The oldest go first.' },
    ...COMMON_PROPS,
  ],
  usage: `<FallingDeletedLetters drop={40}>
  <input value={name} onChange={(e) => setName(e.target.value)} />
</FallingDeletedLetters>`,
  tryIt: 'Click into the field and hold Backspace, or select a word and delete it. Then sweep the cursor through the pile underneath.',
  since: '0.2.0',
}
