import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'thought-bubble-popper',
  name: 'ThoughtBubblePopper',
  title: 'Thought Bubble Popper',
  category: 'waiting',
  goes: ['text', 'input'],
  catalogId: 'M0559',
  description:
    'Each real reasoning step floats up out of the thinking dots as a soap bubble with its title inside. Pop the ones you do not care about, throw them around, or drop one in the tray to keep it. When the answer begins the rest burst at once, and the ones you kept fold into a small chip above it.',
  tags: ['thinking', 'reasoning', 'bubbles', 'pop', 'ai'],
  tech: 'dom',
  interaction: ['click', 'drag', 'throw', 'keys'],
  reducedMotion: 'Bubbles sit still in rows. They can still be popped, dragged and kept.',
  maxObjects: 70,
  props: [
    { name: 'steps', type: 'string[]', description: 'Titles of the reasoning steps so far. Add to the end as they arrive.' },
    { name: 'done', type: 'boolean', description: 'The answer has begun: `children` show in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'The answer.' },
    { name: 'height', type: 'number', default: '290', range: [220, 420, 10], description: 'Height of the area while thinking, in px.' },
    { name: 'bubbleSize', type: 'number', default: '104', range: [80, 140, 2], description: 'Size of a bubble in px. Longer titles get a little more.' },
    { name: 'colors', type: 'string[]', default: '["#7cc7ff","#ff9ad5","#b9a2ff","#8df0c8"]', description: 'Tints of the bubbles, in turn.' },
    { name: 'float', type: 'number', default: '1', range: [0, 2.5, 0.1], description: 'How fast bubbles rise and sway.' },
    { name: 'keepLabel', type: 'string', default: '"Drop a thought here to keep it"', description: 'Text of the empty tray.' },
    { name: 'onKeep', type: '(step: string, index: number) => void', description: 'Called when a bubble is dropped in the tray.' },
    { name: 'label', type: 'string', default: '"Thinking"', description: 'Accessible name of the thinking status.' },
    ...COMMON_PROPS,
  ],
  usage: `<ThoughtBubblePopper steps={reasoning.map((r) => r.title)} done={answer.length > 0}>
  <p>{answer}</p>
</ThoughtBubblePopper>`,
  tryIt: 'Click a bubble to pop it, or drag one into the tray to keep it.',
  since: '0.4.0',
}
