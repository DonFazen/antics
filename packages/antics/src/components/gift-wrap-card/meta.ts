import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'gift-wrap-card',
  name: 'GiftWrapCard',
  title: 'Gift-Wrapped Card',
  category: 'holidays',
  goes: ['card', 'page'],
  catalogId: 'M0129',
  description:
    'Your card arrives as a present. Pull the bow and it comes undone, then drag across the paper: it rips open along your cursor with ragged white edges and scraps flying, until the rest falls away and the card is free.',
  tags: ['christmas', 'birthday', 'present', 'unwrap', 'reveal', 'paper'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The bow still comes undone and the paper still tears, with nothing flying about.',
  season: { from: '12-01', to: '12-31', label: 'Christmas' },
  maxObjects: 46,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What is inside. It cannot be clicked until it is unwrapped.' },
    { name: 'paperColor', type: 'string', default: '"#c8203a"', description: 'Colour of the wrapping paper.' },
    { name: 'printColor', type: 'string', default: '"#ffe9c9"', description: 'Colour of the print on the paper.' },
    { name: 'ribbonColor', type: 'string', default: '"#f2b632"', description: 'Colour of the ribbon.' },
    { name: 'pattern', type: "'stars' | 'dots' | 'stripes' | 'plain'", default: "'stars'", description: 'Print on the paper.' },
    { name: 'bowSize', type: 'number', default: '120', range: [70, 170, 5], description: 'Width of the bow in px.' },
    { name: 'tearSize', type: 'number', default: '62', range: [36, 110, 2], description: 'Width of a tear in px.' },
    { name: 'resetKey', type: 'string | number', description: 'Change it to wrap the present again.' },
    { name: 'onOpen', type: '() => void', description: 'Called when the last of the paper is off.' },
    ...COMMON_PROPS,
  ],
  usage: `<GiftWrapCard pattern="stars">
  <NewFeatureCard />
</GiftWrapCard>`,
  tryIt: 'Pull the bow undone, then drag across the paper to rip it off.',
  since: '0.4.0',
}
