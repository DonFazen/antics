import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'cornice-avalanche-card',
  name: 'CorniceAvalancheCard',
  title: 'Cornice Avalanche',
  category: 'seasons',
  goes: ['card', 'bar', 'page'],
  catalogId: 'M0260',
  since: '0.4.0',
  description:
    'Snow has built up into a heavy overhang along the top of your card. Touch it and it cracks, breaks off from that spot outwards and thunders down in a cloud of powder, burying the element below, which you can set off in turn. Then it snows until the overhang is back.',
  tags: ['winter', 'snow', 'avalanche', 'hover', 'chain reaction'],
  tech: 'canvas',
  interaction: ['hover', 'click', 'scroll'],
  reducedMotion: 'Nothing falls or shakes. Touched snow is gone from the top and lies on the element below, then returns.',
  season: { from: '12-01', to: '02-28', label: 'Winter' },
  maxObjects: 470,
  props: [
    { name: 'children', type: 'ReactNode', description: 'A stack of things: snow overhangs the first and slides down onto the others.' },
    { name: 'ledges', type: 'string', description: 'CSS selector for the elements inside that catch snow. By default each direct child.' },
    { name: 'depth', type: 'number', default: '34', range: [12, 60, 2], description: 'Depth of the overhang, in px.' },
    { name: 'color', type: 'string', default: '"#f7fbff"', description: 'Snow colour.' },
    { name: 'shade', type: 'string', default: '"#9dbbe0"', description: 'Colour of the shaded underside.' },
    { name: 'regrow', type: 'number', default: '5', range: [1, 20, 0.5], description: 'Seconds for the overhang to build up again.' },
    { name: 'powder', type: 'number', default: '1', range: [0.3, 2, 0.1], description: 'Size of the powder cloud.' },
    { name: 'trigger', type: 'unknown', description: 'Change this value to set it off from code.' },
    { name: 'onAvalanche', type: '() => void', description: 'Called when the overhang breaks loose.' },
    ...COMMON_PROPS,
  ],
  usage: `<CorniceAvalancheCard>
  <Card />
  <Card />
</CorniceAvalancheCard>`,
  tryIt: 'Touch the snow on the top card. Then touch the pile it leaves below.',
}
