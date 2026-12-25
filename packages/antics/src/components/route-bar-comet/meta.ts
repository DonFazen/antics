import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'route-bar-comet',
  name: 'RouteBarComet',
  title: 'Route Bar Comet',
  category: 'waiting',
  catalogId: 'M0520',
  description:
    'The thin route-loading bar at the top of the page gets a glowing comet head that trails sparks. Bring the cursor near and the bar bows towards it like a plucked string while the head showers sparks at the pointer. It shows the real value when the router knows one, sweeps on a loop when it does not, and is gone the moment the navigation commits.',
  tags: ['route', 'navigation', 'loading bar', 'comet', 'sparks'],
  tech: 'canvas',
  interaction: ['hover', 'move'],
  reducedMotion: 'A plain still bar at the real value (or a steady stripe when unknown). No bend, no sparks.',
  maxObjects: 49,
  props: [
    { name: 'loading', type: 'boolean', description: 'A navigation is pending. The bar exists only while this is true.' },
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1, if known. Without it the comet sweeps across on a loop.' },
    { name: 'height', type: 'number', default: '3', description: 'Bar thickness in px.' },
    { name: 'color', type: 'string', default: '"#6ea8fe"', description: 'Bar and spark colour.' },
    { name: 'position', type: '"fixed" | "absolute"', default: '"fixed"', description: 'Pin to the viewport top, or to the nearest positioned ancestor.' },
    { name: 'reach', type: 'number', default: '110', description: 'How close the pointer must come, in px, for the bar to bend.' },
    { name: 'zIndex', type: 'number', default: '9999', description: 'Stacking order.' },
    { name: 'label', type: 'string', default: '"Loading page"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<RouteBarComet loading={navigation.state === 'loading'} />`,
  tryIt: 'Move the cursor just under the bar at the top of the fake page: it bends towards you and the comet throws sparks at the pointer.',
  since: '0.2.0',
}
