import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'sloshing-liquid-slider',
  name: 'SloshingLiquidSlider',
  title: 'Sloshing Liquid Slider',
  category: 'cursor-toys',
  catalogId: 'M0801',
  description:
    'A real range input drawn as a glass tube of liquid with a plunger for a thumb. The plunger sits exactly on the value, and a quick drag throws a wave through the liquid that runs to the far wall, bounces back and settles. Pointer, arrow keys, forms and labels work as on any native slider.',
  tags: ['slider', 'range', 'liquid', 'wave', 'form'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The liquid stays flat and simply follows the value.',
  maxObjects: 40,
  props: [
    { name: 'value / defaultValue / onChange / min / max / step / …', type: 'input props', description: 'Every other prop is passed to the real <input type="range">.' },
    { name: 'liquid', type: 'string', default: '"#4cc9f0"', description: 'Liquid colour, also used for the keyboard focus ring.' },
    { name: 'glass', type: 'string', default: '"#9fb0d0"', description: 'Colour of the glass tube.' },
    { name: 'plunger', type: 'string', default: '"#eef1f7"', description: 'Colour of the plunger you drag.' },
    { name: 'height', type: 'number', default: '36', description: 'Height of the control in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<SloshingLiquidSlider
  aria-label="Volume"
  value={volume}
  onChange={(e) => setVolume(+e.target.value)}
/>`,
  tryIt: 'Drag the plunger quickly from side to side and let go, or Tab to it and tap the arrow keys.',
  since: '0.2.0',
}
