import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'ink-ribbon-trail',
  name: 'InkRibbonTrail',
  title: 'Ink Ribbon Trail',
  category: 'cursor-toys',
  goes: ['page', 'card'],
  catalogId: 'M0751',
  description:
    'Your pointer becomes a broad calligraphy pen. It leaves a satin ink ribbon over the page: wide when you move slowly, hairline-thin when you rush, folding over to a second colour on every loop, then drying away. Clicks pass straight through.',
  tags: ['cursor', 'trail', 'ink', 'calligraphy', 'ribbon'],
  tech: 'canvas',
  interaction: ['move', 'hold'],
  reducedMotion: 'The opening flourish appears at once instead of being written. Your own strokes still show.',
  maxObjects: 260,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The page or area to write on.' },
    { name: 'color', type: 'string', default: '"#5b8cff"', description: "Colour of the ribbon's front." },
    { name: 'backColor', type: 'string', default: '"#c06bff"', description: 'Colour of the side that shows when the ribbon folds over.' },
    { name: 'width', type: 'number', default: '26', range: [4, 60, 1], description: 'Width of a slow stroke in px.' },
    { name: 'life', type: 'number', default: '2.6', range: [0.5, 8, 0.1], description: 'Seconds a stroke stays before it has dried away.' },
    { name: 'nib', type: 'number', default: '-35', range: [-90, 90, 5], description: 'Angle of the pen nib in degrees. It decides which directions come out thin.' },
    ...COMMON_PROPS,
  ],
  usage: `<InkRibbonTrail color="#5b8cff" backColor="#c06bff">
  <HeroSection />
</InkRibbonTrail>`,
  tryIt: 'Write loops in the air with your pointer. Go slowly for wide strokes, fast for hairlines, and hold the button to press harder.',
  since: '0.4.0',
}
