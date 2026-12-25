import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'cork-pop-button',
  name: 'CorkPopButton',
  title: 'Cork Pop Button',
  category: 'holidays',
  catalogId: 'M0146',
  description:
    'A wired cork sits in a foil neck on top of your button. Hold the button to build pressure and let go to fire the cork, which flies up, bounces on the button and rolls while foam spills over the edge and drips down the front.',
  tags: ['new-year', 'celebration', 'button', 'physics', 'hold-to-charge'],
  tech: 'canvas',
  interaction: ['press and hold', 'release', 'keys'],
  reducedMotion: 'Nothing flies. Pressing switches between two still pictures: corked, and popped with foam.',
  season: { from: '12-31', to: '01-01', label: "New Year's Eve" },
  maxObjects: 54,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button that gets the cork. It keeps working as normal.' },
    { name: 'charge', type: 'number', default: '1.1', description: 'Seconds of holding to reach full pressure.' },
    { name: 'reach', type: 'number', default: '180', description: 'How far above the button the cork may fly, in px.' },
    { name: 'cork', type: 'string', default: '"#dfb98a"', description: 'Cork colour.' },
    { name: 'foil', type: 'string', default: '"#e2b93b"', description: 'Foil collar colour.' },
    { name: 'foam', type: 'string', default: '"#fff6e0"', description: 'Foam colour. Pick something darker on a white page.' },
    { name: 'onPop', type: '(pressure: number) => void', description: 'Called when the cork fires, with the pressure from 0 to 1.' },
    ...COMMON_PROPS,
  ],
  usage: `<CorkPopButton from="12-31" to="01-01">
  <button onClick={celebrate}>Happy New Year</button>
</CorkPopButton>`,
  tryIt: 'Press and hold the button until the cork rattles, then let go. A quick click gives a small pop.',
}
