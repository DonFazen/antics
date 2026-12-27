import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'crowd-wave',
  name: 'CrowdWave',
  title: 'Crowd Wave',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  description:
    'Your team or contributors, sitting in a stadium stand. Sweep the cursor across and a wave takes off that way: people jump up with their arms in the air, and at the end it turns back. Point at someone to see their name, and click to open the profile.',
  tags: ['avatars', 'team', 'contributors', 'stadium', 'wave'],
  tech: 'dom',
  interaction: ['swipe', 'hover', 'click', 'keys'],
  reducedMotion: 'There is no wave. Someone you point at simply stands up.',
  maxObjects: 60,
  props: [
    { name: 'people', type: '{ name: string; src?: string; href?: string }[]', description: 'Who is in the stand. With `href` they are links; without a picture they show initials.' },
    { name: 'onSelect', type: '(index: number, event: MouseEvent) => void', description: 'Someone was clicked, or activated with the keyboard.' },
    { name: 'rows', type: 'number', default: '3', range: [1, 4, 1], description: 'Rows of seats.' },
    { name: 'seats', type: 'number', default: '9', range: [4, 14, 1], description: 'Seats in a row. More are added if everyone does not fit, and empty ones go on a narrow screen.' },
    { name: 'size', type: 'number', default: '46', range: [28, 60, 2], description: 'Size of a face in px. They shrink if a row does not fit.' },
    { name: 'laps', type: 'number', default: '1', range: [0, 5, 1], description: 'How often a wave turns back at the end of the stand.' },
    { name: 'seat', type: 'string', default: '"#31456b"', description: 'Colour of the seats.' },
    { name: 'colors', type: 'string[]', default: '["#ff7a59","#3aa9ff","#f6b73c","#2fc59a","#ff5d8f","#9a6bff"]', description: 'Shirt colours, used in turn.' },
    { name: 'board', type: 'ReactNode', description: 'Something to put on the board in front, such as a thank-you.' },
    ...COMMON_PROPS,
  ],
  usage: `<CrowdWave
  board="Thank you!"
  people={[
    { name: 'Ines Moreau', src: '/ines.jpg', href: 'https://github.com/ines' },
    { name: 'Tom Okafor', href: 'https://github.com/tom' },
  ]}
/>`,
  tryIt: 'Sweep the cursor across the stand, or press an empty seat.',
  since: '0.4.0',
}
