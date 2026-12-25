import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'offline-morse-key',
  name: 'OfflineMorseKey',
  title: 'Morse Retry Key',
  category: 'downtime',
  catalogId: 'M0384',
  description:
    'The Retry button of your offline notice is a telegraph key. Tap for a dot, hold for a dash, pause and the paper tape above it decodes the letter; every press also asks for a rate-limited connection check. When the network returns the tape prints CONNECTED and rolls up.',
  tags: ['offline', 'retry', 'morse', 'telegraph', 'reconnect'],
  tech: 'dom',
  interaction: ['tap', 'hold', 'keys'],
  reducedMotion: 'Marks appear on the tape without sliding, and the tape closes at once on reconnect.',
  maxObjects: 18,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The offline message. It sits next to the key and is never covered.' },
    { name: 'online', type: 'boolean', description: 'Connection state. Leave it out to follow the browser online and offline events.' },
    { name: 'onCheck', type: '() => void', description: 'Run your connection check here. Called on a key press, at most once per `checkEvery`.' },
    { name: 'checkEvery', type: 'number', default: '2000', description: 'Minimum gap between two `onCheck` calls, in ms.' },
    { name: 'label', type: 'ReactNode', default: '"Retry"', description: 'Text of the key, which is the real retry button.' },
    { name: 'hint', type: 'string', default: '"tap ·  hold –"', description: 'Small hint printed at the start of the tape.' },
    { name: 'paper', type: 'string', default: '"#f1e8d4"', description: 'Tape colour.' },
    { name: 'ink', type: 'string', default: '"#2b2620"', description: 'Colour of the dots, dashes, letters and key label.' },
    { name: 'accent', type: 'string', default: '"#e0b25a"', description: 'Key colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<OfflineMorseKey onCheck={pingServer}>
  You are offline. Changes are kept on this device.
</OfflineMorseKey>`,
  tryIt: 'Tap Retry for a dot and hold it for a dash (Space works too), then pause to see the letter. Try SOS: three taps, three holds, three taps. The other button simulates the network coming back.',
  since: '0.2.0',
}
