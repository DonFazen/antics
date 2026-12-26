import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'empty-cart-roller',
  name: 'EmptyCartRoller',
  title: 'Empty Cart Roller',
  category: 'downtime',
  goes: ['page', 'card'],
  catalogId: 'M0466',
  description:
    'An empty shopping cart stands on the floor of your empty cart page, next to a few suggested products. Shove it and it rolls along, tips and bumps off the walls, and every product it runs into hops into the basket. Products can also be added with a click.',
  tags: ['empty state', 'shopping cart', 'push', 'physics', 'shop'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'The cart moves with your hand without tipping, and products go straight into the basket.',
  maxObjects: 5,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your "cart is empty" message, shown above the floor.' },
    { name: 'items', type: '{ id: string; name: string; icon: string }[]', default: 'mug, plant, socks', description: 'Suggested products, up to four. The icon is any character or emoji.' },
    { name: 'onAdd', type: '(item) => void', description: 'Called when a product lands in the cart.' },
    { name: 'resetKey', type: 'string | number', description: 'Change it to empty the cart and put the products back.' },
    { name: 'color', type: 'string', default: '"#ff5470"', description: 'Colour of the handle and rim.' },
    { name: 'wireColor', type: 'string', default: '"#dfe5f0"', description: 'Colour of the wire basket.' },
    { name: 'floorColor', type: 'string', default: '"#323849"', description: 'Floor colour.' },
    { name: 'height', type: 'number', default: '220', range: [190, 280, 10], description: 'Height of the scene in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<EmptyCartRoller items={suggestions} onAdd={(item) => addToCart(item.id)}>
  <h2>Your cart is empty</h2>
</EmptyCartRoller>`,
  tryIt: 'Shove the cart to the right and run into the products.',
  since: '0.4.0',
}
