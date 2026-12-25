import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'coming-soon-curtain-tug',
  name: 'ComingSoonCurtainTug',
  title: 'Curtain Tug',
  category: 'downtime',
  catalogId: 'M0485',
  description:
    'A stage curtain hangs over the tile of a feature that is not out yet. Grab either side and tug to peek at the blurred teaser; let go and it swings shut. On launch day, or when the flag flips, it draws back for good and the feature underneath becomes usable.',
  tags: ['coming soon', 'teaser', 'curtain', 'drag', 'feature flag'],
  tech: 'canvas',
  interaction: ['drag', 'keys'],
  reducedMotion: 'No swing or spring: the curtain follows the pointer directly and jumps between closed and open.',
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The teaser for the unreleased feature. Blurred, inert and hidden from assistive tech until the curtain opens.' },
    { name: 'open', type: 'boolean', default: 'false', description: 'Launch day or the feature flag: the curtain draws fully open and the content becomes usable.' },
    { name: 'blur', type: 'number', default: '5', description: 'Blur on the teaser while the curtain is closed, in px.' },
    { name: 'color', type: 'string', default: '"#9b2335"', description: 'Curtain colour.' },
    { name: 'trim', type: 'string', default: '"#e0b352"', description: 'Colour of the hem and the rail trim.' },
    { name: 'label', type: 'string', default: '"Peek behind the curtain"', description: 'Accessible name of the curtain while closed.' },
    ...COMMON_PROPS,
  ],
  usage: `<ComingSoonCurtainTug open={flags.teamDashboards}>
  <TeamDashboardsTile />
</ComingSoonCurtainTug>
<NotifyMeButton />`,
  tryIt: 'Press on one side of the curtain and drag it outwards to peek, then let go. The outline button simulates launch day.',
  since: '0.2.0',
}
