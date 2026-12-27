import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pet-rock-paperweight',
  name: 'PetRockPaperweight',
  title: 'Pet Rock Paperweight',
  category: 'easter-eggs',
  goes: ['page', 'card'],
  catalogId: 'M0960',
  description:
    'A pet rock with googly eyes looks out of its box. Your cards flap about when a fast cursor or a gust of wind catches them. Drag the rock onto one: it lands with a thud and that card stays put. Stroke the rock and it blushes; drag it back to its box when you are done.',
  tags: ['pet', 'rock', 'cards', 'wind', 'drag', 'googly-eyes'],
  tech: 'dom',
  interaction: ['drag', 'hover', 'keys'],
  reducedMotion: 'The rock can be moved and stroked. Cards never flap and nothing bounces.',
  maxObjects: 25,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area with your cards. Mark each light one with data-paper.' },
    { name: 'name', type: 'string', default: '"Doug"', description: "The rock's name, written on its box." },
    { name: 'rockColor', type: 'string', default: '"#8d93a3"', description: 'Colour of the rock.' },
    { name: 'boxColor', type: 'string', default: '"#c99a63"', description: 'Colour of the box.' },
    { name: 'size', type: 'number', default: '84', range: [50, 110, 2], description: 'Width of the rock, in px.' },
    { name: 'breeze', type: 'number', default: '1', range: [0, 2.5, 0.1], description: 'How strongly cards catch the wind of a fast cursor.' },
    { name: 'selector', type: 'string', default: '"[data-paper]"', description: 'Which elements are light enough to blow about.' },
    { name: 'gustKey', type: 'unknown', description: 'Change this to send a gust of wind through the cards.' },
    { name: 'onPlace', type: '(card: HTMLElement | null) => void', description: 'Called when the rock is put on a card or taken off. The card also gets data-weighted.' },
    ...COMMON_PROPS,
  ],
  usage: `<PetRockPaperweight name="Doug">
  <Card data-paper />
  <Card data-paper />
</PetRockPaperweight>`,
  tryIt: 'Drag the rock onto a card, then press Open the window. Rub the rock to stroke it.',
  since: '0.4.0',
}
