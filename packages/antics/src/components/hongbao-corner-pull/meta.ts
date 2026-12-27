import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'hongbao-corner-pull',
  name: 'HongbaoCornerPull',
  title: 'Red Envelope Pull',
  category: 'asian-festivals',
  goes: ['card', 'bar', 'input'],
  catalogId: 'M0055',
  description:
    'A red envelope peeks out from behind a card. Pull it up and it stands on the edge; tap it or tear along the top and the flap flies off, a slip with your message rises, and gold coins pour out, bounce and roll along the card. Tap once more to tuck a fresh one away.',
  tags: ['lunar-new-year', 'envelope', 'coins', 'reveal', 'tear'],
  tech: 'dom',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The envelope comes out and opens at once and shows the message, without coins.',
  season: { from: '01-20', to: '02-28', label: 'Lunar New Year' },
  maxObjects: 40,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the envelope is tucked behind.' },
    { name: 'message', type: 'string', default: '"Good luck and good fortune"', description: 'What is written on the slip inside. Can be any React node, such as a code or a link.' },
    { name: 'color', type: 'string', default: '"#e02432"', description: 'Paper colour.' },
    { name: 'goldColor', type: 'string', default: '"#ffd055"', description: 'Colour of the gold print and the coins.' },
    { name: 'seal', type: 'string', default: '"福"', description: 'One or two characters printed on the seal.' },
    { name: 'coins', type: 'number', default: '26', range: [0, 40, 1], description: 'Coins inside.' },
    { name: 'position', type: 'number', default: '0.8', range: [0, 1, 0.05], description: 'Where it peeks out along the top edge.' },
    { name: 'onOpen', type: '() => void', description: 'Called when it is opened.' },
    ...COMMON_PROPS,
  ],
  usage: `<HongbaoCornerPull message="20% off with LUCKY8">
  <Card />
</HongbaoCornerPull>`,
  tryIt: 'Pull the envelope up from behind the card, then swipe along its top to tear it open.',
  since: '0.4.0',
}
