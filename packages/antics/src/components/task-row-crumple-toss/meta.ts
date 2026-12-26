import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "task-row-crumple-toss",
  name: "TaskRowCrumpleToss",
  title: "Crumple and Toss",
  category: "wins",
  goes: ["card", "page"],
  catalogId: "M0629",
  since: "0.4.0",
  description: "Tick a task and its row crumples into a paper ball that sails into your counter, which bounces as it lands. Catch the ball in the air and take the shot yourself: a miss bounces off the floor and tries again.",
  tags: ["tasks", "paper", "throw", "physics", "counter"],
  tech: "canvas",
  interaction: ["click", "drag"],
  reducedMotion: "The row goes and the counter goes up, without a flight.",
  maxObjects: 80,
  props: [
    { name: "children", type: "ReactNode", description: "A list with checkboxes in its rows, and the counter the balls go into." },
    { name: "row", type: "string", default: "\"li\"", description: "CSS selector for a row." },
    { name: "counter", type: "string", default: "\"[data-counter]\"", description: "CSS selector for the counter." },
    { name: "size", type: "number", default: "21", description: "Radius of the paper ball in px.", range: [12, 36, 1] },
    { name: "paper", type: "string", default: "\"#fbf3dc\"", description: "Paper colour." },
    { name: "ink", type: "string", default: "\"#2b2f3a\"", description: "Colour of the writing on the paper." },
    { name: "flight", type: "number", default: "0.95", description: "Seconds the throw takes.", range: [0.5, 2, 0.05] },
    { name: "onToss", type: "(row: Element) => void", description: "Called when a row has become a ball: remove the row here." },
    { name: "onLand", type: "() => void", description: "Called when a ball drops into the counter: count it here." },
    ...COMMON_PROPS,
  ],
  usage: `<TaskRowCrumpleToss onToss={removeRow} onLand={addOne}>
  <TaskList />
  <span data-counter>{done}</span>
</TaskRowCrumpleToss>`,
  tryIt: "Tick a task. Next time, catch the ball and throw it at the counter.",
}
