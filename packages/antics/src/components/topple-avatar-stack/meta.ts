import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'topple-avatar-stack',
  name: 'ToppleAvatarStack',
  title: 'Topple Avatar Stack',
  category: 'cursor-toys',
  goes: ['card', 'bar', 'page'],
  catalogId: 'M0792',
  description:
    'An overlapping avatar stack made of coins. Swipe across it and they jump, scatter and roll away along the shelf, clinking off each other and the ends, then roll back into the stack in order. You can also pick one up and bowl it at the rest. Every avatar stays a real button.',
  tags: ['avatars', 'team', 'coins', 'roll', 'physics'],
  tech: 'dom',
  interaction: ['swipe', 'drag', 'throw', 'click', 'keys'],
  reducedMotion: 'The stack does not scatter. An avatar can still be dragged and is straight back when you let go.',
  maxObjects: 12,
  props: [
    { name: 'people', type: '{ name: string; src?: string }[]', description: 'Who is in the stack, front to back. Without a picture they show initials.' },
    { name: 'onSelect', type: '(index: number) => void', description: 'Someone was clicked, or activated with the keyboard.' },
    { name: 'colors', type: 'string[]', default: '["#ff7a59","#3aa9ff","#f6b73c","#9a6bff","#2fc59a","#ff5d8f"]', description: 'Colours of avatars without a picture, used in turn.' },
    { name: 'rim', type: 'string', default: '"#ffffff"', description: 'Colour of the coin rims.' },
    { name: 'size', type: 'number', default: '64', range: [28, 96, 2], description: 'Avatar size in px.' },
    { name: 'overlap', type: 'number', default: '0.34', range: [0, 0.8, 0.02], description: 'How far they overlap, as a share of their size.' },
    { name: 'stay', type: 'number', default: '1.4', range: [0.3, 6, 0.1], description: 'Seconds they lie about before shuffling back.' },
    ...COMMON_PROPS,
  ],
  usage: `<ToppleAvatarStack
  people={[{ name: 'Ines Moreau', src: '/ines.jpg' }, { name: 'Tom Okafor' }]}
  onSelect={(i) => openProfile(i)}
  style={{ paddingTop: 80 }}
/>`,
  tryIt: 'Swipe quickly across the avatars, or grab one and throw it at the others.',
  since: '0.4.0',
}
