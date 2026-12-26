import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "first-sale-bell-ring",
  name: "FirstSaleBellRing",
  title: "First Sale Bell",
  category: "wins",
  goes: ["card"],
  catalogId: "M0653",
  since: "0.4.0",
  description: "A brass shop bell hangs from an iron bracket on the corner of your card. The first sale rings it with all its might and throws gold stars. You can swing the bell or tug its cord yourself, and later sales just make it twitch.",
  tags: ["first-sale", "bell", "pendulum", "ring", "celebration"],
  tech: "canvas",
  interaction: ["drag", "click", "keys"],
  reducedMotion: "The bell hangs still.",
  maxObjects: 68,
  props: [
    { name: "children", type: "ReactNode", description: "The card the bell is mounted on." },
    { name: "sales", type: "number", default: "0", description: "Number of sales so far. Going from 0 to 1 rings the bell; later sales only make it twitch." },
    { name: "size", type: "number", default: "84", description: "Bell size in px.", range: [50, 120, 2] },
    { name: "color", type: "string", default: "\"#f2b632\"", description: "Bell colour." },
    { name: "bracket", type: "string", default: "\"#8b95a8\"", description: "Colour of the iron bracket." },
    { name: "cord", type: "string", default: "\"#e5484d\"", description: "Colour of the pull cord." },
    { name: "stars", type: "number", default: "34", description: "Gold stars thrown out by the first sale.", range: [0, 60, 2] },
    { name: "side", type: "'left' | 'right'", default: "'right'", description: "Which corner it is mounted on." },
    { name: "sound", type: "boolean", default: "false", description: "Play a soft chime." },
    { name: "onRing", type: "(strength: number) => void", description: "Called each time the clapper strikes, with the strength from 0 to 1." },
    ...COMMON_PROPS,
  ],
  usage: `<FirstSaleBellRing sales={orders.length}>
  <RevenueCard />
</FirstSaleBellRing>`,
  tryIt: "Press First sale, then grab the bell or its cord and swing it.",
}
