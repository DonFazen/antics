import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'typewriter-carriage-input',
  name: 'TypewriterCarriageInput',
  title: 'Typewriter Input',
  category: 'cursor-toys',
  goes: ['input'],
  catalogId: 'M0817',
  description:
    'A text field that is a whole typewriter. Every letter sends a type arm up to the paper and steps the carriage along. Enter slides it back and feeds the paper up a line, and a full sheet is whisked out so a fresh one can roll in. It is still an ordinary input, and you can press the keys on the machine too.',
  tags: ['typewriter', 'input', 'typing', 'paper', 'retro'],
  tech: 'dom',
  interaction: ['type', 'click', 'keys'],
  reducedMotion: 'Typing, new lines and new sheets all work, without the arm, slide or paper movement.',
  maxObjects: 40,
  props: [
    { name: 'label', type: 'string', default: '"Type a line"', description: 'Accessible label of the text field.' },
    { name: 'placeholder', type: 'string', default: '"Start typing"', description: 'Hint shown in the empty field.' },
    { name: 'defaultLines', type: 'string[]', description: 'Lines already on the paper.' },
    { name: 'color', type: 'string', default: '"#2f8f83"', description: 'Colour of the machine.' },
    { name: 'paperColor', type: 'string', default: '"#fbf6e9"', description: 'Colour of the paper.' },
    { name: 'inkColor', type: 'string', default: '"#2a2530"', description: 'Colour of the typed text.' },
    { name: 'columns', type: 'number', default: '26', range: [12, 30, 1], description: 'Letters that fit on one line.' },
    { name: 'maxLines', type: 'number', default: '5', range: [2, 6, 1], description: 'Lines on a sheet before a new one goes in.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Key strikes and the bell.' },
    { name: 'volume', type: 'number', default: '0.3', range: [0, 1, 0.05], description: 'Loudness of the sound.' },
    { name: 'name', type: 'string', description: 'Form field name.' },
    { name: 'onChange', type: '(value: string) => void', description: 'Called when the text on the current line changes.' },
    { name: 'onLine', type: '(line: string) => void', description: 'Called with the line when Enter is pressed.' },
    ...COMMON_PROPS,
  ],
  usage: `<TypewriterCarriageInput
  label="Leave a note"
  sound
  onLine={(line) => addNote(line)}
/>`,
  tryIt: 'Click a round key or just type, then press Enter. Fill the sheet to see it fly out.',
  since: '0.4.0',
}
