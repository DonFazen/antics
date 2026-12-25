import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'papel-picado-header',
  name: 'PapelPicadoHeader',
  title: 'Papel Picado Header',
  category: 'holidays',
  catalogId: 'M0239',
  description:
    'A string of tissue-paper banners with cut-out patterns hangs beneath your header and flutters when the cursor brushes past or the page scrolls. Click a banner and it folds up, gets snipped and opens into a brand new symmetrical design.',
  tags: ['dia-de-los-muertos', 'banners', 'generative', 'header', 'paper'],
  tech: 'canvas',
  interaction: ['click', 'move', 'scroll'],
  reducedMotion: 'The banners hang still. Clicking one swaps in a new design at once.',
  season: { from: '10-28', to: '11-02', label: 'Día de los Muertos' },
  maxObjects: 52,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The header the banners hang beneath.' },
    { name: 'colors', type: 'string[]', default: 'pink, orange, turquoise, purple, yellow, green', description: 'Tissue colours, used in turn along the string.' },
    { name: 'string', type: 'string', default: '"rgba(190,196,208,.75)"', description: 'String colour.' },
    { name: 'onSnip', type: '(index: number) => void', description: 'Called with the banner index when it is re-cut.' },
    ...COMMON_PROPS,
  ],
  usage: `<PapelPicadoHeader from="10-28" to="11-02">
  <Header />
</PapelPicadoHeader>`,
  tryIt: 'Click any banner to fold it and snip a new pattern. Sweep the cursor along the row to set them fluttering.',
  since: '0.2.0',
}
