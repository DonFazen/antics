import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spin-coin-avatar',
  name: 'SpinCoinAvatar',
  title: 'Spin Coin Avatar',
  category: 'cursor-toys',
  goes: ['card'],
  catalogId: 'M0848',
  description:
    'An avatar struck on a heavy coin. Flick it sideways and it spins on its edge until friction settles it on one face; flick it upwards for a proper heads or tails toss. A slow push only rocks it and a tap turns it over. Initials and a status are on the back.',
  tags: ['avatar', 'coin', 'spin', 'flick', 'toss'],
  tech: 'dom',
  interaction: ['flick', 'drag', 'click', 'keys'],
  reducedMotion: 'A tap or flick shows the other side at once, without spinning.',
  maxObjects: 1,
  props: [
    { name: 'name', type: 'string', default: '"Ines Duarte"', description: 'Full name. Gives the initials on the back.' },
    { name: 'photo', type: 'string', description: 'Photo URL for the front.' },
    { name: 'children', type: 'ReactNode', description: 'Your own front, instead of the photo.' },
    { name: 'back', type: 'ReactNode', description: 'Your own back, instead of the initials.' },
    { name: 'backText', type: 'string', default: '"Online"', description: 'Small text on the back.' },
    { name: 'size', type: 'number', default: '120', range: [56, 200, 4], description: 'Width of the coin, in px.' },
    { name: 'metal', type: 'string', default: '"#e7b549"', description: 'Colour of the metal.' },
    { name: 'spinTime', type: 'number', default: '1', range: [0.3, 3, 0.1], description: 'How long a spin lasts.' },
    { name: 'onLand', type: "(side: 'front' | 'back') => void", description: 'Called when it comes to rest.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpinCoinAvatar name="Ines Duarte" photo="/ines.jpg" backText="On holiday" size={96} />`,
  tryIt: 'Flick the coin sideways to spin it, or upwards to toss it.',
  since: '0.4.0',
}
