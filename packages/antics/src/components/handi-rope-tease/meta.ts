import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'handi-rope-tease',
  name: 'HandiRopeTease',
  title: 'Handi Rope Tease',
  category: 'asian-festivals',
  goes: ['card', 'bar'],
  catalogId: 'M0044',
  description:
    'You hold the rope this time. A pot of curd hangs over a little team that keeps jumping for it. Pull the ring down and the pot flies up out of reach; let go and it drops straight into their hands with a splash that runs down the card. A new pot is hung each time.',
  tags: ['dahi-handi', 'rope', 'pulley', 'tease', 'splash'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The team stands still. Pulling still moves the pot, and letting go shows the splash as a still picture.',
  season: { from: '08-10', to: '09-10', label: 'Dahi Handi' },
  maxObjects: 90,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the team stands on.' },
    { name: 'height', type: 'number', default: '230', range: [200, 260, 5], description: 'Height of the scene above the card in px.' },
    { name: 'shirtColors', type: 'string[]', default: '["#ff5a4f","#ffb52e","#2fb8a6","#4f7dff","#c75bff"]', description: 'Shirt colours, used in turn.' },
    { name: 'potColor', type: 'string', default: '"#c4592d"', description: 'Colour of the clay pot.' },
    { name: 'curdColor', type: 'string', default: '"#fffdf4"', description: 'Colour of the curd.' },
    { name: 'ropeColor', type: 'string', default: '"#e2c48a"', description: 'Colour of the rope.' },
    { name: 'handleColor', type: 'string', default: '"#ff5a4f"', description: 'Colour of the pull ring.' },
    { name: 'onBreak', type: '() => void', description: 'Called when the team breaks the pot.' },
    ...COMMON_PROPS,
  ],
  usage: `<HandiRopeTease>
  <Card />
</HandiRopeTease>`,
  tryIt: 'Pull the red ring down to lift the pot away from them, then let go.',
  since: '0.4.0',
}
