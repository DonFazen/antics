import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'tape-measure-snapback',
  name: 'TapeMeasureSnapback',
  title: 'Tape Measure',
  category: 'holidays',
  goes: ['page', 'card'],
  catalogId: 'M0204',
  description:
    'A steel tape measure lying on your page. Pull the end out and stretch it anywhere: the hook catches on edges and the tape reads off the length. Let go and it rattles back and slams into the case, which jumps. Pick up the case to measure from somewhere else.',
  tags: ['tape', 'ruler', 'measure', 'tool', 'snap', 'fathers-day'],
  tech: 'canvas',
  interaction: ['drag', 'keys'],
  reducedMotion: 'It still pulls out and measures. Let go and it is back in the case at once.',
  season: { from: '06-01', to: '06-21', label: "Father's Day" },
  maxObjects: 14,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area that can be measured.' },
    { name: 'tapeColor', type: 'string', default: '"#ffcf1f"', description: 'Colour of the tape.' },
    { name: 'caseColor', type: 'string', default: '"#e0393e"', description: 'Colour of the case.' },
    { name: 'size', type: 'number', default: '66', range: [44, 96, 2], description: 'Size of the case in px.' },
    { name: 'unit', type: "'px' | 'cm' | 'in'", default: "'px'", description: 'What it measures in.' },
    { name: 'startX', type: 'number', default: '0.1', range: [0, 1, 0.05], description: 'Where the case starts, 0 to 1 across the area.' },
    { name: 'startY', type: 'number', default: '0.8', range: [0, 1, 0.05], description: 'Where the case starts, 0 to 1 down the area.' },
    { name: 'targets', type: 'string', default: '"button,input,img,[data-measure]"', description: 'CSS selector, inside this area, of what the hook catches on.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Rattle and clunk sounds.' },
    { name: 'onMeasure', type: '(px: number) => void', description: 'Called with the length in px when the tape is let go.' },
    ...COMMON_PROPS,
  ],
  usage: `<TapeMeasureSnapback unit="px">
  <Page />
</TapeMeasureSnapback>`,
  tryIt: 'Pull the end of the tape out across the page, then let go.',
  since: '0.4.0',
}
