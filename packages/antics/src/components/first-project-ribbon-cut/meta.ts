import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "first-project-ribbon-cut",
  name: "FirstProjectRibbonCut",
  title: "First Project Ribbon",
  category: "wins",
  goes: ["card"],
  catalogId: "M0647",
  since: "0.4.0",
  description: "A satin ribbon with a bow is tied across your card and a pair of scissors waits on it. Swipe or click through the ribbon and it is cut right through: both halves whip apart, swing from the edges and fall away.",
  tags: ["first-project", "ribbon", "scissors", "cloth", "celebration"],
  tech: "canvas",
  interaction: ["swipe", "click", "keys"],
  reducedMotion: "The ribbon hangs still and is gone as soon as it is cut.",
  maxObjects: 133,
  props: [
    { name: "children", type: "ReactNode", description: "The card the ribbon is tied across." },
    { name: "color", type: "string", default: "\"#e11d48\"", description: "Ribbon colour." },
    { name: "trim", type: "string", default: "\"#ffd166\"", description: "Colour of the edge lines, the knot and the scissor handles." },
    { name: "thickness", type: "number", default: "34", description: "Ribbon width in px.", range: [18, 56, 2] },
    { name: "position", type: "number", default: "0.55", description: "Where it crosses the card, from 0 (top) to 1 (bottom).", range: [0.2, 0.8, 0.05] },
    { name: "scraps", type: "number", default: "40", description: "Scraps of ribbon thrown up by the cut.", range: [0, 100, 5] },
    { name: "resetKey", type: "string | number", description: "Change it to tie a new ribbon." },
    { name: "onCut", type: "() => void", description: "Called when the ribbon is cut." },
    ...COMMON_PROPS,
  ],
  usage: `<FirstProjectRibbonCut onCut={openProject}>
  <ProjectCard />
</FirstProjectRibbonCut>`,
  tryIt: "Click on the ribbon, or swipe through it with the button held.",
}
