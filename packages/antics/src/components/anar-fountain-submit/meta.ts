import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'anar-fountain-submit',
  name: 'AnarFountainSubmit',
  title: 'Anar Fountain Button',
  category: 'asian-festivals',
  goes: ['button', 'card'],
  catalogId: 'M0005',
  description:
    'A small cone-shaped anar stands on top of a button and fountains gold sparks when a submit succeeds. Tap the cone to light it any time, or hold the button to make the fountain taller. The sparks fall and bounce off the elements around it.',
  tags: ['diwali', 'firework', 'fountain', 'success', 'sparks'],
  tech: 'canvas',
  interaction: ['click', 'press and hold', 'keys'],
  reducedMotion: 'Shows a still fountain for a moment, then the cone again.',
  season: { from: '10-15', to: '11-15', label: 'Diwali' },
  maxObjects: 520,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button it stands on.' },
    { name: 'fire', type: 'number', default: '0', description: 'Change this number to set it off, for example after a successful submit.' },
    { name: 'height', type: 'number', default: '170', range: [60, 300, 10], description: 'Height of the fountain in px. Holding makes it up to half as tall again.' },
    { name: 'seconds', type: 'number', default: '3', range: [1, 8, 0.5], description: 'How long it burns.' },
    { name: 'sparkColors', type: 'string[]', default: '["#fff7d6","#ffd24a","#ffab2e","#ff7b39"]', description: 'Colours of the sparks.' },
    { name: 'coneColor', type: 'string', default: '"#d92b4b"', description: 'Colour of the paper cone.' },
    { name: 'position', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'Where it stands along the top edge, from left (0) to right (1).' },
    { name: 'bounceOff', type: 'string', default: '"button,input,[data-bounce]"', description: 'CSS selector for elements beside it that sparks bounce off.' },
    ...COMMON_PROPS,
  ],
  usage: `<AnarFountainSubmit fire={successCount}>
  <button type="submit">Place order</button>
</AnarFountainSubmit>`,
  tryIt: 'Click Place order, tap the cone, or hold the button to make the fountain grow.',
  since: '0.4.0',
}
