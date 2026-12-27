import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'snow-globe-card',
  name: 'SnowGlobeCard',
  title: 'Snow Globe Card',
  category: 'holidays',
  goes: ['card', 'page'],
  catalogId: 'M0132',
  description:
    'Your logo, avatar or number inside a glass snow globe. Grab the globe and shake it: the flakes are thrown about, whirl into a blizzard and drift back down into a bank.',
  tags: ['christmas', 'snow', 'globe', 'shake', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'A still globe with the snow already lying at the bottom.',
  season: { from: '12-01', to: '01-31', label: 'Winter' },
  maxObjects: 260,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What is inside the glass.' },
    { name: 'size', type: 'number', default: '230', range: [150, 270, 5], description: 'Width of the glass in px.' },
    { name: 'flakes', type: 'number', default: '170', range: [30, 260, 10], description: 'How many flakes.' },
    { name: 'float', type: 'number', default: '1', range: [0.3, 3, 0.1], description: 'How long the snow stays up after a shake.' },
    { name: 'snowColor', type: 'string', default: '"#ffffff"', description: 'Colour of the snow.' },
    { name: 'skyColor', type: 'string', default: '"#2f6db5"', description: 'Colour of the sky inside.' },
    { name: 'baseColor', type: 'string', default: '"#8f2435"', description: 'Colour of the stand.' },
    { name: 'label', type: 'string', default: '"Shake me"', description: 'Words on the stand. Pressing them shakes the globe too.' },
    { name: 'onShake', type: '() => void', description: 'Called once per good shake.' },
    ...COMMON_PROPS,
  ],
  usage: `<SnowGlobeCard size={230} label="Happy holidays">
  <Logo />
</SnowGlobeCard>`,
  tryIt: 'Grab the globe and shake it hard.',
  since: '0.4.0',
}
