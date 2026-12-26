import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'deep-keycap-button',
  name: 'DeepKeycapButton',
  title: 'Deep Keycap Button',
  category: 'cursor-toys',
  goes: ['button'],
  catalogId: 'M0794',
  description:
    'A button that is a tall keycap with real travel. It sinks under your press, bottoms out with a jolt and a flood of light, stays down while you hold it and springs back up. Space, Enter or a hotkey on your real keyboard drive the same travel. A clacky sound is optional.',
  tags: ['button', 'keyboard', 'keycap', 'press', 'tactile'],
  tech: 'dom',
  interaction: ['press', 'hold', 'keys'],
  reducedMotion: 'The key is simply down while pressed and up when released.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'What is printed on the key.' },
    { name: 'color', type: 'string', default: '"#f4f1ea"', description: 'Colour of the cap.' },
    { name: 'legendColor', type: 'string', default: '"#2a2e3b"', description: 'Colour of the printing.' },
    { name: 'glow', type: 'string', default: '"#4de1ff"', description: 'Colour of the light that floods out when the key bottoms out.' },
    { name: 'size', type: 'number', default: '76', range: [40, 110, 2], description: 'Height of the key in px. It is at least this wide too.' },
    { name: 'travel', type: 'number', default: '16', range: [4, 32, 1], description: 'How far it sinks, in px.' },
    { name: 'sound', type: 'boolean', default: 'false', description: 'Play a clack at the bottom and a tick on the way up.' },
    { name: 'volume', type: 'number', default: '0.5', range: [0, 1, 0.05], description: 'Loudness of the sound.' },
    { name: 'hotkey', type: 'string', description: 'A key on the real keyboard that presses this one, such as "g". Ignored while typing in a field.' },
    { name: '...rest', type: 'ButtonHTMLAttributes', description: 'onClick, disabled, type and every other button attribute go to the real button.' },
    ...COMMON_PROPS,
  ],
  usage: `<DeepKeycapButton hotkey="g" glow="#4de1ff" onClick={ship}>
  Go
</DeepKeycapButton>`,
  tryIt: 'Press the keys and hold one down, or press J, K, L or G on your own keyboard.',
  since: '0.4.0',
}
