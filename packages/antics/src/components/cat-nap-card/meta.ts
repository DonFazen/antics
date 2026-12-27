import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'cat-nap-card',
  name: 'CatNapCard',
  title: 'Cat Nap Card',
  category: 'easter-eggs',
  goes: ['card', 'bar', 'input'],
  catalogId: 'M0345',
  description:
    'A cat sleeps curled up on top of a card. Stroke it slowly with the cursor and it purrs out hearts; a sudden dash wakes it and it walks off to a quieter spot. Pick it up and it turns out to be mostly liquid: it stretches, swings and pools where you put it down.',
  tags: ['cat', 'pet', 'purr', 'stretch', 'cosy', 'cursor'],
  tech: 'canvas',
  interaction: ['stroke', 'drag', 'click', 'move'],
  reducedMotion: 'The cat lies still. It still opens its eyes, enjoys being stroked and can be moved.',
  maxObjects: 15,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or bar the cat sleeps on.' },
    { name: 'size', type: 'number', default: '112', range: [70, 150, 2], description: 'Length of the curled-up cat in px.' },
    { name: 'color', type: 'string', default: '"#f0a04b"', description: 'Fur colour. The stripes are a darker shade of it.' },
    { name: 'bellyColor', type: 'string', default: '"#fff3e0"', description: 'Colour of the muzzle, paws and tail tip.' },
    { name: 'heartColor', type: 'string', default: '"#ff6b8a"', description: 'Heart colour.' },
    { name: 'stretch', type: 'number', default: '1', range: [0.5, 1.6, 0.05], description: 'How far it stretches when lifted.' },
    { name: 'says', type: 'string', default: '"mrrp?"', description: 'What it says when tapped. Empty for a silent cat.' },
    { name: 'onPurr', type: '() => void', description: 'Called when petting makes it purr.' },
    ...COMMON_PROPS,
  ],
  usage: `<CatNapCard>
  <Card />
</CatNapCard>`,
  tryIt: 'Stroke the cat slowly until it purrs, then pick it up and see how far it stretches.',
  since: '0.4.0',
}
