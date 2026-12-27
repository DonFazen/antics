import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'xylophone-list-rows',
  name: 'XylophoneListRows',
  title: 'Xylophone Rows',
  category: 'cursor-toys',
  goes: ['card'],
  catalogId: 'M0850',
  description:
    'A list whose rows are the bars of a xylophone, long and low at the top, short and high at the bottom. A beater follows the cursor, and every bar it crosses jumps on its cords and rings, so running down the list plays a glissando. It stays silent until you first press a bar.',
  tags: ['list', 'xylophone', 'music', 'instrument', 'sound'],
  tech: 'dom',
  interaction: ['hover', 'click', 'keys'],
  reducedMotion: 'Bars light up and ring when struck, without jumping.',
  maxObjects: 24,
  props: [
    { name: 'items', type: 'ReactNode[]', description: 'One entry per bar, top to bottom.' },
    { name: 'colors', type: 'string[]', default: '["#ff6b6b","#ff9f43","#ffd23f","#5fd38d","#3ec6c6","#54a0ff","#a78bfa"]', description: 'Colours of the bars.' },
    { name: 'textColor', type: 'string', default: '"#221a2c"', description: 'Colour of the lettering.' },
    { name: 'rowHeight', type: 'number', default: '40', range: [32, 44, 1], description: 'Height of a bar, in px.' },
    { name: 'taper', type: 'number', default: '0.62', range: [0.5, 1, 0.02], description: 'Width of the last bar compared with the first.' },
    { name: 'malletColor', type: 'string', default: '"#e8413c"', description: 'Colour of the head of the beater.' },
    { name: 'sound', type: "'hover' | 'press' | 'off'", default: "'hover'", description: 'Ring as the pointer passes (after a first press), only on press, or never.' },
    { name: 'volume', type: 'number', default: '0.35', range: [0, 1, 0.05], description: 'Loudness.' },
    { name: 'label', type: 'string', default: '"Musical list"', description: 'Accessible label of the list.' },
    { name: 'onStrike', type: '(index: number) => void', description: 'Called when a bar is struck.' },
    ...COMMON_PROPS,
  ],
  usage: `<XylophoneListRows
  label="Top tracks"
  items={tracks.map((t) => <a href={t.url}>{t.title}</a>)}
/>`,
  tryIt: 'Click a bar once to turn the sound on, then run the cursor up and down the list.',
  since: '0.4.0',
}
