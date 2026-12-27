import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spider-thread-drop',
  name: 'SpiderThreadDrop',
  title: 'Spider on a Thread',
  category: 'holidays',
  goes: ['bar', 'card'],
  catalogId: 'M0231',
  since: '0.4.0',
  description:
    'A big-eyed spider hangs from your navbar on a stretchy thread and drops lower as you scroll. Grab it to swing it or let it bounce back. Pull too far and the thread snaps: it falls, shakes itself and climbs up a new one. Poke it and it scurries up out of reach for a moment.',
  tags: ['halloween', 'spider', 'bungee', 'drag', 'creature'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'scroll'],
  reducedMotion: 'The spider hangs still. It can be moved, and returns to its place without swinging.',
  season: { from: '10-20', to: '11-02', label: 'Halloween' },
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar the spider hangs from.' },
    { name: 'position', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'Where along the bar it hangs, from left to right.' },
    { name: 'length', type: 'number', default: '110', range: [30, 200, 5], description: 'Usual thread length in px.' },
    { name: 'size', type: 'number', default: '1', range: [0.6, 2, 0.1], description: 'Spider size.' },
    { name: 'color', type: 'string', default: '"#6a5590"', description: 'Body colour.' },
    { name: 'accent', type: 'string', default: '"#ff9a3c"', description: 'Colour of the marks on its back.' },
    { name: 'stretch', type: 'number', default: '0.6', range: [0, 1, 0.05], description: 'Stretchiness of the thread, from stiff to bungee.' },
    { name: 'room', type: 'number', default: '240', range: [140, 420, 10], description: 'Room below the bar in px. The bottom of it is the floor the spider falls to.' },
    { name: 'onSnap', type: '() => void', description: 'Called when the thread is pulled until it snaps.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpiderThreadDrop position={0.7}>
  <Navbar />
</SpiderThreadDrop>`,
  tryIt: 'Pull the spider down and let go. Then pull harder until the thread snaps.',
}
