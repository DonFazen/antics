import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'progress-domino-line',
  name: 'ProgressDominoLine',
  title: 'Domino Line',
  category: 'waiting',
  goes: ['bar', 'card'],
  catalogId: 'M0518',
  description:
    'A progress bar made of standing dominoes. Each one falls and lights up in colour when its share of the real progress is reached. Flick a standing one and the rest go down in a run, but those have not been earned, so they stay white and hop back up in order. The last one falls at 100% and the whole line leaps away.',
  tags: ['progress', 'domino', 'chain reaction', 'topple', 'steps'],
  tech: 'canvas',
  interaction: ['swipe', 'click', 'tap', 'keys'],
  reducedMotion: 'Dominoes stand or lie still according to the progress.',
  maxObjects: 30,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. At 1 `children` show in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'count', type: 'number', default: '14', range: [4, 30, 1], description: 'How many dominoes, 4 to 30.' },
    { name: 'height', type: 'number', default: '66', range: [36, 110, 2], description: 'Height of a domino in px.' },
    { name: 'colors', type: 'string[]', default: '["#ff5d73","#ff9f43","#ffd23f","#4cd08a","#3db8ff","#9b7bff"]', description: 'Colours of the fallen dominoes, blended along the line.' },
    { name: 'standColor', type: 'string', default: '"#f4f1ea"', description: 'Colour of the dominoes still standing.' },
    { name: 'pipColor', type: 'string', default: '"#2a2d3a"', description: 'Colour of the pips.' },
    { name: 'hold', type: 'number', default: '0.9', range: [0.2, 4, 0.1], description: 'Seconds before dominoes you knocked over stand up again.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<ProgressDominoLine value={done / total} count={14}>
  <Result />
</ProgressDominoLine>`,
  tryIt: 'Swipe through the standing dominoes, or tap one.',
  since: '0.4.0',
}
