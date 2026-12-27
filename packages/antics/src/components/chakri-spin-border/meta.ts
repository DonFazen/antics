import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'chakri-spin-border',
  name: 'ChakriSpinBorder',
  title: 'Ground Chakri Spinner',
  category: 'asian-festivals',
  goes: ['button', 'card', 'input'],
  catalogId: 'M0004',
  description:
    'A coiled ground firework sits on the corner of a button. Flick it, drag it round or tap it and it lights, throwing a ring of sparks that gets wider the faster it spins, while more sparks race around the edge of the button.',
  tags: ['diwali', 'firework', 'spinner', 'sparks', 'border'],
  tech: 'canvas',
  interaction: ['flick', 'drag', 'click', 'keys'],
  reducedMotion: 'A tap shows a still ring of sparks around the coil; another tap puts it out.',
  season: { from: '10-15', to: '11-15', label: 'Diwali' },
  maxObjects: 488,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element it sits on.' },
    { name: 'size', type: 'number', default: '52', range: [32, 90, 2], description: 'Diameter of the spinner in px.' },
    { name: 'reach', type: 'number', default: '130', range: [80, 200, 5], description: 'How far the ring of sparks can reach, in px.' },
    { name: 'burnSeconds', type: 'number', default: '5', range: [2, 12, 0.5], description: 'How long a hard spin keeps burning.' },
    { name: 'sparkColors', type: 'string[]', default: '["#fff6d0","#ffd23f","#ff7a2f","#ff3d81"]', description: 'Spark colours, from the rim outwards.' },
    { name: 'colors', type: '[string, string]', default: '["#e5263f","#ffc928"]', description: 'The two paper colours of the coil.' },
    { name: 'corner', type: "'left' | 'right'", default: "'right'", description: 'Which top corner it sits on.' },
    ...COMMON_PROPS,
  ],
  usage: `<ChakriSpinBorder>
  <button>Shop the sale</button>
</ChakriSpinBorder>`,
  tryIt: 'Flick the coil on the corner, as hard as you like. A tap works too.',
  since: '0.4.0',
}
