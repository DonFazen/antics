import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'jellyfish-pulse-drift',
  name: 'JellyfishPulseDrift',
  title: 'Jellyfish Pulse Drift',
  category: 'seasons',
  goes: ['page', 'card'],
  catalogId: 'M0330',
  description:
    'Jellyfish pulse through a page area, trailing tentacles that drape over the edges of cards and buttons. Poke one and it squashes, lights up and jets away in a shower of sparks. Hold it to pull it around by the bell.',
  tags: ['jellyfish', 'sea', 'summer', 'glow', 'tentacles', 'drift'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'move'],
  reducedMotion: 'The jellyfish hang still. Pressing one still lights it up, and it can be moved.',
  season: { from: '06-01', to: '08-31', label: 'Summer (northern hemisphere)' },
  maxObjects: 88,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area the jellyfish drift through.' },
    { name: 'count', type: 'number', default: '3', range: [1, 8, 1], description: 'How many, at most 8.' },
    { name: 'size', type: 'number', default: '74', range: [36, 120, 2], description: 'Width of the bell in px.' },
    { name: 'tentacles', type: 'number', default: '1', range: [0.3, 2, 0.1], description: 'Length of the tentacles.' },
    { name: 'colors', type: 'string[]', default: '["#b48cff","#ff8fc4","#6fb8ff"]', description: 'Body colours, used in turn.' },
    { name: 'glowColor', type: 'string', default: '"#9ffcff"', description: 'Colour they flash when poked, and of the sparks.' },
    { name: 'drape', type: 'string', default: '"button, input, [data-reef]"', description: 'CSS selector for the things inside that tentacles drape over.' },
    { name: 'onPoke', type: '() => void', description: 'Called when one is poked.' },
    ...COMMON_PROPS,
  ],
  usage: `<JellyfishPulseDrift>
  <section>
    <div data-reef>Card</div>
  </section>
</JellyfishPulseDrift>`,
  tryIt: 'Poke a jellyfish, then hold one and drag its tentacles across the card.',
  since: '0.4.0',
}
