import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'black-cat-ledge-walk',
  name: 'BlackCatLedgeWalk',
  title: 'Black Cat on the Ledge',
  category: 'holidays',
  goes: ['card', 'page', 'input'],
  catalogId: 'M0238',
  since: '0.4.0',
  description:
    'A black cat sits on the top edge of your cards. Click an edge to put a plant, a mug or a vase there, and the cat comes over, looks at you and pushes it off to smash. It jumps to whatever you focus, swats at the cursor and purrs when you click it.',
  tags: ['halloween', 'cat', 'creature', 'click', 'mischief'],
  tech: 'canvas',
  interaction: ['click', 'hover', 'focus'],
  reducedMotion: 'The cat sits still. Ornaments can be placed and stay where they are.',
  season: { from: '10-20', to: '11-02', label: 'Halloween' },
  maxObjects: 90,
  props: [
    { name: 'children', type: 'ReactNode', description: 'A card, or a piece of page with several things to walk on.' },
    { name: 'ledges', type: 'string', description: 'CSS selector for the elements inside with a top edge the cat may use. By default each direct child.' },
    { name: 'size', type: 'number', default: '1', range: [0.7, 1.8, 0.1], description: 'Cat size.' },
    { name: 'color', type: 'string', default: '"#37324a"', description: 'Fur colour.' },
    { name: 'eyeColor', type: 'string', default: '"#f7d84a"', description: 'Eye colour.' },
    { name: 'ornamentColors', type: 'string[]', default: '["#ff7a59","#4cc3ff","#ffd166","#b88cff"]', description: 'Colours of the ornaments.' },
    { name: 'maxOrnaments', type: 'number', default: '6', range: [1, 12, 1], description: 'How many ornaments can stand about at once.' },
    { name: 'onKnock', type: '() => void', description: 'Called each time the cat has knocked something off.' },
    ...COMMON_PROPS,
  ],
  usage: `<BlackCatLedgeWalk ledges=".card">
  <div className="card">…</div>
  <div className="card">…</div>
</BlackCatLedgeWalk>`,
  tryIt: 'Click the top edge of a card to put something there. Watch the cat.',
}
