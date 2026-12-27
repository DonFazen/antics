import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'marigold-toran-navbar',
  name: 'MarigoldToranNavbar',
  title: 'Marigold Toran',
  category: 'asian-festivals',
  goes: ['bar', 'card'],
  catalogId: 'M0006',
  description:
    'A garland of marigolds and mango leaves hangs under your navbar. Run the cursor through it and it swings like beads on a string, and scrolling sways it too. Press a flower to pluck it, then drop or throw it: it rolls along the element below, and a new one grows on the string.',
  tags: ['diwali', 'marigold', 'garland', 'physics', 'pluck'],
  tech: 'canvas',
  interaction: ['hover', 'press', 'drag', 'throw', 'scroll'],
  reducedMotion: 'The garland hangs still. Flowers can still be picked up and placed.',
  season: { from: '10-15', to: '11-15', label: 'Diwali' },
  maxObjects: 250,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The bar it hangs from.' },
    { name: 'colors', type: 'string[]', default: '["#ff9d1c","#ffcf33","#ff7a1a"]', description: 'Flower colours, used in turn.' },
    { name: 'leafColor', type: 'string', default: '"#2f9e4f"', description: 'Colour of the mango leaves.' },
    { name: 'flowerSize', type: 'number', default: '9', range: [6, 15, 1], description: 'Flower radius in px.' },
    { name: 'sag', type: 'number', default: '40', range: [10, 90, 5], description: 'How far each loop hangs down, in px.' },
    { name: 'loopWidth', type: 'number', default: '130', range: [80, 300, 10], description: 'Rough width of one loop in px.' },
    { name: 'regrow', type: 'number', default: '4', range: [1, 20, 1], description: 'Seconds before a plucked flower grows back.' },
    { name: 'drop', type: 'number', default: '260', description: 'How far below the bar flowers can fall, in px.' },
    { name: 'landOn', type: 'string', default: '"[data-land]"', description: 'CSS selector for elements that dropped flowers land on and roll along.' },
    ...COMMON_PROPS,
  ],
  usage: `<MarigoldToranNavbar landOn=".card">
  <Navbar />
</MarigoldToranNavbar>`,
  tryIt: 'Run the cursor through the garland, then press a flower to pluck it and drop it on the card.',
  since: '0.4.0',
}
