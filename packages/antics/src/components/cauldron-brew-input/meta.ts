import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'cauldron-brew-input',
  name: 'CauldronBrewInput',
  title: 'Cauldron Brew Input',
  category: 'holidays',
  goes: ['input'],
  catalogId: 'M0235',
  since: '0.4.0',
  description:
    'A cauldron simmers under your text field. Every letter you type falls in with a splash and changes the colour of the brew. Stir it round with the cursor, or press Enter, and a big puff of smoke rises in the shape of a ghost, a cat, a star or a heart.',
  tags: ['halloween', 'cauldron', 'typing', 'stir', 'smoke'],
  tech: 'canvas',
  interaction: ['type', 'stir', 'keys'],
  reducedMotion: 'The pot is still. Typing changes its colour, and a stir or Enter shows a still smoke shape for a moment.',
  season: { from: '10-20', to: '11-02', label: 'Halloween' },
  maxObjects: 140,
  props: [
    { name: 'children', type: 'ReactNode', description: 'An input or textarea, or a box with one inside. The smoke rises behind it, so give it a background.' },
    { name: 'size', type: 'number', default: '190', range: [120, 240, 5], description: 'Cauldron width in px.' },
    { name: 'colors', type: 'string[]', default: '["#53d86a","#a45cff","#ff5fa2","#ffb02e","#35c9e8"]', description: 'The brew moves through these colours as you type.' },
    { name: 'potColor', type: 'string', default: '"#3c4152"', description: 'Colour of the pot.' },
    { name: 'smoke', type: '"surprise" | "ghost" | "cat" | "star" | "heart"', default: '"surprise"', description: 'Shape of the smoke.' },
    { name: 'turns', type: 'number', default: '1.5', range: [0.5, 6, 0.5], description: 'Turns of the spoon for one puff of smoke.' },
    { name: 'onPuff', type: '(shape: string) => void', description: 'Called at each puff with its shape.' },
    ...COMMON_PROPS,
  ],
  usage: `<CauldronBrewInput>
  <textarea placeholder="Add your ingredients" />
</CauldronBrewInput>`,
  tryIt: 'Type something, then stir the pot in circles with the cursor.',
}
