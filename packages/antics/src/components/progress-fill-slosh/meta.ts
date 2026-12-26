import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'progress-fill-slosh',
  name: 'ProgressFillSlosh',
  title: 'Sloshing Fill',
  category: 'waiting',
  goes: ['bar', 'card'],
  catalogId: 'M0512',
  description:
    'A progress bar that is a glass tank filling with liquid, with a rubber duck afloat in it. Drag the tank and the liquid sloshes up the walls and over the rim; pick up the duck and drop it back in with a splash. The level is always the real percentage, and at 100% it spills over into your content.',
  tags: ['progress', 'liquid', 'slosh', 'duck', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'hover', 'keys'],
  reducedMotion: 'A still tank whose level follows the progress.',
  maxObjects: 90,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. At 1 `children` show in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'height', type: 'number', default: '104', range: [56, 180, 4], description: 'Height of the tank in px.' },
    { name: 'color', type: 'string', default: '"#2fb4ff"', description: 'Colour of the liquid.' },
    { name: 'glassColor', type: 'string', default: '"#b9cdea"', description: 'Colour of the glass.' },
    { name: 'duck', type: 'boolean', default: 'true', description: 'Float a rubber duck in the tank.' },
    { name: 'duckColor', type: 'string', default: '"#ffd23f"', description: 'Colour of the duck.' },
    { name: 'showValue', type: 'boolean', default: 'true', description: 'Print the percentage on the glass.' },
    { name: 'slosh', type: 'number', default: '1', range: [0, 2, 0.1], description: 'How lively the liquid is.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<ProgressFillSlosh value={sent / total}>
  <Result />
</ProgressFillSlosh>`,
  tryIt: 'Drag the tank from side to side, then throw the duck in.',
  since: '0.4.0',
}
