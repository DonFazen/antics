import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'domino-topple-text',
  name: 'DominoToppleText',
  title: 'Domino Topple Text',
  category: 'cursor-toys',
  catalogId: 'M0809',
  description:
    'The letters of a line stand like dominoes. Push one sideways with the pointer and it tips over its bottom corner and knocks down the next, all the way along the line in the direction of the push. A moment later they stand back up in order, with a wobble. The real text stays in the DOM.',
  tags: ['text', 'heading', 'letters', 'domino', 'chain reaction'],
  tech: 'dom',
  interaction: ['swipe', 'click', 'tap'],
  reducedMotion: 'The text stays still.',
  maxObjects: 120,
  props: [
    { name: 'children', type: 'string', description: 'The line of text (up to 120 letters move). Kept on one line.' },
    { name: 'lean', type: 'number', default: '62', description: 'How far a fallen letter leans on its neighbour, in degrees.' },
    { name: 'hold', type: 'number', default: '1400', description: 'How long letters stay down before standing up again, in ms.' },
    { name: 'speed', type: 'number', default: '1', description: 'How fast the letters fall and stand up.' },
    { name: 'intro', type: 'boolean', default: 'false', description: 'Knock the first letter over once when it appears.' },
    ...COMMON_PROPS,
  ],
  usage: `<h1>
  <DominoToppleText>Knock me over</DominoToppleText>
</h1>`,
  tryIt: 'Swipe the cursor sideways into any letter, from the left or from the right, or tap one side of a letter.',
  since: '0.2.0',
}
