import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'throwable-tag-chips',
  name: 'ThrowableTagChips',
  title: 'Throwable Chips',
  category: 'cursor-toys',
  goes: ['button', 'card'],
  catalogId: 'M0785',
  description:
    'Tag chips you can pick up and flick. They skim across their container like pucks, squash against the walls, knock each other flying and then spring back into line. A plain click or key press still does what the chip is for.',
  tags: ['chips', 'tags', 'throw', 'bounce', 'physics'],
  tech: 'dom',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'A chip can still be dragged, and is straight back in its place when you let go.',
  maxObjects: 40,
  props: [
    { name: 'tags', type: 'string[]', description: 'Labels for the built-in chips.' },
    { name: 'colors', type: 'string[]', default: '["#ff6b6b","#ffb03a","#2ec4a0","#4d8dff","#a06bff","#ff6fb5"]', description: 'Colours of the built-in chips, used in turn.' },
    { name: 'onSelect', type: '(tag: string, index: number) => void', description: 'A built-in chip was clicked or activated with the keyboard.' },
    { name: 'children', type: 'ReactNode', description: 'Your own chips instead: buttons or links, one per chip.' },
    { name: 'size', type: 'number', default: '15', range: [10, 26, 1], description: 'Text size of the built-in chips in px.' },
    { name: 'bounce', type: 'number', default: '0.85', range: [0, 1, 0.05], description: 'Speed kept at each bounce.' },
    { name: 'stay', type: 'number', default: '2.2', range: [0.3, 8, 0.1], description: 'Seconds a thrown chip stays out before it springs home.' },
    ...COMMON_PROPS,
  ],
  usage: `<ThrowableTagChips
  tags={['ceramics', 'woodcut', 'enamel']}
  onSelect={(tag) => filterBy(tag)}
  style={{ minHeight: 240 }}
/>`,
  tryIt: 'Grab a chip and throw it hard into the others. Click one to choose it.',
  since: '0.4.0',
}
