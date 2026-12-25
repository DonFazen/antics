import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'agent-ant-trail',
  name: 'AgentAntTrail',
  title: 'Agent Ant Trail',
  category: 'waiting',
  catalogId: 'M0563',
  description:
    'A long agent run drawn as an ant trail: every real tool call is one ant carrying a labelled crumb to the nest, which counts them. Hover an ant to read its call and click to drop a pebble that the trail bends around. The trail is replaced by the answer the moment the run is done.',
  tags: ['ai', 'agent', 'tool calls', 'ants', 'status'],
  tech: 'canvas',
  interaction: ['hover', 'click', 'keys'],
  reducedMotion: 'A still trail with the nest count and the latest call as text. No walking.',
  maxObjects: 32,
  props: [
    { name: 'calls', type: 'string[]', description: 'Labels of the real tool calls so far, oldest first. Each appended entry sends out one ant.' },
    { name: 'done', type: 'boolean', default: 'false', description: 'The run has finished: render `children` instead, in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'The final answer or summary, shown once `done` is true.' },
    { name: 'height', type: 'number', default: '96', description: 'Height of the trail in px.' },
    { name: 'color', type: 'string', default: '"#aab4c8"', description: 'Colour of the ants, the trail and the labels.' },
    { name: 'crumb', type: 'string', default: '"#f5c56b"', description: 'Colour of the crumbs and the nest counter.' },
    { name: 'nest', type: 'string', default: '"rgba(128,140,165,.45)"', description: 'Colour of the nest mound and the pebbles.' },
    { name: 'label', type: 'string', default: '"Working"', description: 'What assistive technology hears before the first call.' },
    ...COMMON_PROPS,
  ],
  usage: `<AgentAntTrail calls={toolCalls.map((c) => c.title)} done={run.finished}>
  <Answer run={run} />
</AgentAntTrail>`,
  tryIt: 'Click on the dotted trail to drop a pebble and watch the ants walk around it (click a pebble to pick it up). Hover an ant to read its tool call.',
  since: '0.2.0',
}
