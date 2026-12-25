import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'progress-rib-stream',
  name: 'ProgressRibStream',
  title: 'Rib Stream Bar',
  category: 'waiting',
  catalogId: 'M0519',
  description:
    'A progress bar whose ribs drift backwards, the pattern that makes a bar feel faster, and act as a current. Click the bar to drop a paper boat and watch it get carried along; boats on the empty track wait for the fill to reach them. Ribs and boats clear the moment it completes.',
  tags: ['progress', 'loading', 'upload', 'paper boat', 'stripes'],
  tech: 'canvas',
  interaction: ['click', 'swipe'],
  reducedMotion: 'The fill and ribs stand still. Boats appear where you click and stay put.',
  maxObjects: 34,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. At 1 the ribs and boats clear at once.' },
    { name: 'height', type: 'number', default: '14', description: 'Bar height in px.' },
    { name: 'color', type: 'string', default: '"#4f8cff"', description: 'Fill colour.' },
    { name: 'trackColor', type: 'string', default: '"rgba(128,140,165,.25)"', description: 'Colour of the empty track.' },
    { name: 'ribColor', type: 'string', default: '"rgba(255,255,255,.26)"', description: 'Colour of the ribs over the fill.' },
    { name: 'boatColor', type: 'string', default: '"#f6f3ea"', description: 'Paper boat colour.' },
    { name: 'speed', type: 'number', default: '40', description: 'How fast the ribs drift backwards, px per second.' },
    { name: 'maxBoats', type: 'number', default: '6', description: 'Most boats afloat at once; the oldest sinks to make room.' },
    { name: 'label', type: 'string', default: '"Progress"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<ProgressRibStream value={uploaded / total} label="Uploading photos" />`,
  tryIt: 'Click the bar to drop paper boats, then sweep the cursor past them to blow them along.',
}
