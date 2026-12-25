import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'counter-odometer-roll',
  name: 'CounterOdometerRoll',
  title: 'Odometer Counter',
  category: 'wins',
  catalogId: 'M0689',
  description:
    'A stat whose digits roll like a mechanical odometer. At each milestone every wheel rolls over together and the counter lands with a bounce and a flash of gold. Click any wheel to spin it; it always returns to the true value.',
  tags: ['counter', 'milestone', 'odometer', 'digits', 'stat'],
  tech: 'dom',
  interaction: ['click', 'keys'],
  reducedMotion: 'Digits change at once: no rolling, no bounce, no spinning.',
  maxObjects: 12,
  props: [
    { name: 'value', type: 'number', description: 'The number to show (a non-negative whole number). Changing it rolls the wheels.' },
    { name: 'milestone', type: 'number', default: '100', description: 'Every multiple of this is a milestone. `0` turns milestones off.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'How big a milestone feels: a bounce only, one full turn, or two turns and a bigger bounce.' },
    { name: 'digits', type: 'number', default: '1', description: 'Minimum number of wheels; shorter numbers are padded with zeros.' },
    { name: 'separator', type: 'string', default: '","', description: "Thousands separator. Pass `''` for none." },
    { name: 'glow', type: 'string', default: '"#ffc94a"', description: 'Colour the digits flash at a milestone.' },
    { name: 'interactive', type: 'boolean', default: 'true', description: 'Let the user spin the wheels (click a wheel, or focus the counter and press Enter).' },
    ...COMMON_PROPS,
  ],
  usage: `<CounterOdometerRoll value={stars} milestone={1000} style={{ fontSize: 48, fontWeight: 700 }} />`,
  tryIt: 'Press +1 until it passes 100 and every wheel rolls over together. Click any wheel to give it a spin.',
}
