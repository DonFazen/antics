import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'umbrella-cursor-shelter',
  name: 'UmbrellaCursorShelter',
  title: 'Umbrella Cursor Shelter',
  category: 'seasons',
  goes: ['card', 'page'],
  catalogId: 'M0296',
  since: '0.4.0',
  description:
    'It rains on your card and the cursor carries an umbrella. Rain bursts on the canopy and runs off the rim, while the top edge underneath dries out. Click to twirl it and fling the water off. Yank it down hard and it blows inside out, then snaps back.',
  tags: ['spring', 'rain', 'umbrella', 'cursor', 'splash'],
  tech: 'canvas',
  interaction: ['hover', 'click', 'flick'],
  reducedMotion: 'A still umbrella that moves with the cursor. No rain is drawn.',
  season: { from: '03-01', to: '05-31', label: 'Spring showers' },
  maxObjects: 320,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What is out in the rain.' },
    { name: 'rain', type: 'number', default: '1', description: 'How hard it rains. 0 for dry.', range: [0, 3, 0.25] },
    { name: 'size', type: 'number', default: '78', description: 'Half the width of the umbrella in px.', range: [40, 110, 2] },
    { name: 'wind', type: 'number', default: '0.15', description: 'Sideways wind.', range: [-1, 1, 0.05] },
    { name: 'umbrellaColors', type: 'string[]', default: '["#ff4d5e","#fff3e4"]', description: 'Colours of the panels, used in turn.' },
    { name: 'rainColor', type: 'string', default: '"#8cc4ff"', description: 'Colour of the rain.' },
    ...COMMON_PROPS,
  ],
  usage: `<UmbrellaCursorShelter rain={1}>
  <Card />
</UmbrellaCursorShelter>`,
  tryIt: 'Move the umbrella through the rain, click to twirl it, then yank it down fast.',
}
