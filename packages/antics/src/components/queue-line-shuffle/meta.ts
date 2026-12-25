import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'queue-line-shuffle',
  name: 'QueueLineShuffle',
  title: 'Shuffling Queue Line',
  category: 'waiting',
  catalogId: 'M0586',
  description:
    'Your real place in line as a row of little dots facing the door, with your own highlighted. On every real position update the row shuffles forward one after another; click any dot and it hops while its neighbours answer down the line. It is replaced by your content the moment it is your turn.',
  tags: ['queue', 'waitlist', 'position', 'line', 'dots'],
  tech: 'canvas',
  interaction: ['click', 'keys'],
  reducedMotion: 'A still row that redraws in place on each position update. No stepping or hopping.',
  maxObjects: 44,
  props: [
    { name: 'position', type: 'number', description: 'The real place in line: 1 means next. Below 1 means it is your turn.' },
    { name: 'total', type: 'number', description: 'How many are in the line in total, the user included.' },
    { name: 'done', type: 'boolean', default: 'false', description: 'It is the user\'s turn: render `children` instead, in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What the user was waiting for, shown once it is their turn.' },
    { name: 'maxDots', type: 'number', default: '15', description: 'Most dots drawn at once (3 to 40). A longer line shows "+N" at the cut ends.' },
    { name: 'size', type: 'number', default: '14', description: 'Dot diameter in px.' },
    { name: 'color', type: 'string', default: '"#7f8aa3"', description: 'Colour of everybody else.' },
    { name: 'you', type: 'string', default: '"#6ea8fe"', description: 'Colour of the user\'s own dot and the door.' },
    { name: 'label', type: 'string', default: '"Your place in line"', description: 'Accessible name; the status reads "label: position of total".' },
    ...COMMON_PROPS,
  ],
  usage: `<QueueLineShuffle position={queue.position} total={queue.length} done={queue.admitted}>
  <Checkout />
</QueueLineShuffle>`,
  tryIt: 'Click your blue dot (or any other) to make it hop and watch the neighbours answer. The line steps forward by itself as the queue moves.',
  since: '0.2.0',
}
