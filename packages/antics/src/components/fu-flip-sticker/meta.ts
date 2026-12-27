import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'fu-flip-sticker',
  name: 'FuFlipSticker',
  title: 'Fu Flip Sticker',
  category: 'asian-festivals',
  goes: ['card', 'page'],
  catalogId: 'M0057',
  description:
    'A red paper diamond with the character for good fortune is stuck on a card like a door decoration. Tap it and it flips upside down, the traditional pun for fortune arriving, and gold coins and ingots pour out. Drag it and it comes right off in your hand, to be slapped on anywhere else.',
  tags: ['lunar-new-year', 'sticker', 'flip', 'coins', 'drag'],
  tech: 'dom',
  interaction: ['click', 'drag', 'throw', 'keys'],
  reducedMotion: 'It turns over and moves at once, without coins.',
  season: { from: '01-20', to: '02-28', label: 'Lunar New Year' },
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The part of the page it can be stuck on.' },
    { name: 'text', type: 'string', default: '"福"', description: 'Character on the paper.' },
    { name: 'color', type: 'string', default: '"#d81f2a"', description: 'Paper colour.' },
    { name: 'goldColor', type: 'string', default: '"#ffcf4d"', description: 'Colour of the border, the character and the coins.' },
    { name: 'size', type: 'number', default: '92', range: [50, 140, 2], description: 'Side of the square in px.' },
    { name: 'coins', type: 'number', default: '44', range: [0, 60, 1], description: 'Coins that pour out when it turns upside down.' },
    { name: 'x', type: 'number', default: '0.84', range: [0, 1, 0.02], description: 'Where it starts, from left (0) to right (1).' },
    { name: 'y', type: 'number', default: '0.3', range: [0, 1, 0.02], description: 'Where it starts, from top (0) to bottom (1).' },
    { name: 'onFlip', type: '(upsideDown: boolean) => void', description: 'Called when it is turned over.' },
    ...COMMON_PROPS,
  ],
  usage: `<FuFlipSticker>
  <Card />
</FuFlipSticker>`,
  tryIt: 'Tap the red diamond to turn it upside down, then drag it off and stick it somewhere else.',
  since: '0.4.0',
}
