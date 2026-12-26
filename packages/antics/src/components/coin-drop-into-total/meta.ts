import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "coin-drop-into-total",
  name: "CoinDropIntoTotal",
  title: "Coins Into Total",
  category: "wins",
  goes: ["card", "text"],
  catalogId: "M0654",
  since: "0.4.0",
  description: "A money box around your total. When it grows, coins leap out of the new order, drop through the slot, and the figure climbs with each one. Tap the box and the coins inside jump out and rattle back in.",
  tags: ["revenue", "coins", "counter", "money-box", "celebration"],
  tech: "canvas",
  interaction: ["click", "keys"],
  reducedMotion: "The figure changes at once, without coins.",
  maxObjects: 100,
  props: [
    { name: "total", type: "number", default: "0", description: "The total. When it grows, coins drop in and the figure climbs as they land." },
    { name: "children", type: "(shown: number) => ReactNode", description: "Draws the figure. The default is a big plain number." },
    { name: "prefix", type: "string", default: "\"$\"", description: "Text before the default figure." },
    { name: "source", type: "string", description: "CSS selector of the element the coins come from, for example the newest order." },
    { name: "coinValue", type: "number", default: "10", description: "What one coin is worth.", range: [1, 100, 1] },
    { name: "maxCoins", type: "number", default: "14", description: "Most coins for one change.", range: [1, 30, 1] },
    { name: "color", type: "string", default: "\"#f7c03c\"", description: "Coin colour." },
    { name: "size", type: "number", default: "30", description: "Coin size in px.", range: [16, 46, 2] },
    { name: "onSettled", type: "() => void", description: "Called when the last coin of a batch is in." },
    ...COMMON_PROPS,
  ],
  usage: `<CoinDropIntoTotal total={revenue} source=".order:first-child">
  {(shown) => <strong>\${shown}</strong>}
</CoinDropIntoTotal>`,
  tryIt: "Add an order, or tap the box to rattle the coins.",
}
