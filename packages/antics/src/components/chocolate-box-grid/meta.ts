import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'chocolate-box-grid',
  name: 'ChocolateBoxGrid',
  title: 'Chocolate Box',
  category: 'holidays',
  goes: ['card', 'page'],
  catalogId: 'M0158',
  description:
    'A box of assorted chocolates. Throw off the lid and bite into one to find out what is inside: a few more bites and it is gone, leaving its paper cup. Give each one your own name, tip or reward. Finish the box and the lid comes back on a full one.',
  tags: ['valentine', 'chocolate', 'food', 'surprise', 'gift'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The lid disappears and bites appear without movement or crumbs.',
  season: { from: '02-01', to: '02-14', label: "Valentine's Day" },
  maxObjects: 86,
  props: [
    { name: 'chocolates', type: '{ name, shell, filling }[]', default: 'eight assorted', description: 'What is in the box, in order, up to 16. `name` is shown when it is bitten; `shell` and `filling` are hex colours.' },
    { name: 'columns', type: 'number', default: '4', range: [3, 6, 1], description: 'Chocolates in a row.' },
    { name: 'width', type: 'number', default: '380', range: [220, 400, 10], description: 'Width of the box in px.' },
    { name: 'boxColor', type: 'string', default: '"#a3182f"', description: 'Colour of the box and its lid.' },
    { name: 'ribbonColor', type: 'string', default: '"#f0c04e"', description: 'Colour of the ribbon and title on the lid.' },
    { name: 'title', type: 'string', default: '"Assorted"', description: 'Words on the lid.' },
    { name: 'hint', type: 'string', default: '"Take a bite"', description: 'What the card says before anything is bitten.' },
    { name: 'bites', type: 'number', default: '3', range: [2, 6, 1], description: 'Bites it takes to finish one.' },
    { name: 'onBite', type: '(chocolate, index: number) => void', description: 'Called on the first bite of each chocolate.' },
    { name: 'onFinish', type: '() => void', description: 'Called when the box is empty.' },
    ...COMMON_PROPS,
  ],
  usage: `<ChocolateBoxGrid
  chocolates={[
    { name: 'Free delivery', shell: '#4a2417', filling: '#d81e5b' },
    { name: '10% off', shell: '#8a4b25', filling: '#f0a63a' },
  ]}
  onBite={(c) => unlock(c.name)}
/>`,
  tryIt: 'Pull off the lid, then tap a chocolate to bite it.',
  since: '0.4.0',
}
