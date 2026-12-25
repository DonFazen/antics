import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'bud-bloom-checkbox',
  name: 'BudBloomCheckbox',
  title: 'Bud Bloom Checkbox',
  category: 'seasons',
  catalogId: 'M0267',
  description:
    'Every checkbox in the list you wrap grows a small bud on its top edge. Ticking the box pops the bud open into a flower with a puff of pollen, unticking folds it shut, and a finished list becomes a flower bed that sways when the cursor brushes past.',
  tags: ['spring', 'flowers', 'checkbox', 'todo', 'bloom', 'form'],
  tech: 'canvas',
  interaction: ['click', 'hover', 'keys'],
  reducedMotion: 'Buds and flowers switch instantly with the checkbox. No spring, pollen or swaying.',
  season: { from: '03-20', to: '05-31', label: 'Spring (northern hemisphere)' },
  maxObjects: 96,
  props: [
    { name: 'children', type: 'ReactNode', description: 'A list or form containing real checkboxes.' },
    {
      name: 'selector',
      type: 'string',
      default: '\'input[type="checkbox"]\'',
      description: 'Which elements grow a flower (anything with a `checked` property). Up to 32.',
    },
    { name: 'size', type: 'number', default: '9', description: 'Radius of an open flower, in px.' },
    { name: 'colors', type: 'string[]', default: 'spring palette', description: 'Petal colours, one per checkbox in turn.' },
    { name: 'stem', type: 'string', default: '"#5fae5a"', description: 'Stem, leaf and bud colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<BudBloomCheckbox from="03-20" to="05-31">
  <TodoList />
</BudBloomCheckbox>`,
  tryIt: 'Tick the boxes to pop each bud into a flower, finish the list for a bow, then brush the cursor across the flowers.',
  since: '0.2.0',
}
