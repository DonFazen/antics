import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "milestone-number-balloons",
  name: "MilestoneNumberBalloons",
  title: "Milestone Digit Balloons",
  category: "wins",
  goes: ["card"],
  catalogId: "M0690",
  since: "0.4.0",
  description: "The digits of your milestone blow up into big foil balloons tied to the card with string. Bat them about, tug them down, and pop them one by one. When they are all gone a new set blows up.",
  tags: ["milestone", "balloons", "foil", "pop", "number"],
  tech: "canvas",
  interaction: ["drag", "click", "hover", "keys"],
  reducedMotion: "The balloons float still. They can still be dragged and popped.",
  maxObjects: 138,
  props: [
    { name: "children", type: "ReactNode", description: "The card the strings are tied to." },
    { name: "value", type: "string", default: "\"1000\"", description: "The number, or up to 8 characters. Change it and new balloons blow up." },
    { name: "size", type: "number", default: "92", description: "Height of a balloon in px.", range: [50, 130, 2] },
    { name: "colors", type: "string[]", default: "[\"#f4b942\",\"#f4b942\",\"#f4b942\"]", description: "Foil colours, repeated in turn." },
    { name: "tether", type: "number", default: "70", description: "String length in px.", range: [30, 140, 5] },
    { name: "refill", type: "boolean", default: "true", description: "Blow up a new set once every balloon has popped." },
    { name: "onPop", type: "(left: number) => void", description: "Called when a balloon pops, with the number still floating." },
    ...COMMON_PROPS,
  ],
  usage: `<MilestoneNumberBalloons value="1000">
  <StatCard />
</MilestoneNumberBalloons>`,
  tryIt: "Click a balloon to pop it, or grab one and let go.",
}
