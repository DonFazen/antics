import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pichkari-pump-spray',
  name: 'PichkariPumpSpray',
  title: 'Pichkari Pump',
  category: 'asian-festivals',
  goes: ['card', 'button', 'page'],
  catalogId: 'M0010',
  description:
    'A brass Holi water pump sits under your content. Pull the handle back like a slingshot to fill it and aim, then let go: it sprays an arc of coloured water. Whatever the stream hits gets stained, and the stains drip down before they dry. Every shot is a new colour.',
  tags: ['holi', 'water', 'spray', 'aim', 'drip'],
  tech: 'canvas',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'The stains appear at once where the water would land, already run.',
  season: { from: '03-01', to: '03-31', label: 'Holi' },
  maxObjects: 270,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The part of the page you can spray.' },
    { name: 'waterColors', type: 'string[]', default: '["#ff2e8a","#19b5ff","#ffb700","#25c26e","#9a4dff"]', description: 'Water colours, one per shot, in turn.' },
    { name: 'targets', type: 'string', default: '"[data-wet],button"', description: 'CSS selector for the elements inside that get wet.' },
    { name: 'power', type: 'number', default: '1', range: [0.5, 1.6, 0.05], description: 'How hard a full pump sprays.' },
    { name: 'drySeconds', type: 'number', default: '14', range: [0, 60, 1], description: 'Seconds before stains have dried. 0 keeps them.' },
    { name: 'size', type: 'number', default: '98', range: [70, 116, 2], description: 'Length of the barrel in px.' },
    { name: 'metalColor', type: 'string', default: '"#d9a13b"', description: 'Colour of the metal.' },
    ...COMMON_PROPS,
  ],
  usage: `<PichkariPumpSpray targets=".card, button">
  <Cards />
</PichkariPumpSpray>`,
  tryIt: 'Pull the ring handle down and away from the card you want to hit, then let go.',
  since: '0.4.0',
}
