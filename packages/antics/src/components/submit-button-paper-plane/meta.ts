import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "submit-button-paper-plane",
  name: "SubmitButtonPaperPlane",
  title: "Paper Plane Submit",
  category: "wins",
  goes: ["button"],
  catalogId: "M0640",
  since: "0.4.0",
  description: "Press the button and a sheet slides out of it with the label on it, folds itself into a paper plane, loops the loop and flies off through the top corner. Catch it before it is gone and throw it again.",
  tags: ["submit", "paper-plane", "send", "throw", "button"],
  tech: "canvas",
  interaction: ["click", "drag"],
  reducedMotion: "A still paper plane shows for a moment.",
  maxObjects: 5,
  props: [
    { name: "children", type: "ReactNode", description: "Your submit button." },
    { name: "paper", type: "string", default: "\"#ffffff\"", description: "Paper colour." },
    { name: "trail", type: "string", default: "\"#ffd166\"", description: "Colour of the dashed trail." },
    { name: "size", type: "number", default: "62", description: "Length of the plane in px.", range: [36, 100, 2] },
    { name: "speed", type: "number", default: "430", description: "Flight speed in px per second.", range: [200, 900, 10] },
    { name: "loops", type: "number", default: "1", description: "Loops it flies before it leaves.", range: [0, 4, 1] },
    { name: "onGone", type: "() => void", description: "Called when a plane has left the screen." },
    ...COMMON_PROPS,
  ],
  usage: `<SubmitButtonPaperPlane>
  <button type="submit">Send</button>
</SubmitButtonPaperPlane>`,
  tryIt: "Press Send, then catch the plane in the air and throw it.",
}
