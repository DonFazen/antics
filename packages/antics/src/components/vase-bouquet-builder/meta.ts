import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'vase-bouquet-builder',
  name: 'VaseBouquetBuilder',
  title: 'Vase and Bouquet',
  category: 'holidays',
  goes: ['card', 'page'],
  catalogId: 'M0202',
  description:
    'A vase and a pail of cut flowers. Pick a flower and drop it in: it sways into place, and any of them can be pulled out and moved. Your app can add one for each message or finished task. When the vase is full a ribbon ties itself round and petals fly.',
  tags: ['mothers-day', 'flowers', 'vase', 'build', 'spring'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'hover', 'keys'],
  reducedMotion: 'Flowers go straight into place without swaying or loose petals.',
  season: { from: '05-01', to: '05-15', label: "Mother's Day" },
  maxObjects: 106,
  props: [
    { name: 'stems', type: 'number', default: '3', range: [0, 12, 1], description: 'Flowers in the vase to begin with. Raise it to add one, for example for each message sent.' },
    { name: 'full', type: 'number', default: '9', range: [1, 12, 1], description: 'Flowers it takes to finish the bouquet and tie the ribbon.' },
    { name: 'colors', type: 'string[]', default: '["#ff5c8a","#ffb627","#a26bf5","#ff7a45","#f7f2ff"]', description: 'Petal colours, used in turn.' },
    { name: 'vaseColor', type: 'string', default: '"#4aa8c9"', description: 'Colour of the vase.' },
    { name: 'ribbonColor', type: 'string', default: '"#ff5c8a"', description: 'Colour of the ribbon.' },
    { name: 'size', type: 'number', default: '130', range: [80, 140, 5], description: 'Height of the vase in px.' },
    { name: 'onComplete', type: '() => void', description: 'Called when the bouquet is finished.' },
    ...COMMON_PROPS,
  ],
  usage: `<VaseBouquetBuilder stems={3 + messagesSent} />`,
  tryIt: 'Pick flowers from the pail and drop them in the vase until it is full.',
  since: '0.4.0',
}
