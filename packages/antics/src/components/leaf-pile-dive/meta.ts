import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'leaf-pile-dive',
  name: 'LeafPileDive',
  title: 'Leaf Pile Dive',
  category: 'seasons',
  catalogId: 'M0282',
  description:
    'Autumn leaves flutter down inside a sidebar or card and heap up in a bottom corner. Sweep the cursor through the heap to burst it into the air, then press and drag to rake the leaves back together.',
  tags: ['autumn', 'leaves', 'pile-up', 'scatter', 'rake', 'ambient'],
  tech: 'canvas',
  interaction: ['swipe', 'press and drag'],
  reducedMotion: 'Shows a still, settled heap. Nothing falls or scatters.',
  season: { from: '09-22', to: '11-30', label: 'Autumn (northern hemisphere)' },
  maxObjects: 200,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The container whose bottom corner the leaves pile up in.' },
    { name: 'count', type: 'number', default: '120', description: 'Leaves in the pile, at most 200.' },
    { name: 'depth', type: 'number', default: '46', description: 'How deep the pile gets in its corner, in px.' },
    { name: 'corner', type: '"left" | "right"', default: '"right"', description: 'Which bottom corner the pile leans into.' },
    {
      name: 'drift',
      type: 'number',
      default: '5',
      description: 'Leaves drifting down per second while the pile fills (a quarter of that once full). 0 lets a full pile sleep.',
    },
    { name: 'colors', type: 'string[]', default: 'autumn palette', description: 'Leaf colours, picked at random per leaf.' },
    ...COMMON_PROPS,
  ],
  usage: `<LeafPileDive from="09-22" to="11-30" corner="right">
  <Sidebar />
</LeafPileDive>`,
  tryIt: 'Swipe the cursor fast through the leaf pile to burst it, then press on the leaves and drag to rake them into a heap.',
}
