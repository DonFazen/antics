import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'popcorn-kernel-click',
  name: 'PopcornKernelClick',
  title: 'Popcorn Click',
  category: 'cursor-toys',
  goes: ['button', 'page', 'card'],
  catalogId: 'M0776',
  description:
    'Press a button and it pops corn: kernels jump out, burst in the air, bounce and pile up along the bottom of the page. Hold it for a whole panful, then sweep the pile about with your pointer or send it flying out of the side.',
  tags: ['click', 'popcorn', 'pile', 'physics', 'button'],
  tech: 'canvas',
  interaction: ['click', 'hold', 'sweep', 'keys'],
  reducedMotion: 'New popcorn appears already lying in the pile.',
  maxObjects: 150,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The page or card. Popcorn piles up along its bottom edge.' },
    { name: 'trigger', type: 'string', default: '"button"', description: 'CSS selector for the elements inside that pop when pressed.' },
    { name: 'amount', type: 'number', default: '4', range: [1, 20, 1], description: 'Pieces per click. Holding the button keeps them coming.' },
    { name: 'color', type: 'string', default: '"#fff3d6"', description: 'Colour of the popped corn.' },
    { name: 'butter', type: 'string', default: '"#ffc233"', description: 'Colour of the butter and the unpopped kernels.' },
    { name: 'size', type: 'number', default: '26', range: [12, 48, 1], description: 'Size of a piece in px.' },
    { name: 'maxPieces', type: 'number', default: '90', range: [10, 140, 5], description: 'Most pieces at once. The oldest shrink away first.' },
    ...COMMON_PROPS,
  ],
  usage: `<PopcornKernelClick trigger=".buy">
  <button className="buy">Get tickets</button>
</PopcornKernelClick>`,
  tryIt: 'Click the button, or hold it down for a whole panful. Then sweep the popcorn with your pointer.',
  since: '0.4.0',
}
