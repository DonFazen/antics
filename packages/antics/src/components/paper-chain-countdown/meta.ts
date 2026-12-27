import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'paper-chain-countdown',
  name: 'PaperChainCountdown',
  title: 'Paper Chain Countdown',
  category: 'holidays',
  goes: ['bar', 'card'],
  catalogId: 'M0136',
  description:
    'A paper chain hangs across your header with one loop for each day left. Pull a loop and it tears off in your hand and flutters down, and the shorter chain swings back together. Tear the last one and paper snippets burst out.',
  tags: ['christmas', 'countdown', 'paper', 'garland', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'hover', 'keys'],
  reducedMotion: 'The chain hangs still. Loops can still be torn off, without the flutter.',
  season: { from: '12-01', to: '12-25', label: 'Christmas' },
  maxObjects: 141,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar the chain is draped across.' },
    { name: 'days', type: 'number', default: 'days until date', range: [1, 31, 1], description: 'Loops left. Leave it out to count the days until `date`.' },
    { name: 'date', type: '"MM-DD"', default: '"12-25"', description: 'The day being counted down to.' },
    { name: 'colors', type: 'string[]', default: '["#e23b4a","#2f9e6e","#f4b740","#f1ece0","#3a7bd5"]', description: 'Paper colours, used in turn.' },
    { name: 'linkSize', type: 'number', default: '34', range: [22, 46, 2], description: 'Size of one loop in px. A long chain uses smaller loops so that it fits.' },
    { name: 'unit', type: 'string', default: '"days"', description: 'Word after the number on the tag.' },
    { name: 'doneText', type: 'string', default: '"Today!"', description: 'What the tag says when the last loop is gone.' },
    { name: 'resetKey', type: 'string | number', description: 'Change it to hang the full chain up again.' },
    { name: 'onTear', type: '(left: number) => void', description: 'Called with the loops left after one is torn off.' },
    ...COMMON_PROPS,
  ],
  usage: `<PaperChainCountdown date="12-25">
  <Header />
</PaperChainCountdown>`,
  tryIt: 'Pull a loop off the chain.',
  since: '0.4.0',
}
