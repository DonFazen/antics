import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'plucked-rope-text',
  name: 'PluckedRopeText',
  title: 'Plucked Rope Text',
  category: 'cursor-toys',
  catalogId: 'M0812',
  description:
    'A line of text strung on an invisible rope. Brush the cursor through it, or press a letter and let go, and a wave travels along the letters, tilting and tinting them, and reflects off both ends. The real text stays readable, selectable and visible to screen readers.',
  tags: ['text', 'heading', 'wave', 'rope', 'hover'],
  tech: 'dom',
  interaction: ['hover', 'press and drag', 'release'],
  reducedMotion: 'Plain, still text. Nothing moves.',
  maxObjects: 120,
  props: [
    { name: 'children', type: 'string', description: 'The line of text. Kept on one line; only the first 120 characters move.' },
    {
      name: 'accent',
      type: 'string',
      default: '"#ff9f5a"',
      description: 'Tint of letters while they are pulled off the line. Pass "currentColor" for none.',
    },
    { name: 'tension', type: 'number', default: '1', description: 'Rope tightness: higher makes waves travel faster.' },
    { name: 'damping', type: 'number', default: '1', description: 'How quickly waves die out: higher is calmer.' },
    ...COMMON_PROPS,
  ],
  usage: `<h1>
  <PluckedRopeText>Pull my strings</PluckedRopeText>
</h1>`,
  tryIt: 'Sweep the cursor down through the headline, or press a letter, drag it up or down and let go.',
}
