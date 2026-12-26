import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "streak-flame-grow",
  name: "StreakFlameGrow",
  title: "Growing Streak Flame",
  category: "wins",
  goes: ["text", "card"],
  catalogId: "M0667",
  since: "0.4.0",
  description: "A flame beside your streak count that gets taller every day and throws a shower of sparks at milestones. It leans away from the cursor; fan it or tap it and it roars up.",
  tags: ["streak", "flame", "sparks", "growth", "hover"],
  tech: "canvas",
  interaction: ["hover", "click", "keys"],
  reducedMotion: "A still flame of the right height.",
  maxObjects: 137,
  props: [
    { name: "children", type: "ReactNode", description: "Shown next to the flame, for example the day count." },
    { name: "days", type: "number", default: "1", description: "Length of the streak. The flame grows with it." },
    { name: "full", type: "number", default: "30", description: "Streak length at which the flame is full size.", range: [5, 100, 5] },
    { name: "milestone", type: "number", default: "7", description: "A shower of sparks goes up every this many days.", range: [1, 30, 1] },
    { name: "size", type: "number", default: "190", description: "Height of the full-grown flame in px.", range: [60, 220, 10] },
    { name: "colors", type: "string[]", default: "[\"#ff4d1c\",\"#ff9d1c\",\"#ffe36b\"]", description: "Outer, middle and inner colour of the flame." },
    { name: "flicker", type: "number", default: "1", description: "How lively it flickers.", range: [0.3, 2, 0.1] },
    ...COMMON_PROPS,
  ],
  usage: `<StreakFlameGrow days={streak}>
  <strong>{streak} days</strong>
</StreakFlameGrow>`,
  tryIt: "Tap the flame or wave the cursor through it. Day 14 is a milestone.",
}
