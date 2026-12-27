import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'phuljhari-sparkler-trail',
  name: 'PhuljhariSparklerTrail',
  title: 'Phuljhari Sparkler Trail',
  category: 'asian-festivals',
  goes: ['page', 'card'],
  catalogId: 'M0003',
  description:
    'A clay pot of Diwali sparklers stands in the corner. Press and hold to take one and write in the air with light. It spits sparks and burns down in your hand; sparks that land on a button or field bounce and make its edge glow.',
  tags: ['diwali', 'sparkler', 'light', 'drawing', 'sparks'],
  tech: 'canvas',
  interaction: ['press and hold', 'drag'],
  reducedMotion: 'You can still write with light. The stroke stays until the next one, with no flying sparks.',
  season: { from: '10-15', to: '11-15', label: 'Diwali' },
  maxObjects: 240,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area you can write over.' },
    { name: 'color', type: 'string', default: '"#ffb02e"', description: 'Colour of the light trail.' },
    { name: 'sparkColors', type: 'string[]', default: '["#fff3c4","#ffd45e","#ff9a2e"]', description: 'Colours of the flying sparks.' },
    { name: 'trailSeconds', type: 'number', default: '4', range: [1, 10, 0.5], description: 'How long a stroke of light stays.' },
    { name: 'burnSeconds', type: 'number', default: '14', range: [3, 40, 1], description: 'How long one sparkler burns while held.' },
    { name: 'thickness', type: 'number', default: '5', range: [2, 12, 1], description: 'Width of the light trail in px.' },
    { name: 'potColor', type: 'string', default: '"#b5562f"', description: 'Colour of the clay pot.' },
    { name: 'corner', type: "'left' | 'right'", default: "'right'", description: 'Which bottom corner the pot stands in.' },
    { name: 'glowOn', type: 'string', default: '"button,input,[data-glow]"', description: 'CSS selector for the elements inside that glow when sparks land on them.' },
    ...COMMON_PROPS,
  ],
  usage: `<PhuljhariSparklerTrail color="#ffb02e">
  <Greeting />
</PhuljhariSparklerTrail>`,
  tryIt: 'Press and hold on an empty spot, then write your name with light. On a phone, start from the pot of sparklers.',
  since: '0.4.0',
}
