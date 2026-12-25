import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'navbar-icicle-row',
  name: 'NavbarIcicleRow',
  title: 'Navbar Icicle Row',
  category: 'seasons',
  catalogId: 'M0252',
  description:
    'Icicles hang from the bottom edge of your navbar and slowly lengthen, dripping as they grow. Swipe the cursor through them to snap them off: the pieces fall, shatter on the element below, and the stubs grow back.',
  tags: ['winter', 'ice', 'icicles', 'navbar', 'snap', 'shatter'],
  tech: 'canvas',
  interaction: ['swipe'],
  reducedMotion: 'Shows a still row of full-grown icicles. Nothing drips, snaps or falls.',
  season: { from: '12-01', to: '02-28', label: 'Winter (northern hemisphere)' },
  maxObjects: 200,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The navbar or bar whose bottom edge the icicles hang from.' },
    { name: 'count', type: 'number', default: 'width / 15', description: 'Number of icicles, at most 40.' },
    { name: 'length', type: 'number', default: '44', description: 'Length of the longest icicles, in px.' },
    { name: 'grow', type: 'number', default: '18', description: 'Seconds a snapped icicle takes to grow back to full length.' },
    {
      name: 'drop',
      type: 'number',
      default: '96',
      description: 'How far below the bar the pieces shatter, in px. Set it to the gap to the next element.',
    },
    { name: 'color', type: 'string', default: '"#d3eaff"', description: 'Ice colour. Go deeper on light pages.' },
    ...COMMON_PROPS,
  ],
  usage: `<NavbarIcicleRow from="12-01" to="02-28" drop={96}>
  <Navbar />
</NavbarIcicleRow>`,
  tryIt: 'Swipe the cursor sideways through the icicles under the navbar to snap them off and watch them shatter on the card below.',
  since: '0.2.0',
}
