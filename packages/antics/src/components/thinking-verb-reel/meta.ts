import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'thinking-verb-reel',
  name: 'ThinkingVerbReel',
  title: 'Thinking Verb Reel',
  category: 'waiting',
  catalogId: 'M0555',
  description:
    'The assistant\'s status word sits on a slot-style reel that rolls through playful verbs and can be pulled or clicked to spin to another. Whenever a real status arrives the reel locks onto that step name, and it disappears at the first streamed token.',
  tags: ['ai', 'thinking', 'status', 'slot reel', 'chat'],
  tech: 'dom',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'Words swap in place without rolling, and the highlight sweep is off.',
  maxObjects: 2,
  props: [
    { name: 'status', type: 'string', description: 'The real step name. While set, the reel locks onto it and stops cycling playful verbs.' },
    { name: 'done', type: 'boolean', default: 'false', description: 'The first token has arrived: render nothing.' },
    { name: 'verbs', type: 'string[]', default: '12 playful verbs', description: 'Verbs to cycle through while there is no real status.' },
    { name: 'suffix', type: 'string', default: '"…"', description: 'Appended to each playful verb, never to `status`.' },
    { name: 'interval', type: 'number', default: '2600', description: 'Milliseconds between automatic spins.' },
    { name: 'shine', type: 'string', default: '"#6ea8fe"', description: 'Colour of the highlight that sweeps across the text. The text itself uses the inherited colour.' },
    { name: 'label', type: 'string', default: '"Thinking"', description: 'What assistive technology hears while there is no real status.' },
    ...COMMON_PROPS,
  ],
  usage: `<ThinkingVerbReel status={currentStep} done={hasFirstToken} />`,
  tryIt: 'Pull the word up or down, or click it, to spin the reel. Once a real step name locks in, it only jiggles.',
}
