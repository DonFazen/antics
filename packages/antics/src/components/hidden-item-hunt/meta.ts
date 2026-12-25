import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'hidden-item-hunt',
  name: 'HiddenItemHunt',
  title: 'Hidden Item Hunt',
  category: 'easter-eggs',
  catalogId: 'M0962',
  description:
    'Tucks a handful of tiny objects behind the real buttons, headings and tiles of whatever you wrap, with only a tip showing. Bring the cursor near and one peeks out and wiggles; click it and it flies into a "2 of 5" counter chip. The chip can put the whole hunt away.',
  tags: ['collectible', 'hunt', 'hidden', 'counter', 'meta-game'],
  tech: 'svg',
  interaction: ['hover', 'click', 'keys'],
  reducedMotion: 'Items rise without easing or wiggling, and a collected item appears in the counter at once instead of flying there.',
  maxObjects: 10,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area to hide things in.' },
    { name: 'count', type: 'number', default: '5', description: 'How many items to hide, 1 to 10.' },
    {
      name: 'targets',
      type: 'string',
      default: '"button, a, h1, h2, h3, h4, img, [data-hunt]"',
      description: 'Selector for the elements an item may hide behind.',
    },
    { name: 'seed', type: 'number', default: '1', description: 'Changes where things hide. The same seed and page give the same spots.' },
    { name: 'open', type: 'boolean', description: '`false` puts the hunt away. Leave undefined to start it straight away.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The hunt was put away from its chip or with Escape.' },
    { name: 'onFound', type: '(index: number, found: number, total: number) => void', description: 'An item was collected.' },
    { name: 'onComplete', type: '() => void', description: 'The last item was collected.' },
    { name: 'color', type: 'string', default: '"#e8ecf3"', description: 'Counter chip text colour.' },
    { name: 'background', type: 'string', default: '"rgba(20,24,33,.96)"', description: 'Counter chip background.' },
    { name: 'storageKey', type: 'string', description: 'Remember found items in localStorage under this key.' },
    ...COMMON_PROPS,
  ],
  usage: `<HiddenItemHunt count={5} onFound={(i, found, total) => console.log(found, 'of', total)}>
  <Dashboard />
</HiddenItemHunt>`,
  tryIt: 'Five small things are hiding behind the top edges of the heading, tiles and buttons. Move the cursor close until one peeks out, then click it. The "Start the hunt" button brings the hunt back after you put it away with the chip\'s × or Escape.',
  since: '0.2.0',
}
