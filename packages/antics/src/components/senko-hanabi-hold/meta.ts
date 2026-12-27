import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'senko-hanabi-hold',
  name: 'SenkoHanabiHold',
  title: 'Senko Hanabi',
  category: 'asian-festivals',
  goes: ['button', 'bar', 'card'],
  catalogId: 'M0084',
  description:
    'A twisted-paper hand sparkler hangs under a button. It lights once by itself, and again whenever you touch the tip: a molten bead swells, crackles into branching stars, softens into falling threads and finally drops. Swing it gently by the tip; shake it hard and the bead falls early.',
  tags: ['summer-festival', 'sparkler', 'fireworks', 'sparks', 'calm'],
  tech: 'canvas',
  interaction: ['hover', 'drag', 'click'],
  reducedMotion: 'Shows one still burst of sparks while you hover or hold it.',
  season: { from: '07-01', to: '08-31', label: 'Summer festivals' },
  maxObjects: 291,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The button it hangs from. Clicking it lights the sparkler too.' },
    { name: 'color', type: 'string', default: '"#ffb03a"', description: 'Colour of the sparks.' },
    { name: 'paperColors', type: 'string[]', default: '["#e8467c","#f7d154","#5b6fd8"]', description: 'Colours twisted into the paper.' },
    { name: 'duration', type: 'number', default: '12', description: 'Seconds it burns.', range: [4, 30, 1] },
    { name: 'reach', type: 'number', default: '74', description: 'How far the sparks reach, in px.', range: [30, 110, 2] },
    { name: 'length', type: 'number', default: '120', description: 'Length of the paper strand, in px.', range: [60, 150, 5] },
    { name: 'delicate', type: 'number', default: '0.4', description: 'How easily a shake drops the bead: 0 never, 1 very easily.', range: [0, 1, 0.05] },
    { name: 'autoLight', type: 'boolean', default: 'true', description: 'Light itself once when it first comes into view.' },
    { name: 'onEnd', type: '(finished: boolean) => void', description: 'Called when it goes out: true if it burned to the end.' },
    ...COMMON_PROPS,
  ],
  usage: `<SenkoHanabiHold>
  <button>Light one last sparkler</button>
</SenkoHanabiHold>`,
  tryIt: 'Touch the tip to light it, then swing it gently.',
  since: '0.4.0',
}
