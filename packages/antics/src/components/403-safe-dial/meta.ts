import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: '403-safe-dial',
  name: 'SafeDial403',
  title: '403 Safe Dial',
  category: 'downtime',
  catalogId: 'M0427',
  description:
    'A combination dial beside your forbidden message. Drag it or use the arrow keys and it clicks from number to number; signal bars rise near a hidden number, and reversing on the peak sets a pin. Three pins slide out a slip saying access is a permissions matter, while the real request-access button stays next to the dial throughout.',
  tags: ['403', 'forbidden', 'dial', 'combination', 'access'],
  tech: 'svg',
  interaction: ['drag', 'keys'],
  reducedMotion: 'The dial jumps from number to number with no spring, and the slip appears without sliding.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The forbidden message and the request-access or switch-account action. Always visible next to the dial.' },
    { name: 'granted', type: 'boolean', default: 'false', description: 'Access was granted: the lamps turn green and the dial spins itself open.' },
    { name: 'note', type: 'ReactNode', description: 'The slip that slides out once all three pins are set. It should say access is a permissions matter.' },
    { name: 'hint', type: 'string', default: '"Turn the dial. When the bars peak, turn back the other way."', description: 'Line shown until the pins are set.' },
    { name: 'resetLabel', type: 'string', default: '"Scramble the lock"', description: 'Text of the button on the slip that sets a new combination.' },
    { name: 'size', type: 'number', default: '116', description: 'Dial diameter in px.' },
    { name: 'color', type: 'string', default: '"#222938"', description: 'Dial body colour.' },
    { name: 'ink', type: 'string', default: '"#e8ecf3"', description: 'Colour of ticks, numbers and unlit lamps. Go dark on light pages.' },
    { name: 'accent', type: 'string', default: '"#ffc857"', description: 'Colour of lit lamps, signal bars and the pointer when it is on a pin.' },
    ...COMMON_PROPS,
  ],
  usage: `<SafeDial403 granted={hasAccess}>
  <h2>You do not have access to Billing</h2>
  <button onClick={requestAccess}>Request access</button>
</SafeDial403>`,
  tryIt: 'Drag the dial round (or focus it and hold an arrow key) until all six bars light up, then turn back the other way to set a pin. Set three. The second button simulates access being granted.',
  since: '0.2.0',
}
