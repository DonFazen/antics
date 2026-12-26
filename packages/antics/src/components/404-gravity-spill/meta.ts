import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: '404-gravity-spill',
  name: 'GravitySpill404',
  title: 'Gravity Spill',
  category: 'downtime',
  goes: ['page', 'card'],
  catalogId: 'M0413',
  description:
    'Click the 404 page and it comes apart: the big digits, every single word and the picture tumble down, land on the buttons and pile up on the floor. Throw the pieces around, or click an empty spot to make the heap jump. Links, buttons and fields never move, and one button puts it all back.',
  tags: ['404', 'gravity', 'physics', 'words', 'throw'],
  tech: 'dom',
  interaction: ['click', 'drag', 'throw'],
  reducedMotion: 'A click shows the finished heap at once, and the button puts it back at once.',
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your 404 page. Links, buttons and fields in it stay put.' },
    { name: 'spilled', type: 'boolean', description: 'Control it yourself. Leave out to let a click decide.' },
    { name: 'onChange', type: '(spilled: boolean) => void', description: 'Called when the page spills or is put back.' },
    { name: 'resetLabel', type: 'string', default: '"Put it back"', description: 'Text of the button that puts everything back.' },
    { name: 'pin', type: 'string', default: '"a,button,input,select,textarea,label,[data-pin]"', description: 'Selector for what never falls. Pieces land on these.' },
    { name: 'gravity', type: 'number', default: '2200', range: [300, 4000, 100], description: 'Pull in px/s².' },
    { name: 'bounce', type: 'number', default: '0.25', range: [0, 0.7, 0.05], description: 'How bouncy the pieces are.' },
    { name: 'breakAt', type: 'number', default: '40', range: [12, 100, 2], description: 'Text this many px tall or more breaks into single letters.' },
    { name: 'maxObjects', type: 'number', default: '60', range: [5, 80, 5], description: 'Most pieces that will fall.' },
    ...COMMON_PROPS,
  ],
  usage: `<GravitySpill404>
  <h1>404</h1>
  <p>We could not find that page.</p>
  <a href="/">Go home</a>
</GravitySpill404>`,
  tryIt: 'Click the big 404. Then throw the pieces, or click an empty spot to make the heap jump.',
  since: '0.4.0',
}
