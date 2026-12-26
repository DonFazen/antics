import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "unread-badge-pop",
  name: "UnreadBadgePop",
  title: "Badge Bubble Pop",
  category: "wins",
  goes: ["bar", "page"],
  catalogId: "M0635",
  since: "0.4.0",
  description: "An unread badge that is a soap bubble. It swells as the count goes down, trembles at the last one and pops at zero, and the drops splash and run down the items below. Click it to pop it early.",
  tags: ["badge", "unread", "bubble", "pop", "droplets"],
  tech: "canvas",
  interaction: ["click", "hover", "keys"],
  reducedMotion: "A still bubble that simply disappears.",
  maxObjects: 61,
  props: [
    { name: "children", type: "ReactNode", description: "The nav item that carries the badge." },
    { name: "count", type: "number", default: "0", description: "Unread count. The bubble swells as it goes down and pops at 0." },
    { name: "size", type: "number", default: "74", description: "Size of the bubble just before it pops, in px.", range: [34, 110, 2] },
    { name: "colors", type: "string[]", default: "[\"#7ef9ff\",\"#ff8ae2\",\"#ffe98a\",\"#8f9bff\"]", description: "Colours that swim in the soap film." },
    { name: "color", type: "string", default: "\"#ffffff\"", description: "Colour of the number." },
    { name: "drops", type: "number", default: "30", description: "Drops thrown by the pop.", range: [0, 60, 2] },
    { name: "onPop", type: "() => void", description: "Called when the bubble is clicked and pops: mark everything as read here." },
    ...COMMON_PROPS,
  ],
  usage: `<UnreadBadgePop count={unread} onPop={markAllRead}>
  <a href="/inbox">Inbox</a>
</UnreadBadgePop>`,
  tryIt: "Read the messages one by one until it pops, or click the bubble.",
}
