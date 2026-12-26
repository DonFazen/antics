import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'agent-step-marble-run',
  name: 'AgentStepMarbleRun',
  title: 'Step List Marble Run',
  category: 'waiting',
  goes: ['card'],
  catalogId: 'M0567',
  description:
    'An agent\'s step list that is also a marble run. Every real step that finishes lets a marble go, and it rolls down the wooden rails between the rows into the tray. Press a rail to tip it, pick up a marble and throw it, or tap anywhere in the run to drop more. When the run completes the tray opens, the marbles pour out and the result is there.',
  tags: ['agent', 'steps', 'marbles', 'physics', 'progress'],
  tech: 'canvas',
  interaction: ['drag', 'press', 'tap', 'throw', 'keys'],
  reducedMotion: 'A still list with one marble in the tray per finished step.',
  maxObjects: 30,
  props: [
    { name: 'steps', type: 'string[]', description: 'The names of the steps, in order.' },
    { name: 'current', type: 'number', description: 'How many steps are finished. When all are, `children` show in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'The result of the run.' },
    { name: 'rowHeight', type: 'number', default: '52', range: [44, 80, 2], description: 'Height of one step in px.' },
    { name: 'colors', type: 'string[]', default: '["#ff6b81","#ffc24b","#4fd1a5","#5aa9ff","#b78bff"]', description: 'Colours of the marbles, in turn.' },
    { name: 'railColor', type: 'string', default: '"#b9834f"', description: 'Colour of the rails and the tray.' },
    { name: 'marbleSize', type: 'number', default: '9', range: [5, 14, 1], description: 'Radius of a marble in px.' },
    { name: 'maxMarbles', type: 'number', default: '18', range: [5, 30, 1], description: 'Most marbles in the run at once, up to 30.' },
    { name: 'label', type: 'string', default: '"Agent progress"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<AgentStepMarbleRun steps={['Read the brief', 'Search the docs', 'Write the summary']} current={finished}>
  <Summary />
</AgentStepMarbleRun>`,
  tryIt: 'Tap in the run to drop marbles, then press a rail to tip it.',
  since: '0.4.0',
}
