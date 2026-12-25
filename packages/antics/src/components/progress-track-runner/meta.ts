import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'progress-track-runner',
  name: 'ProgressTrackRunner',
  title: 'Track Runner',
  category: 'waiting',
  catalogId: 'M0511',
  description:
    'A small runner jogs on the leading edge of a progress bar, with hurdles standing on the stretch still to come. Click, tap or press space to jump them and build a streak. The runner only advances with real progress, reaches the flag exactly when the job is done, and the game clears at once.',
  tags: ['progress', 'loading', 'game', 'runner', 'jump'],
  tech: 'canvas',
  interaction: ['click', 'tap', 'space'],
  reducedMotion: 'The bar fills with a still runner at its edge. Hurdles disappear as it reaches them; no jumping.',
  maxObjects: 14,
  props: [
    { name: 'value', type: 'number', description: 'Real progress, 0 to 1. At 1 the runner and hurdles clear at once.' },
    { name: 'height', type: 'number', default: '10', description: 'Bar height in px.' },
    { name: 'color', type: 'string', default: '"#4f8cff"', description: 'Fill colour.' },
    { name: 'trackColor', type: 'string', default: '"rgba(128,140,165,.25)"', description: 'Colour of the empty track.' },
    { name: 'runnerColor', type: 'string', default: '"#f6f3ea"', description: 'Colour of the runner. Use a dark one on light pages.' },
    { name: 'hurdleColor', type: 'string', default: '"#ffb454"', description: 'Colour of the hurdles, finish flag and streak number.' },
    { name: 'label', type: 'string', default: '"Progress"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<ProgressTrackRunner value={done / total} label="Installing update" style={{ marginTop: 48 }} />`,
  tryIt: 'Click on or just above the bar (or focus it and press space) right before the runner reaches a hurdle.',
  since: '0.2.0',
}
