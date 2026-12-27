import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'rangoli-symmetry-doodle',
  name: 'RangoliSymmetryDoodle',
  title: 'Rangoli Symmetry Doodle',
  category: 'asian-festivals',
  goes: ['page', 'card'],
  catalogId: 'M0002',
  description:
    'A patch of floor and a row of brass bowls. Drag to pour coloured powder: every stroke is mirrored around the middle, so any scribble grows into a rangoli. Tap the little broom, or double-click, and it sweeps the floor clean for a new one.',
  tags: ['diwali', 'rangoli', 'drawing', 'powder', 'symmetry'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'double-click', 'keys'],
  reducedMotion: 'Drawing works the same. The broom clears the floor at once, without dust.',
  season: { from: '10-15', to: '11-15', label: 'Diwali' },
  maxObjects: 90,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Optional content above the floor, such as an empty-state message.' },
    { name: 'powderColors', type: 'string[]', default: '["#ff3f7f","#ffc62e","#19b8a6","#fdf7ee","#7c5cff","#ff7a2b"]', description: 'One bowl of powder per colour.' },
    { name: 'fold', type: 'number', default: '8', range: [3, 16, 1], description: 'How many times a stroke repeats around the middle.' },
    { name: 'thickness', type: 'number', default: '6', range: [2, 16, 1], description: 'Width of the powder line in px.' },
    { name: 'height', type: 'number', default: '300', range: [220, 340, 10], description: 'Height of the floor in px, bowls included.' },
    { name: 'starter', type: 'boolean', default: 'true', description: 'Start with a small pattern already laid.' },
    { name: 'broomColor', type: 'string', default: '"#d9a441"', description: "Colour of the broom's bristles." },
    ...COMMON_PROPS,
  ],
  usage: `<RangoliSymmetryDoodle fold={8}>
  <p>No messages yet</p>
</RangoliSymmetryDoodle>`,
  tryIt: 'Drag anywhere around the pattern. Pick another bowl for a new colour, and tap the broom to start over.',
  since: '0.4.0',
}
