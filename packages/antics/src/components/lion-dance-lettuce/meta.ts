import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'lion-dance-lettuce',
  name: 'LionDanceLettuce',
  title: 'Lion Dance Lettuce',
  category: 'asian-festivals',
  goes: ['card', 'bar', 'input'],
  catalogId: 'M0058',
  description:
    'A dancing lion peeks over your card and watches the cursor. Pull the lettuce off its line and dangle it: the lion trots after it, leaps, shreds it so the leaves fly across the card, and unrolls a lucky scroll with your message.',
  tags: ['lunar-new-year', 'lion-dance', 'lettuce', 'drag', 'luck'],
  tech: 'canvas',
  interaction: ['drag', 'hover', 'click'],
  reducedMotion: 'The lion moves without leaping: touch it with the lettuce and the scroll shows while you hold. No flying leaves.',
  season: { from: '01-15', to: '02-28', label: 'Lunar New Year' },
  maxObjects: 84,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card the lion hides behind.' },
    { name: 'color', type: 'string', default: '"#e5262b"', description: 'Colour of the lion.' },
    { name: 'trim', type: 'string', default: '"#ffc531"', description: 'Colour of the horn, trim and scroll rods.' },
    { name: 'greens', type: 'string', default: '"#7ccf3f"', description: 'Lettuce colour.' },
    { name: 'size', type: 'number', default: '104', description: 'Width of the head, in px.', range: [70, 130, 2] },
    { name: 'leaves', type: 'number', default: '26', description: 'Leaves thrown about per lettuce.', range: [0, 60, 1] },
    { name: 'message', type: 'string', default: '"Good luck!"', description: 'What the scroll says after a meal.' },
    { name: 'onEat', type: '() => void', description: 'Called each time a lettuce is eaten.' },
    ...COMMON_PROPS,
  ],
  usage: `<LionDanceLettuce message="Good luck!">
  <Card />
</LionDanceLettuce>`,
  tryIt: 'Drag the lettuce over to the lion and hold it just out of reach.',
  since: '0.4.0',
}
