import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'candy-heart-chips',
  name: 'CandyHeartChips',
  title: 'Candy Heart Tags',
  category: 'holidays',
  goes: ['input', 'card'],
  catalogId: 'M0155',
  description:
    'Tags as stamped candy hearts in a loose heap. Pick them up, throw them and pile them up. Tap one and it snaps in half and is removed. Type a word, press Enter, and a freshly stamped heart drops in.',
  tags: ['valentine', 'candy', 'tags', 'hearts', 'physics'],
  tech: 'dom',
  interaction: ['drag', 'throw', 'click', 'type', 'keys'],
  reducedMotion: 'The hearts lie still. They can still be moved, removed and added.',
  season: { from: '02-01', to: '02-14', label: "Valentine's Day" },
  maxObjects: 136,
  props: [
    { name: 'chips', type: 'string[]', default: 'nine classic mottos', description: 'The tags to start with. A new list drops in fresh hearts.' },
    { name: 'colors', type: 'string[]', default: '["#ffb3c7","#bfeccb","#fff0a6","#c9d8ff","#e3c8fb","#ffd2a8"]', description: 'Sweet colours, used in turn.' },
    { name: 'inkColor', type: 'string', default: '"#d6336c"', description: 'Colour of the stamped letters.' },
    { name: 'size', type: 'number', default: '82', range: [56, 110, 2], description: 'Width of a heart in px.' },
    { name: 'height', type: 'number', default: '220', range: [140, 260, 10], description: 'Height of the space they lie in, in px.' },
    { name: 'stamp', type: 'boolean', default: 'true', description: 'Show the field for stamping new ones.' },
    { name: 'placeholder', type: 'string', default: '"Stamp your own"', description: 'Placeholder of that field.' },
    { name: 'max', type: 'number', default: '16', range: [1, 16, 1], description: 'Most hearts at once. The oldest makes room.' },
    { name: 'onChange', type: '(chips: string[]) => void', description: 'Called with all tags, as they were written, after one is added or snapped.' },
    ...COMMON_PROPS,
  ],
  usage: `<CandyHeartChips
  chips={['BE MINE', 'CUTIE', 'HUG ME']}
  onChange={setTags}
/>`,
  tryIt: 'Throw a heart, tap one to snap it, or type a word and press Enter.',
  since: '0.4.0',
}
