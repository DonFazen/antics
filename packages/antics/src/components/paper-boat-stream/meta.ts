import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'paper-boat-stream',
  name: 'PaperBoatStream',
  title: 'Paper Boat Stream',
  category: 'seasons',
  goes: ['page', 'card', 'bar'],
  catalogId: 'M0302',
  since: '0.4.0',
  description:
    'A little stream runs along the bottom of a section and over the edge as a waterfall. Click the water and a sheet of paper folds itself into a boat and drops in. Blow the boats along with the cursor, lift one out and put it back upstream, or watch it go over the fall.',
  tags: ['spring', 'rain', 'paper boat', 'stream', 'waterfall'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'hover'],
  reducedMotion: 'Still water with a boat on it. Clicking adds a boat at once and boats can be moved.',
  season: { from: '03-01', to: '05-31', label: 'Spring showers' },
  maxObjects: 120,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The section above the stream.' },
    { name: 'depth', type: 'number', default: '34', description: 'Depth of the stream in px.', range: [16, 60, 2] },
    { name: 'current', type: 'number', default: '46', description: 'Speed of the current in px per second.', range: [0, 160, 5] },
    { name: 'size', type: 'number', default: '58', description: 'Length of a boat in px.', range: [34, 90, 2] },
    { name: 'rain', type: 'number', default: '5', description: 'Raindrops per second falling on the water.', range: [0, 30, 1] },
    { name: 'water', type: 'string', default: '"#2a93e8"', description: 'Water colour.' },
    { name: 'paperColors', type: 'string[]', default: '["#ffffff","#ffd9e4","#fff1b8","#d3ecff"]', description: 'Paper colours, used in turn.' },
    { name: 'launch', type: 'number', description: 'Change this number to launch a boat.' },
    ...COMMON_PROPS,
  ],
  usage: `<PaperBoatStream>
  <Section />
</PaperBoatStream>`,
  tryIt: 'Click the water to fold a boat, then push it along with the cursor until it goes over the waterfall.',
}
