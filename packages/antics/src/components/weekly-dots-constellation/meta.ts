import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'weekly-dots-constellation',
  name: 'WeeklyDotsConstellation',
  title: 'Weekly Constellation',
  category: 'wins',
  catalogId: 'M0672',
  description:
    'A week of day dots for a streak or daily goal. When the seventh is filled the dots drift into a constellation, a line runs from star to star and each twinkles once. Drag any star and the lines stretch, tug the neighbours and spring back.',
  tags: ['streak', 'daily-goal', 'week', 'stars', 'springs'],
  tech: 'canvas',
  interaction: ['drag', 'click'],
  reducedMotion: 'Dots and the finished constellation are drawn still: no drift, twinkle or dragging.',
  maxObjects: 12,
  props: [
    { name: 'days', type: 'boolean[]', description: 'One entry per day, true when that day is done. All true makes the constellation. Up to 12.' },
    { name: 'labels', type: 'string[] | null', default: 'M T W T F S S', description: 'Labels under the dots. Pass null for none.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'How far the stars drift out of line and how big they twinkle.' },
    { name: 'color', type: 'string', default: '"#ffd76a"', description: 'Colour of done days, stars and lines.' },
    { name: 'dim', type: 'string', default: '"rgba(140,150,172,.6)"', description: 'Colour of the rings for days not done yet.' },
    { name: 'height', type: 'number', default: '84', description: 'Height of the dot area in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<WeeklyDotsConstellation days={[true, true, true, true, true, true, doneToday]} />`,
  tryIt: 'Press "Check in today" to fill the last dot, then drag any star and let go.',
  since: '0.2.0',
}
