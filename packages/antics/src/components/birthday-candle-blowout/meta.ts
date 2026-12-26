import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: "birthday-candle-blowout",
  name: "BirthdayCandleBlowout",
  title: "Blow Out the Candles",
  category: "wins",
  goes: ["card"],
  catalogId: "M0711",
  since: "0.4.0",
  description: "Birthday candles stand in icing along the top edge of your card. Whip the cursor or a finger across them and the flames lean over and go out, leaving wisps of smoke. When the last one dies a wish of stars goes up.",
  tags: ["birthday", "candles", "smoke", "swipe", "celebration"],
  tech: "canvas",
  interaction: ["swipe", "click", "keys"],
  reducedMotion: "Still flames. They go out without smoke or stars.",
  maxObjects: 275,
  props: [
    { name: "children", type: "ReactNode", description: "The card the candles stand on." },
    { name: "candles", type: "number", default: "7", description: "Number of candles.", range: [1, 15, 1] },
    { name: "height", type: "number", default: "46", description: "Candle height in px.", range: [24, 80, 2] },
    { name: "colors", type: "string[]", default: "[\"#ff5d8f\",\"#4cc9f0\",\"#ffd166\",\"#80ed99\",\"#b794f6\"]", description: "Candle and star colours, repeated in turn." },
    { name: "flame", type: "string", default: "\"#ff9f1c\"", description: "Flame colour." },
    { name: "icing", type: "string", default: "\"#fff1f5\"", description: "Colour of the icing along the top edge." },
    { name: "relight", type: "number", default: "5", description: "Seconds before the candles light themselves again. 0 leaves them out until `resetKey` changes.", range: [0, 15, 1] },
    { name: "resetKey", type: "string | number", description: "Change it to light every candle now." },
    { name: "onWish", type: "() => void", description: "Called when the last candle goes out." },
    ...COMMON_PROPS,
  ],
  usage: `<BirthdayCandleBlowout candles={7} onWish={saveWish}>
  <ProfileCard />
</BirthdayCandleBlowout>`,
  tryIt: "Swipe quickly across the flames. A click snuffs one, and they light again after a few seconds.",
}
