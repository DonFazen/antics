import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'melting-letter-drip',
  name: 'MeltingLetterDrip',
  title: 'Melting Letters',
  category: 'cursor-toys',
  goes: ['text'],
  catalogId: 'M0811',
  description:
    'Rest the pointer on a word and its letters soften, sag and run in glossy drips until they are a puddle on the line. Move away and they pull themselves back into shape with a wobble. The words stay real text underneath.',
  tags: ['text', 'heading', 'melt', 'drip', 'hover'],
  tech: 'canvas',
  interaction: ['hover', 'press and hold'],
  reducedMotion: 'Letters under the pointer take the melt colour but keep their shape.',
  maxObjects: 120,
  props: [
    { name: 'text', type: 'string', default: '"Too hot to handle"', description: 'The words to melt.' },
    { name: 'as', type: "'h1' | 'h2' | 'h3' | 'p' | 'span'", default: "'h2'", description: 'Tag to render.' },
    { name: 'meltColor', type: 'string', default: '"#ff4f81"', description: 'Colour the letters turn as they soften.' },
    { name: 'radius', type: 'number', default: '70', range: [20, 240, 5], description: 'Width of the hot spot under the pointer, in px.' },
    { name: 'speed', type: 'number', default: '1', range: [0.3, 4, 0.1], description: 'How fast letters melt.' },
    { name: 'dripLength', type: 'number', default: '60', range: [0, 100, 5], description: 'How far the longest drips run, in px.' },
    { name: 'recover', type: 'number', default: '1', range: [0.3, 3, 0.1], description: 'How quickly letters set again once you leave.' },
    ...COMMON_PROPS,
  ],
  usage: `<MeltingLetterDrip
  as="h1"
  text="Summer sale"
  meltColor="#ff4f81"
  style={{ fontSize: 56, fontWeight: 900 }}
/>`,
  tryIt: 'Rest the cursor on the words until they run, then move away and watch them pull themselves together.',
  since: '0.4.0',
}
