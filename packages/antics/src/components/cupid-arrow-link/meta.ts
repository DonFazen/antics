import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'cupid-arrow-link',
  name: 'CupidArrowLink',
  title: "Cupid's Bow",
  category: 'holidays',
  goes: ['page', 'card'],
  catalogId: 'M0157',
  description:
    'A golden bow with an arrow on the string. Pull back, aim and let go: the arrow flies in an arc and sticks quivering in whichever card or avatar it hits, with a burst of hearts. Tap an arrow to pull it out.',
  tags: ['valentine', 'cupid', 'bow', 'arrow', 'hearts', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'aim', 'click', 'keys'],
  reducedMotion: 'The arrow appears where it would have landed, without the flight or the hearts.',
  season: { from: '02-07', to: '02-14', label: "Valentine's Day" },
  maxObjects: 90,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area to shoot across.' },
    { name: 'targets', type: 'string', default: '"[data-heart]"', description: 'CSS selector, inside this area, of what can be hit.' },
    { name: 'x', type: 'number', default: '0.16', range: [0.1, 0.9, 0.05], description: 'Where the bow is, 0 to 1 across.' },
    { name: 'y', type: 'number', default: '0.6', range: [0.2, 0.8, 0.05], description: 'Where the bow is, 0 to 1 down.' },
    { name: 'scale', type: 'number', default: '1', range: [0.6, 1.3, 0.05], description: 'Size of the bow and arrows.' },
    { name: 'bowColor', type: 'string', default: '"#e6ae3c"', description: 'Colour of the bow.' },
    { name: 'heartColor', type: 'string', default: '"#ff3f74"', description: 'Colour of the hearts and feathers.' },
    { name: 'hearts', type: 'number', default: '16', range: [0, 40, 2], description: 'Hearts that burst out on a hit.' },
    { name: 'onHit', type: '(element: Element) => void', description: 'Called with the element that was hit.' },
    ...COMMON_PROPS,
  ],
  usage: `<CupidArrowLink onHit={(el) => like(el.id)}>
  <Avatar data-heart id="sam" />
  <Avatar data-heart id="kit" />
</CupidArrowLink>`,
  tryIt: 'Pull back on the bow, aim at a card and let go.',
  since: '0.4.0',
}
