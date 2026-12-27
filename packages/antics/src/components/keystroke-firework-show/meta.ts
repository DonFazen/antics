import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'keystroke-firework-show',
  name: 'KeystrokeFireworkShow',
  title: 'Keystroke Firework Show',
  category: 'holidays',
  goes: ['input'],
  catalogId: 'M0215',
  since: '0.4.0',
  description:
    'A row of little mortars stands on your text field. Every key you press fires a shell that bursts into the letter you typed; type faster for bigger bursts, and press Enter for the finale. Typing itself is untouched, and password fields never show letters.',
  tags: ['fireworks', 'typing', 'letters', 'celebration', 'new year'],
  tech: 'canvas',
  interaction: ['type', 'keys', 'click'],
  reducedMotion: 'Nothing flies. Each key shows a still burst for a moment.',
  season: { from: '12-30', to: '01-02', label: 'New Year fireworks' },
  maxObjects: 740,
  props: [
    { name: 'children', type: 'ReactNode', description: 'An input, a textarea, or a box with one inside.' },
    { name: 'colors', type: 'string[]', default: '["#ff5d73","#ffd166","#5ce1e6","#b388ff","#7ee081"]', description: 'Burst colours.' },
    { name: 'letters', type: 'boolean', default: 'true', description: 'Burst into the shape of the letter just typed. Password fields never do.' },
    { name: 'height', type: 'number', default: '210', range: [110, 300, 10], description: 'How high the show reaches above the field, in px.' },
    { name: 'burstSize', type: 'number', default: '1', range: [0.6, 1.5, 0.1], description: 'Size of the bursts.' },
    { name: 'finale', type: 'number', default: '14', range: [0, 30, 1], description: 'Shells in the finale that Enter sets off.' },
    { name: 'tubes', type: 'number', default: '5', range: [1, 12, 1], description: 'Mortar tubes standing on the top edge.' },
    { name: 'tubeColor', type: 'string', default: '"#c0392b"', description: 'Tube colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<KeystrokeFireworkShow>
  <input placeholder="Say something nice" />
</KeystrokeFireworkShow>`,
  tryIt: 'Type your name in the box, then press Enter. You can click the mortars too.',
}
