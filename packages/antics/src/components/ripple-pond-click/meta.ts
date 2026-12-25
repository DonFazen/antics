import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'ripple-pond-click',
  name: 'RipplePondClick',
  title: 'Pond Ripple Click',
  category: 'cursor-toys',
  catalogId: 'M0771',
  description:
    'Every click or tap inside the wrapped area drops a stone: rings spread from that point, and the real cards and buttons bob and tip as each wavefront passes under them. Click twice quickly and the two wave trains add up. Clicks still reach whatever was clicked.',
  tags: ['click', 'ripple', 'water', 'waves', 'bob'],
  tech: 'canvas',
  interaction: ['click', 'tap', 'keys'],
  reducedMotion: 'A click leaves a small still ring that fades. Nothing bobs.',
  maxObjects: 32,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area that behaves like a pond surface.' },
    {
      name: 'floats',
      type: 'string',
      default: '"[data-float], button"',
      description: 'CSS selector for the elements inside the area that bob as a wave passes (up to 24).',
    },
    { name: 'color', type: 'string', default: '"#7cc6fe"', description: 'Ring colour.' },
    { name: 'strength', type: 'number', default: '1', description: 'How hard things bob: 0 is rings only, 2 is choppy.' },
    { name: 'intro', type: 'boolean', default: 'true', description: 'Let one drop fall when it first appears.' },
    ...COMMON_PROPS,
  ],
  usage: `<RipplePondClick floats=".card, button">
  <Dashboard />
</RipplePondClick>`,
  tryIt: 'Click anywhere in the box and watch the cards bob as the rings reach them. Click twice in different spots, or Tab to a button and press Enter.',
  since: '0.2.0',
}
