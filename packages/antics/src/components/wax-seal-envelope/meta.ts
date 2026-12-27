import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'wax-seal-envelope',
  name: 'WaxSealEnvelope',
  title: 'Wax Seal Envelope',
  category: 'holidays',
  goes: ['card', 'page'],
  catalogId: 'M0156',
  description:
    'Your content arrives as a sealed letter. Pull across the wax and it cracks and snaps in two, the flap swings up, and the letter slides out and becomes the real content.',
  tags: ['valentine', 'letter', 'envelope', 'wax', 'reveal'],
  tech: 'dom',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The seal still cracks. The letter then appears without the animation.',
  season: { from: '02-07', to: '02-14', label: "Valentine's Day" },
  maxObjects: 15,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The letter: whatever should come out of the envelope.' },
    { name: 'paperColor', type: 'string', default: '"#f0e2c8"', description: 'Colour of the paper.' },
    { name: 'waxColor', type: 'string', default: '"#b3202c"', description: 'Colour of the wax.' },
    { name: 'liningColor', type: 'string', default: '"#7d2a48"', description: 'Colour inside the envelope.' },
    { name: 'mark', type: 'string', default: '"♥"', description: 'One or two letters, or a symbol, pressed into the wax.' },
    { name: 'address', type: 'string', default: '""', description: 'Who it is addressed to, written on the front.' },
    { name: 'sealSize', type: 'number', default: '74', range: [50, 100, 2], description: 'Size of the seal in px.' },
    { name: 'open', type: 'boolean', description: 'Control it yourself: `false` seals it again. Leave it out and it opens when the seal breaks.' },
    { name: 'onOpen', type: '() => void', description: 'Called once the letter is out.' },
    ...COMMON_PROPS,
  ],
  usage: `<WaxSealEnvelope address="For Imani" mark="I">
  <Message />
</WaxSealEnvelope>`,
  tryIt: 'Drag across the wax seal until it snaps.',
  since: '0.4.0',
}
