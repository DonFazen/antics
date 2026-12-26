import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'thinking-clay-orb',
  name: 'ThinkingClayOrb',
  title: 'Clay Thinking Orb',
  category: 'waiting',
  goes: ['text', 'input'],
  catalogId: 'M0556',
  description:
    'A thinking indicator that is a soft lump of clay, slowly kneading itself. Squash it, stretch it into a long neck, or pull lumps right off: they hang about, then roll home and merge back in with a wobble. As soon as the answer starts it slims down into a text caret.',
  tags: ['thinking', 'clay', 'blob', 'squish', 'ai'],
  tech: 'canvas',
  interaction: ['drag', 'press', 'keys'],
  reducedMotion: 'A still lump of clay that can be pulled and goes straight back.',
  maxObjects: 10,
  props: [
    { name: 'done', type: 'boolean', description: 'The answer has started: `children` show in the same render while the clay slims into a caret.' },
    { name: 'children', type: 'ReactNode', description: 'The answer, shown once `done` is true.' },
    { name: 'size', type: 'number', default: '116', range: [48, 170, 2], description: 'Size of the lump in px.' },
    { name: 'color', type: 'string', default: '"#ff7d5c"', description: 'Colour of the clay.' },
    { name: 'softness', type: 'number', default: '1', range: [0.4, 2, 0.1], description: 'How far it can be stretched before a lump comes off.' },
    { name: 'knead', type: 'number', default: '1', range: [0, 2.5, 0.1], description: 'How much it moves by itself. 0 holds still.' },
    { name: 'label', type: 'string', default: '"Thinking"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<ThinkingClayOrb done={answer.length > 0}>
  <p>{answer}</p>
</ThinkingClayOrb>`,
  tryIt: 'Grab the clay, pull a lump right off and let it go.',
  since: '0.4.0',
}
