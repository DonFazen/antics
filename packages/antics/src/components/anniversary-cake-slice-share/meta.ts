import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "anniversary-cake-slice-share",
  name: "AnniversaryCakeSliceShare",
  title: "Share the Cake",
  category: "wins",
  goes: ["card", "page"],
  catalogId: "M0714",
  since: "0.4.0",
  description: "A frosted cake, ready cut. Pull out a slice and drop it on a teammate's avatar: it is gone in two bites, crumbs and all. When the plate is empty a fresh cake lands.",
  tags: ["anniversary", "cake", "share", "avatars", "drag"],
  tech: "canvas",
  interaction: ["drag", "click", "keys"],
  reducedMotion: "Slices move without animation and are eaten at once.",
  maxObjects: 102,
  props: [
    { name: "children", type: "ReactNode", description: "Anything with the guests in it. The cake is served underneath." },
    { name: "guest", type: "string", default: "\"[data-guest]\"", description: "CSS selector for the avatars that can eat." },
    { name: "slices", type: "number", default: "8", description: "Number of slices.", range: [3, 12, 1] },
    { name: "size", type: "number", default: "190", description: "Width of the cake in px.", range: [120, 230, 10] },
    { name: "frosting", type: "string", default: "\"#ff8fb8\"", description: "Frosting colour." },
    { name: "sponge", type: "string", default: "\"#f7cf8b\"", description: "Sponge colour." },
    { name: "cream", type: "string", default: "\"#fff6ec\"", description: "Colour of the filling and the piped cream." },
    { name: "cherry", type: "string", default: "\"#d7263d\"", description: "Colour of the cherries." },
    { name: "onEat", type: "(guest: Element) => void", description: "Called when a guest has finished a slice, with the avatar element." },
    ...COMMON_PROPS,
  ],
  usage: `<AnniversaryCakeSliceShare guest=".avatar">
  <PresenceRow />
</AnniversaryCakeSliceShare>`,
  tryIt: "Drag a slice onto someone. A click on the cake serves the next person.",
}
