import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'wait-putt-strip',
  name: 'WaitPuttStrip',
  title: 'Putting Strip',
  category: 'waiting',
  catalogId: 'M0620',
  description:
    'A progress bar with an opt-in putting green on top. The hole and its flag sit at the real percentage and move as the job advances; drag back and let go to putt, too fast and the ball skips over. Green, ball and bar are replaced by the result the moment the job finishes, mid-roll if need be.',
  tags: ['progress', 'mini-game', 'golf', 'long wait', 'opt-in'],
  tech: 'canvas',
  interaction: ['drag', 'keys', 'click'],
  reducedMotion: 'No rolling: each putt is played out at once and the ball is drawn where it ends up.',
  maxObjects: 3,
  props: [
    { name: 'value', type: 'number', description: 'Real progress of the job, 0 to 1. The hole sits at this point of the bar.' },
    { name: 'done', type: 'boolean', default: 'false', description: 'The job has finished: render `children` instead, in the same render. `value >= 1` does the same.' },
    { name: 'children', type: 'ReactNode', description: 'The result, shown the moment the job finishes.' },
    { name: 'defaultOpen', type: 'boolean', default: 'false', description: 'Start with the green rolled out. By default the user opts in with the button under the bar.' },
    { name: 'invite', type: 'string', default: '"Putt while you wait"', description: 'Text of the button that rolls the green out.' },
    { name: 'height', type: 'number', default: '8', description: 'Thickness of the progress bar in px.' },
    { name: 'bar', type: 'string', default: '"#6ea8fe"', description: 'Colour of the progress fill and the flag.' },
    { name: 'track', type: 'string', default: '"rgba(128,140,165,.25)"', description: 'Colour of the progress track.' },
    { name: 'green', type: 'string', default: '"rgba(60,170,110,.3)"', description: 'Colour of the green.' },
    { name: 'ball', type: 'string', default: '"#f4f6fb"', description: 'Colour of the ball, the putter and the score. Use a dark one on light pages.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progress bar.' },
    ...COMMON_PROPS,
  ],
  usage: `<WaitPuttStrip value={job.progress} label="Exporting video">
  <DownloadLink job={job} />
</WaitPuttStrip>`,
  tryIt: 'Drag sideways on the green, away from the flag, and let go to putt (or hold Space and release). Aim to arrive slowly: a fast ball hops over the hole.',
  since: '0.2.0',
}
