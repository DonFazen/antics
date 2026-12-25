import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'scratch-card-reveal',
  name: 'ScratchCardReveal',
  title: 'Scratch to Reveal',
  category: 'wins',
  catalogId: 'M0733',
  description:
    'A layer of scratch-off foil covers a reward or result. Press and drag to scratch it away: shavings fall and collect on the top edge of the element below, and once enough is gone the rest of the foil crumbles off.',
  tags: ['reveal', 'reward', 'scratch-card', 'unlock', 'foil'],
  tech: 'canvas',
  interaction: ['press and drag'],
  reducedMotion: 'Scratching still works, but no shavings fall and the last of the foil disappears at once instead of fading.',
  maxObjects: 140,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The reward or result hidden under the foil.' },
    { name: 'onReveal', type: '() => void', description: 'Called once, when enough foil has been scratched off and the rest falls away.' },
    { name: 'resetKey', type: 'number | string', description: 'Change this to lay fresh foil over the content again.' },
    { name: 'revealed', type: 'boolean', default: 'false', description: 'Set true to drop the foil without scratching, for example from a "Reveal" button.' },
    { name: 'threshold', type: 'number', default: '0.6', description: 'Share of the foil (0 to 1) that must be scratched before the rest falls away.' },
    { name: 'brush', type: 'number', default: '16', description: 'Scratch radius in px.' },
    { name: 'foil', type: 'string', default: '"#b9c1cf"', description: 'Foil colour.' },
    { name: 'label', type: 'string', default: '"Scratch here"', description: 'Text printed on the foil.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the foil in px; match the element you wrap.' },
    { name: 'ledge', type: 'number', description: 'Gap in px (up to 66) to the element below; shavings pile up on its top edge. Omit and they fall away.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'How many shavings fly.' },
    ...COMMON_PROPS,
  ],
  usage: `<ScratchCardReveal onReveal={() => claim(prize)} ledge={16}>
  <PrizeCard prize={prize} />
</ScratchCardReveal>
<ClaimBar />`,
  tryIt: 'Press and drag across the silver foil to scratch it off, then press "New card" for another go.',
}
