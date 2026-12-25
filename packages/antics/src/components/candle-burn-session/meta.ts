import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'candle-burn-session',
  name: 'CandleBurnSession',
  title: 'Candle Burn Session',
  category: 'seasons',
  catalogId: 'M0361',
  description:
    'A candle stands on the corner of an input or card for late-night sessions. Its flame flickers and leans with the draught of your cursor, the wax burns down as the session goes on and drips over the edge. Swipe past quickly to blow it out, then click the wick to light it again.',
  tags: ['night', 'candle', 'flame', 'late', 'cozy', 'ambient'],
  tech: 'canvas',
  interaction: ['swipe', 'click', 'hover'],
  reducedMotion: 'A still flame with no flicker, lean, smoke or burning down. Swiping and clicking still put it out and light it, instantly.',
  maxObjects: 10,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The input or card the candle stands on.' },
    { name: 'side', type: '"left" | "right"', default: '"right"', description: 'Which top corner it stands near.' },
    { name: 'minutes', type: 'number', default: '30', description: 'Minutes of burning until it is down to a stub.' },
    { name: 'height', type: 'number', default: '36', description: 'Height of a fresh candle, in px.' },
    { name: 'wax', type: 'string', default: '"#f1e7d2"', description: 'Wax colour. Use something deeper on light pages.' },
    { name: 'flame', type: 'string', default: '"#ffb347"', description: 'Flame and glow colour, any opaque CSS colour.' },
    { name: 'blow', type: 'number', default: '800', description: 'Cursor speed, in px/s, that blows it out when passing close.' },
    { name: 'defaultLit', type: 'boolean', default: 'true', description: 'Start lit.' },
    { name: 'onLitChange', type: '(lit: boolean) => void', description: 'Called when it is blown out or relit.' },
    ...COMMON_PROPS,
  ],
  usage: `<CandleBurnSession active={isLateNight} minutes={45}>
  <PromptBox />
</CandleBurnSession>`,
  tryIt: 'Swipe the cursor quickly past the flame to blow it out, then click the wick to relight it. Move slowly nearby and the flame leans.',
  since: '0.2.0',
}
