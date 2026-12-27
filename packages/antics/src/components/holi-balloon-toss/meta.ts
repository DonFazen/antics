import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'holi-balloon-toss',
  name: 'HoliBalloonToss',
  title: 'Water Balloon Toss',
  category: 'asian-festivals',
  goes: ['card', 'button', 'page'],
  catalogId: 'M0011',
  description:
    'A wooden tray of water balloons sits under your content. Pick one up and throw it: it wobbles through the air and bursts on the first card, button or picture it hits. The splat stays inside that element, runs down and dries, and a new balloon appears on the tray.',
  tags: ['holi', 'water-balloon', 'throw', 'splat', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'A balloon bursts at once where you drop it. No flight or droplets.',
  season: { from: '03-01', to: '03-31', label: 'Holi' },
  maxObjects: 175,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The part of the page you can throw at.' },
    { name: 'balloonColors', type: 'string[]', default: '["#ff3b7f","#ffb81c","#22c08a","#2f9bff","#a05bff"]', description: 'One balloon per colour, up to seven.' },
    { name: 'targets', type: 'string', default: '"[data-splat],button"', description: 'CSS selector for the elements inside that a balloon bursts on.' },
    { name: 'size', type: 'number', default: '19', range: [12, 24, 1], description: 'Balloon radius in px.' },
    { name: 'splat', type: 'number', default: '62', range: [25, 130, 1], description: 'Size of a splat in px.' },
    { name: 'drySeconds', type: 'number', default: '16', range: [0, 60, 1], description: 'Seconds before a splat has dried. 0 keeps it.' },
    { name: 'trayColor', type: 'string', default: '"#8b5a34"', description: 'Colour of the tray.' },
    { name: 'onSplat', type: '(element: Element) => void', description: 'Called with the element that was hit.' },
    ...COMMON_PROPS,
  ],
  usage: `<HoliBalloonToss targets=".card, button">
  <Cards />
</HoliBalloonToss>`,
  tryIt: 'Grab a balloon and throw it at a card. A tap lobs one for you.',
  since: '0.4.0',
}
