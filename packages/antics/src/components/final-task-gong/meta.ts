import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "final-task-gong",
  name: "FinalTaskGong",
  title: "Final Task Gong",
  category: "wins",
  goes: ["card"],
  catalogId: "M0633",
  since: "0.4.0",
  description: "A gong on a lacquered stand rises from behind your card when the last task is done and a mallet gives it one big strike. Hit it again as often as you like: shock waves roll out and the card trembles.",
  tags: ["tasks-done", "gong", "strike", "shake", "celebration"],
  tech: "canvas",
  interaction: ["click", "keys"],
  reducedMotion: "The gong stands still. Strikes make no waves or shaking.",
  maxObjects: 62,
  props: [
    { name: "children", type: "ReactNode", description: "The card or list the gong stands on." },
    { name: "done", type: "boolean", default: "false", description: "Set it to true when the last task is done: the gong comes up and is struck." },
    { name: "size", type: "number", default: "150", description: "Height of the gong stand in px.", range: [90, 190, 10] },
    { name: "color", type: "string", default: "\"#e8b04a\"", description: "Gong colour." },
    { name: "stand", type: "string", default: "\"#a83232\"", description: "Colour of the wooden stand." },
    { name: "wave", type: "string", default: "\"#ffd98a\"", description: "Colour of the shock waves." },
    { name: "shake", type: "number", default: "0.6", description: "How hard the card shakes, 0 to 1.", range: [0, 1, 0.1] },
    { name: "sound", type: "boolean", default: "false", description: "Play a soft gong sound." },
    { name: "onStrike", type: "() => void", description: "Called on every strike." },
    ...COMMON_PROPS,
  ],
  usage: `<FinalTaskGong done={tasks.every((t) => t.done)}>
  <TaskList />
</FinalTaskGong>`,
  tryIt: "Tick the last task, then keep hitting the gong.",
}
