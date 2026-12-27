import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'lohri-bonfire-toss',
  name: 'LohriBonfireToss',
  title: 'Lohri Bonfire Toss',
  category: 'asian-festivals',
  goes: ['card', 'bar', 'page'],
  catalogId: 'M0037',
  description:
    'A small bonfire burns on top of a card, with a plate of popcorn, peanuts and rewri beside it. Grab a handful and throw it in: it crackles into sparks, popcorn jumps back out, the flames leap higher and the card below glows warmer.',
  tags: ['lohri', 'bonfire', 'popcorn', 'throw', 'fire'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'A still fire. Food dropped anywhere feeds it and it stands taller, without sparks.',
  season: { from: '01-06', to: '01-16', label: 'Lohri' },
  maxObjects: 330,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or footer the fire burns on.' },
    { name: 'flameColors', type: '[string, string, string]', default: '["#fff0a8","#ff9d1f","#ff3b12"]', description: 'Flame colours from the hot middle outwards.' },
    { name: 'flame', type: 'number', default: '80', range: [40, 110, 5], description: 'Height of the calm fire in px. Feeding it can double that.' },
    { name: 'position', type: 'number', default: '0.36', range: [0, 1, 0.02], description: 'Where the fire stands along the top edge.' },
    { name: 'glow', type: 'number', default: '0.45', range: [0, 1, 0.05], description: 'How strongly the fire lights the element.' },
    { name: 'plateColor', type: 'string', default: '"#c98a2e"', description: 'Colour of the plate.' },
    { name: 'onToss', type: '(count: number) => void', description: 'Called when something lands in the fire, with the number so far.' },
    ...COMMON_PROPS,
  ],
  usage: `<LohriBonfireToss>
  <Card />
</LohriBonfireToss>`,
  tryIt: 'Grab a handful from the plate and throw it into the fire. A tap tosses it for you.',
  since: '0.4.0',
}
