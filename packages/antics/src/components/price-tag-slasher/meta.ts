import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'price-tag-slasher',
  name: 'PriceTagSlasher',
  title: 'Price Tag Slasher',
  category: 'holidays',
  catalogId: 'M0247',
  description:
    'A paper price tag dangles on a string from a price or plan button. Swipe across it to slash the old price in red: the tag swings from the blow and flips over to show the sale price. It also sways when the page scrolls.',
  tags: ['black-friday', 'sale', 'pricing', 'swipe', 'pendulum'],
  tech: 'canvas',
  interaction: ['swipe', 'click', 'scroll'],
  reducedMotion: 'The tag hangs still. A click or swipe switches straight to the sale side and back.',
  season: { from: '11-24', to: '12-02', label: 'Black Friday and Cyber Monday' },
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The price or plan button the tag hangs from. It keeps working as normal.' },
    { name: 'was', type: 'string', description: 'The old price, printed on the paper side.' },
    { name: 'now', type: 'string', description: 'The sale price, printed on the back.' },
    { name: 'label', type: 'string', default: '"SALE"', description: 'Small print above the sale price.' },
    { name: 'anchor', type: 'number', default: '0.8', description: 'Where the string is tied along the bottom edge, 0 (left) to 1 (right).' },
    { name: 'paper', type: 'string', default: '"#f4e7c5"', description: 'Paper colour.' },
    { name: 'sale', type: 'string', default: '"#e63946"', description: 'Colour of the slash and of the sale side.' },
    { name: 'onSlash', type: '(onSale: boolean) => void', description: 'Called when the tag flips, with true when it now shows the sale price.' },
    ...COMMON_PROPS,
  ],
  usage: `<PriceTagSlasher was="$49" now="$29" from="11-24" to="12-02">
  <button>Upgrade to Pro</button>
</PriceTagSlasher>`,
  tryIt: 'Swipe the cursor quickly across the hanging tag to slash the price. Swipe again to flip it back.',
  since: '0.2.0',
}
