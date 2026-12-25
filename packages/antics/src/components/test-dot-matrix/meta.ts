import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'test-dot-matrix',
  name: 'TestDotMatrix',
  title: 'Test Dot Matrix',
  category: 'waiting',
  catalogId: 'M0575',
  description:
    'A test run as a grid with one dot per test. Dots turn green or red as the real results report and every failure sends a ripple through the grid; sweep the pointer across to send your own, and hover a dot to read its test name. The grid is replaced by the summary the moment the suite finishes.',
  tags: ['tests', 'ci', 'build', 'grid', 'ripple', 'progress'],
  tech: 'canvas',
  interaction: ['hover', 'swipe'],
  reducedMotion: 'Dots change colour in place. No ripples or pops; hovering still names the test.',
  maxObjects: 600,
  props: [
    { name: 'total', type: 'number', description: 'Number of tests in the run: one dot each. The grid draws at most 600; the ARIA count is always exact.' },
    { name: 'results', type: '("pass" | "fail" | null)[]', description: 'The real result of each test by index. Anything else is still pending.' },
    { name: 'names', type: 'string[]', description: 'Test names by index, shown when a dot is hovered.' },
    { name: 'done', type: 'boolean', default: 'false', description: 'The suite has finished: render `children` instead, in the same render.' },
    { name: 'children', type: 'ReactNode', description: 'The summary line or report, shown once `done` is true.' },
    { name: 'columns', type: 'number', default: '16', description: 'Dots per row. The grid shrinks to fit a narrower container.' },
    { name: 'size', type: 'number', default: '9', description: 'Dot diameter in px.' },
    { name: 'gap', type: 'number', default: '6', description: 'Space between dots in px.' },
    { name: 'pass', type: 'string', default: '"#4cc38a"', description: 'Colour of a passed test.' },
    { name: 'fail', type: 'string', default: '"#ff6b6b"', description: 'Colour of a failed test.' },
    { name: 'pending', type: 'string', default: '"rgba(128,140,165,.32)"', description: 'Colour of a test that has not reported yet.' },
    { name: 'glow', type: 'string', default: '"#6ea8fe"', description: 'Colour pending dots flash as a ripple passes.' },
    { name: 'label', type: 'string', default: '"Running tests"', description: 'Accessible name of the progress bar.' },
    ...COMMON_PROPS,
  ],
  usage: `<TestDotMatrix total={tests.length} results={tests.map((t) => t.status)} names={tests.map((t) => t.name)} done={suite.finished}>
  <TestSummary suite={suite} />
</TestDotMatrix>`,
  tryIt: 'Sweep the cursor across the grid to send ripples through it, and rest on a dot to read which test it is.',
  since: '0.2.0',
}
