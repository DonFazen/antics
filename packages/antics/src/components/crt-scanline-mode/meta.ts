import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'crt-scanline-mode',
  name: 'CrtScanlineMode',
  title: 'CRT Scanline Mode',
  category: 'easter-eggs',
  catalogId: 'M0914',
  description:
    'Typing a secret word turns whatever you wrap into an old tube screen: scanlines, an aperture mask, glass glare, colour fringing on the text and a slow rolling band. Press DEGAUSS to make the picture swim; Escape powers it down to a line and a dot, and the page comes back untouched.',
  tags: ['retro', 'crt', 'scanlines', 'typed word', 'display mode'],
  tech: 'dom',
  interaction: ['type', 'click', 'keys'],
  reducedMotion: 'Static scanlines that fade in and out; no power-on collapse, no rolling band, and degauss becomes one slow colour shift.',
  maxObjects: 5,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The area that becomes the screen. It stays fully usable.' },
    { name: 'open', type: 'boolean', description: 'Switch the mode on without the secret word, for a toggle or a demo button.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The mode switched itself (word typed, Escape, the OFF button).' },
    { name: 'word', type: 'string', default: '"crt"', description: 'Secret word to type outside any text field. Typing it again switches off.' },
    { name: 'color', type: 'string', default: '"#a8e6ff"', description: 'Phosphor glow colour.' },
    { name: 'lineSize', type: 'number', default: '3', description: 'Height of one scanline pair, in px.' },
    { name: 'strength', type: 'number', default: '0.6', description: 'How heavy the effect is, 0 to 1.' },
    { name: 'radius', type: 'number', default: '12', description: 'Corner radius of the glass, in px. Match the wrapped element.' },
    { name: 'controls', type: 'boolean', default: 'true', description: 'Show the small DEGAUSS and OFF buttons in the corner.' },
    ...COMMON_PROPS,
  ],
  usage: `<CrtScanlineMode word="crt">
  <Dashboard />
</CrtScanlineMode>`,
  tryIt: 'Type "crt" (or press the "Switch on" button), then press DEGAUSS in the corner of the screen. Escape, OFF or typing "crt" again powers it down.',
}
