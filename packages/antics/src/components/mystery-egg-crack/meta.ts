import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "mystery-egg-crack",
  name: "MysteryEggCrack",
  title: "Cracking Egg",
  category: "wins",
  goes: ["card", "page"],
  catalogId: "M0736",
  since: "0.4.0",
  description: "A speckled egg that rocks when you brush it. Every tap, or every action your app counts, cracks it further and lets out more light, until the shell bursts and what you put inside pops up.",
  tags: ["egg", "reward", "unlock", "hatch", "reveal"],
  tech: "canvas",
  interaction: ["tap", "hover", "keys"],
  reducedMotion: "The cracks appear without shaking and the open egg is shown at once.",
  maxObjects: 70,
  props: [
    { name: "children", type: "ReactNode", description: "What hatches out of the egg." },
    { name: "cracks", type: "number", default: "0", description: "Cracks made by your app, for example tasks done. Taps add to it.", range: [0, 10, 1] },
    { name: "steps", type: "number", default: "5", description: "Cracks needed to hatch.", range: [1, 10, 1] },
    { name: "tap", type: "boolean", default: "true", description: "Let taps crack the egg too." },
    { name: "size", type: "number", default: "190", description: "Height of the egg in px.", range: [110, 230, 10] },
    { name: "color", type: "string", default: "\"#bfe3e0\"", description: "Shell colour." },
    { name: "speckle", type: "string", default: "\"#5b8f97\"", description: "Colour of the speckles." },
    { name: "glow", type: "string", default: "\"#ffc53d\"", description: "Light that shows through the cracks." },
    { name: "resetKey", type: "string | number", description: "Change it for a new egg." },
    { name: "onHatch", type: "() => void", description: "Called when the egg opens." },
    ...COMMON_PROPS,
  ],
  usage: `<MysteryEggCrack cracks={tasksDone} steps={5}>
  <strong>Dark mode unlocked</strong>
</MysteryEggCrack>`,
  tryIt: "Tap the egg five times.",
}
