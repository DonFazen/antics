import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'iron-filings-field',
  name: 'IronFilingsField',
  title: 'Iron Filings Field',
  category: 'cursor-toys',
  catalogId: 'M0780',
  description:
    'The background of the wrapped area is strewn with iron filings that turn to lie along the magnetic field between the cursor and the real buttons, which act as fixed magnets. Sweep the pointer to comb flowing lines through the page; hold the button down and the field curls into rings.',
  tags: ['cursor', 'magnet', 'field', 'background', 'hover'],
  tech: 'canvas',
  interaction: ['move', 'press and hold'],
  reducedMotion: 'A still pattern of filings around the buttons. It does not follow the cursor.',
  maxObjects: 900,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area whose background is strewn with filings.' },
    {
      name: 'poles',
      type: 'string',
      default: '"[data-pole], button, a, input"',
      description: 'CSS selector for the elements inside the area that act as fixed magnets (up to 12).',
    },
    { name: 'color', type: 'string', default: '"#9fb0d0"', description: 'Filing colour.' },
    { name: 'spacing', type: 'number', default: '22', description: 'Distance between filings in px. Grows on large areas to stay under 900 filings.' },
    { name: 'length', type: 'number', default: '1', description: 'Scale of the filings\' length.' },
    ...COMMON_PROPS,
  ],
  usage: `<IronFilingsField poles="button">
  <Hero />
</IronFilingsField>`,
  tryIt: 'Sweep the cursor between the two buttons and watch the lines join them to it. Then press and hold on the background.',
  since: '0.2.0',
}
