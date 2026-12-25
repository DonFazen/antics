import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'holi-typing-puffs',
  name: 'HoliTypingPuffs',
  title: 'Typing Colour Puffs',
  category: 'asian-festivals',
  catalogId: 'M0013',
  description:
    'Every keystroke in the wrapped text box puffs gulal powder out of the caret, with a new colour for each word. The powder settles as a multicolour dust line along the bottom edge of the box, and the cursor can wipe it off.',
  tags: ['holi', 'gulal', 'typing', 'powder', 'pile-up'],
  tech: 'canvas',
  interaction: ['type', 'swipe'],
  reducedMotion: 'No puffs. Each keystroke adds dust straight to the line, and wiping removes it without scatter.',
  season: { from: '03-01', to: '03-25', label: 'Holi (dates vary by year)' },
  maxObjects: 150,
  props: [
    { name: 'children', type: 'ReactNode', description: 'A text input, textarea, or a box that contains one.' },
    { name: 'colors', type: 'string[]', default: 'five gulal colours', description: 'Powder colours, used in turn: one per word.' },
    { name: 'maxDust', type: 'number', default: '7', description: 'How deep the settled dust line can get, in px.' },
    { name: 'inset', type: 'number', default: '10', description: 'Keeps the dust clear of rounded corners at both ends, in px.' },
    { name: 'greet', type: 'boolean', default: 'true', description: 'Open with a short run of puffs so the box starts out dusted.' },
    ...COMMON_PROPS,
  ],
  usage: `<HoliTypingPuffs from="03-01" to="03-25">
  <PromptBox />
</HoliTypingPuffs>`,
  tryIt: 'Type a few words in the box, then rub the cursor along its bottom edge to wipe the dust off.',
}
