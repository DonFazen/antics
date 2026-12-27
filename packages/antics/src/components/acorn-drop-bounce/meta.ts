import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'acorn-drop-bounce',
  name: 'AcornDropBounce',
  title: 'Acorn Drop',
  category: 'seasons',
  goes: ['bar', 'page'],
  catalogId: 'M0284',
  since: '0.4.0',
  description:
    'An oak branch runs along the underside of your navbar, heavy with acorns. Pick one and throw it, or click the branch to shake them all down. They bounce off the things on your page, knock into each other, roll and drop off the ends, and new ones grow.',
  tags: ['autumn', 'acorns', 'physics', 'throw', 'navbar'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'swipe'],
  reducedMotion: 'The branch and acorns are shown still. An acorn can be moved about, but nothing falls.',
  season: { from: '09-15', to: '11-30', label: 'Autumn' },
  maxObjects: 58,
  props: [
    { name: 'children', type: 'ReactNode', description: 'A navbar with some page under it. The oak branch grows along the first element.' },
    { name: 'solids', type: 'string', description: 'CSS selector for the elements inside that acorns bounce on; the first one gets the branch. By default each direct child.' },
    { name: 'count', type: 'number', default: '7', range: [1, 14, 1], description: 'Acorns on the branch.' },
    { name: 'size', type: 'number', default: '1', range: [0.7, 1.8, 0.1], description: 'Acorn size.' },
    { name: 'color', type: 'string', default: '"#c98a3d"', description: 'Nut colour.' },
    { name: 'capColor', type: 'string', default: '"#6f4a2a"', description: 'Cap colour.' },
    { name: 'leafColors', type: 'string[]', default: '["#d9622b","#e8a33a","#a8432a","#c7b13f"]', description: 'Oak leaf colours.' },
    { name: 'bounce', type: 'number', default: '0.55', range: [0, 0.9, 0.05], description: 'Bounciness.' },
    { name: 'regrow', type: 'number', default: '3', range: [0.5, 15, 0.5], description: 'Seconds until a picked acorn has grown back.' },
    ...COMMON_PROPS,
  ],
  usage: `<AcornDropBounce solids="nav, .card">
  <nav>…</nav>
  <div className="card">…</div>
</AcornDropBounce>`,
  tryIt: 'Pick an acorn and throw it, or click the branch to shake them all down.',
}
