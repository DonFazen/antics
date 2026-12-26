import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'launch-tearoff-calendar',
  name: 'LaunchTearoffCalendar',
  title: 'Tear-off Launch Calendar',
  category: 'downtime',
  goes: ['page', 'card'],
  catalogId: 'M0489',
  description:
    'A block calendar counting the days to launch. Grab the page anywhere and pull: the paper bends, rips along the perforation and flies off, and the next number is underneath with its own little teaser. The block gets thinner with every page, and the last one holds your button.',
  tags: ['launch', 'countdown', 'calendar', 'paper', 'tear'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'keys'],
  reducedMotion: 'Enter takes the page off at once, without the paper bending or flying.',
  maxObjects: 5,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The last page, under all the others: a launch or notify button.' },
    { name: 'days', type: 'number', default: '5', range: [1, 30, 1], description: 'Days left. One page each.' },
    { name: 'teasers', type: 'string[]', default: '[]', description: 'A short teaser for each page, first page first.' },
    { name: 'heading', type: 'string', default: '"LAUNCH IN"', description: 'Words in the coloured band.' },
    { name: 'unit', type: '[string, string]', default: '["day", "days"]', description: 'Words under the number, for one and for more.' },
    { name: 'onTear', type: '(left: number) => void', description: 'Called when a page comes off, with the days on the page below.' },
    { name: 'resetKey', type: 'string | number', description: 'Change it to put all the pages back.' },
    { name: 'size', type: 'number', default: '210', range: [150, 260, 10], description: 'Page size in px.' },
    { name: 'color', type: 'string', default: '"#e63946"', description: 'Band colour.' },
    { name: 'paperColor', type: 'string', default: '"#fffaf0"', description: 'Paper colour.' },
    { name: 'inkColor', type: 'string', default: '"#23202b"', description: 'Ink colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<LaunchTearoffCalendar days={daysLeft} teasers={['It folds.', 'It fits a pocket.']}>
  <NotifyButton />
</LaunchTearoffCalendar>`,
  tryIt: 'Grab the page and pull it off. Keep going until you reach the button at the bottom.',
  since: '0.4.0',
}
