import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'photo-line',
  name: 'PhotoLine',
  title: 'Photo Line',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  description:
    'Photos of your team or contributors, pegged to a string. They swing as you brush past. Pull one and the string dips until the peg gives way and the photo comes off in your hand; let go and it flies back. A click opens the profile.',
  tags: ['avatars', 'team', 'contributors', 'photos', 'swing'],
  tech: 'dom',
  interaction: ['hover', 'drag', 'click', 'keys'],
  reducedMotion: 'The photos hang still. One can be pulled off and is straight back when you let go.',
  maxObjects: 40,
  props: [
    { name: 'people', type: '{ name: string; src?: string; href?: string }[]', description: 'Whose photos hang there. With `href` they are links; without a picture they show initials.' },
    { name: 'onSelect', type: '(index: number, event: MouseEvent) => void', description: 'Someone was clicked, or activated with the keyboard.' },
    { name: 'size', type: 'number', default: '112', range: [70, 170, 2], description: 'Width of a photo in px. Lines wrap when they do not fit.' },
    { name: 'sag', type: 'number', default: '26', range: [0, 60, 2], description: 'How far the string hangs down in the middle, in px.' },
    { name: 'grip', type: 'number', default: '70', range: [15, 160, 5], description: 'How far you pull, in px, before the peg lets go.' },
    { name: 'string', type: 'string', default: '"#c9b18a"', description: 'Colour of the string.' },
    { name: 'paper', type: 'string', default: '"#fffdf7"', description: 'Colour of the photo frames.' },
    { name: 'ink', type: 'string', default: '"#33302b"', description: 'Colour of the names.' },
    { name: 'colors', type: 'string[]', default: '["#ff7a59","#3aa9ff","#f6b73c","#2fc59a","#9a6bff"]', description: 'Peg colours, used in turn. They also fill photos without a picture.' },
    ...COMMON_PROPS,
  ],
  usage: `<PhotoLine
  people={[
    { name: 'Ines Moreau', src: '/ines.jpg', href: 'https://github.com/ines' },
    { name: 'Tom Okafor', href: 'https://github.com/tom' },
  ]}
/>`,
  tryIt: 'Brush across the photos, then pull one right off the string.',
  since: '0.4.0',
}
