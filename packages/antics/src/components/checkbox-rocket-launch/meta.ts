import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "checkbox-rocket-launch",
  name: "CheckboxRocketLaunch",
  title: "Checkbox Liftoff",
  category: "wins",
  goes: ["card", "input"],
  catalogId: "M0626",
  since: "0.4.0",
  description: "Tick a checkbox and a rocket blasts off from it, up past the list, and bursts into a firework. Catch it on the way and throw it somewhere else, or knock it off course with the cursor.",
  tags: ["checkbox", "rocket", "firework", "throw", "celebration"],
  tech: "canvas",
  interaction: ["click", "drag", "hover"],
  reducedMotion: "The rocket stands still on the box for a moment, then goes.",
  maxObjects: 325,
  props: [
    { name: "children", type: "ReactNode", description: "Anything with checkboxes in it." },
    { name: "size", type: "number", default: "54", description: "Rocket height in px.", range: [30, 90, 2] },
    { name: "color", type: "string", default: "\"#f4f6fb\"", description: "Body colour." },
    { name: "accent", type: "string", default: "\"#ff4d5e\"", description: "Colour of the nose, fins and window ring." },
    { name: "flame", type: "string", default: "\"#ffb020\"", description: "Flame colour." },
    { name: "sparkColors", type: "string[]", default: "[\"#ffd166\",\"#ff5d8f\",\"#4cc9f0\",\"#80ed99\",\"#ffffff\"]", description: "Colours of the firework at the end." },
    { name: "speed", type: "number", default: "1", description: "Flight speed. 1 is normal.", range: [0.4, 2, 0.1] },
    { name: "onBurst", type: "() => void", description: "Called when a rocket bursts." },
    ...COMMON_PROPS,
  ],
  usage: `<CheckboxRocketLaunch>
  <TodoList />
</CheckboxRocketLaunch>`,
  tryIt: "Tick a box, then grab the rocket while it climbs and throw it.",
}
