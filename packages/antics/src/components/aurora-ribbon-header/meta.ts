import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'aurora-ribbon-header',
  name: 'AuroraRibbonHeader',
  title: 'Aurora Ribbon Header',
  category: 'seasons',
  catalogId: 'M0314',
  description:
    'Soft aurora curtains rise from behind a header or prompt box and drift on their own. Move the cursor through them and the bend travels along the ribbons like a plucked string; type in the wrapped element and they brighten and ripple with every key.',
  tags: ['aurora', 'night sky', 'winter', 'typing', 'ambient', 'header'],
  tech: 'canvas',
  interaction: ['hover', 'type'],
  reducedMotion: 'Shows the curtains as one still frame. No drifting, bending or ripples.',
  season: { from: '09-21', to: '03-21', label: 'Aurora season, autumn to spring equinox (northern hemisphere)' },
  maxObjects: 200,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The header, navbar or input the aurora rises behind.' },
    {
      name: 'colors',
      type: 'string[]',
      default: 'green, cyan, violet',
      description: 'Ribbon colours, nearest first, up to 4 opaque CSS colours. Go deeper on light pages.',
    },
    { name: 'headroom', type: 'number', default: '96', description: 'How far the curtains reach above the element, in px.' },
    { name: 'intensity', type: 'number', default: '0.7', description: 'Brightness at rest, 0 to 1.' },
    { name: 'energy', type: 'number', default: '0', description: 'Extra activity from the app, 0 to 1, for example while a reply streams.' },
    { name: 'typing', type: 'boolean', default: 'true', description: 'Keystrokes inside the element brighten and ripple the ribbons.' },
    ...COMMON_PROPS,
  ],
  usage: `<AuroraRibbonHeader from="09-21" to="03-21">
  <PromptBox />
</AuroraRibbonHeader>`,
  tryIt: 'Sweep the cursor through the lights above the prompt box, then type in it and watch them flare.',
  since: '0.2.0',
}
