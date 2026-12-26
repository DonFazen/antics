import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "avatar-party-hat",
  name: "AvatarPartyHat",
  title: "Avatar Party Hat",
  category: "wins",
  goes: ["bar", "card"],
  catalogId: "M0710",
  since: "0.4.0",
  description: "A striped party hat drops onto the avatar and lands a little crooked. Knock it off or throw it: it tumbles along the bar the avatar sits in, lies there a moment, then hops back on.",
  tags: ["birthday", "avatar", "hat", "throw", "physics"],
  tech: "canvas",
  interaction: ["drag", "click", "keys"],
  reducedMotion: "The hat is simply on. Dragged off, it goes straight back.",
  maxObjects: 79,
  props: [
    { name: "children", type: "ReactNode", description: "The avatar that wears the hat." },
    { name: "scale", type: "number", default: "1", description: "Hat height compared with the avatar.", range: [0.6, 1.5, 0.1] },
    { name: "color", type: "string", default: "\"#7c5cff\"", description: "Hat colour." },
    { name: "stripe", type: "string", default: "\"#ffd166\"", description: "Stripe colour." },
    { name: "pompom", type: "string", default: "\"#ff5d8f\"", description: "Colour of the pompom." },
    { name: "tilt", type: "number", default: "14", description: "How crooked it sits, in degrees.", range: [-30, 30, 1] },
    { name: "wait", type: "number", default: "1", description: "Seconds it lies around before it hops back on.", range: [0.2, 5, 0.2] },
    { name: "onHat", type: "(on: boolean) => void", description: "Called when the hat comes off and when it is back on." },
    ...COMMON_PROPS,
  ],
  usage: `<AvatarPartyHat active={isBirthday}>
  <Avatar user={user} />
</AvatarPartyHat>`,
  tryIt: "Click the hat to flip it off, or grab it and throw it across the bar.",
}
