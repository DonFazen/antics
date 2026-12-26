import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "gift-box-ribbon-pull",
  name: "GiftBoxRibbonPull",
  title: "Pull the Ribbon",
  category: "wins",
  goes: ["card", "page"],
  catalogId: "M0734",
  since: "0.4.0",
  description: "A wrapped present with a big bow. Pull the loose end of the ribbon: the loops slip undone, the lid flies off, confetti bursts out and whatever you put inside rises out of the box.",
  tags: ["gift", "reward", "ribbon", "unwrap", "reveal"],
  tech: "canvas",
  interaction: ["drag", "keys"],
  reducedMotion: "The box opens at once, without flying parts.",
  maxObjects: 84,
  props: [
    { name: "children", type: "ReactNode", description: "What is inside. It rises out of the box when it opens." },
    { name: "size", type: "number", default: "190", description: "Width of the box in px.", range: [120, 240, 10] },
    { name: "color", type: "string", default: "\"#5b4bdb\"", description: "Wrapping paper colour." },
    { name: "ribbon", type: "string", default: "\"#ffcf56\"", description: "Ribbon colour." },
    { name: "pattern", type: "'dots' | 'stripes' | 'plain'", default: "'dots'", description: "Pattern printed on the paper." },
    { name: "confetti", type: "number", default: "60", description: "Confetti thrown out when it opens.", range: [0, 150, 10] },
    { name: "resetKey", type: "string | number", description: "Change it to wrap the box again." },
    { name: "onOpen", type: "() => void", description: "Called when the lid pops off." },
    ...COMMON_PROPS,
  ],
  usage: `<GiftBoxRibbonPull onOpen={claim}>
  <strong>3 months free</strong>
</GiftBoxRibbonPull>`,
  tryIt: "Grab the loose end of the ribbon and pull it away from the box.",
}
