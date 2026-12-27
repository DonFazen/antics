import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'face-pit',
  name: 'FacePit',
  title: 'Face Pit',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  description:
    'Profile pictures as bouncy balls in a box, for a team, contributors or sponsors. Grab one and throw it, pile them up, or press the empty space to make the lot jump. Every face rolls upright again, and a click opens the profile.',
  tags: ['avatars', 'team', 'contributors', 'physics', 'throw'],
  tech: 'dom',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'The faces sit in a tidy heap and do not move. They are still links.',
  maxObjects: 60,
  props: [
    { name: 'people', type: '{ name: string; src?: string; href?: string }[]', description: 'Who is in the pit. With `href` they are links; without a picture they show initials.' },
    { name: 'onSelect', type: '(index: number, event: MouseEvent) => void', description: 'Someone was clicked, or activated with the keyboard.' },
    { name: 'size', type: 'number', default: '72', range: [32, 120, 2], description: 'Size of a ball in px. They shrink by themselves when it gets crowded.' },
    { name: 'height', type: 'number', default: '260', range: [140, 320, 10], description: 'Height of the pit in px.' },
    { name: 'bounce', type: 'number', default: '0.55', range: [0, 0.95, 0.05], description: 'How bouncy they are.' },
    { name: 'gravity', type: 'number', default: '1', range: [0.2, 2, 0.1], description: 'Pull towards the floor. Low values feel like the moon.' },
    { name: 'rim', type: 'string', default: '"#ffffff"', description: 'Colour of the ring round each face.' },
    { name: 'colors', type: 'string[]', default: '["#ff7a59","#3aa9ff","#f6b73c","#9a6bff","#2fc59a","#ff5d8f"]', description: 'Colours of balls without a picture, used in turn.' },
    ...COMMON_PROPS,
  ],
  usage: `<FacePit
  people={[
    { name: 'Ines Moreau', src: '/ines.jpg', href: 'https://github.com/ines' },
    { name: 'Tom Okafor', href: 'https://github.com/tom' },
  ]}
/>`,
  tryIt: 'Grab a face and throw it at the others, or press the empty space.',
  since: '0.4.0',
}
