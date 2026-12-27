import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sparkler-heading-trace',
  name: 'SparklerHeadingTrace',
  title: 'Sparkler Heading',
  category: 'holidays',
  goes: ['text'],
  catalogId: 'M0214',
  since: '0.4.0',
  description:
    'A lit sparkler burns its way round the letters of your heading and leaves them glowing. Hold the mouse down to take the sparkler and light the letters yourself; when the last one catches, the whole heading flares up. Sparks bounce on whatever sits below.',
  tags: ['sparkler', 'fireworks', 'heading', 'drawing', 'glow'],
  tech: 'canvas',
  interaction: ['drag', 'hold'],
  reducedMotion: 'The heading is shown already lit, with a steady glowing outline and no sparks.',
  season: { from: '12-30', to: '01-02', label: 'New Year fireworks' },
  maxObjects: 321,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your heading. Anything you put after it is something for the sparks to bounce on.' },
    { name: 'duration', type: 'number', default: '7', range: [2, 20, 0.5], description: 'Seconds the sparkler takes to burn the whole heading by itself.' },
    { name: 'color', type: 'string', default: '"#ffc24d"', description: 'Colour of the glowing outline.' },
    { name: 'sparkColors', type: 'string[]', default: '["#fff6d8","#ffd166","#ff9d3c"]', description: 'Spark colours.' },
    { name: 'sparks', type: 'number', default: '1', range: [0.2, 2, 0.1], description: 'How many sparks fly.' },
    { name: 'dim', type: 'number', default: '0.35', range: [0, 1, 0.05], description: 'Opacity of the heading until it has been lit.' },
    { name: 'auto', type: 'boolean', default: 'true', description: 'Start burning on its own. Otherwise it waits to be picked up.' },
    { name: 'resetKey', type: 'unknown', description: 'Change this value to put it out and start again.' },
    { name: 'onComplete', type: '() => void', description: 'Called when the whole heading is alight.' },
    ...COMMON_PROPS,
  ],
  usage: `<SparklerHeadingTrace>
  <h1>Happy New Year</h1>
  <Card />
</SparklerHeadingTrace>`,
  tryIt: 'Hold the mouse down on the heading and light the letters yourself. Press it again to start over.',
}
