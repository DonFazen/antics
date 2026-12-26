import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'offline-cable-plug',
  name: 'OfflineCablePlug',
  title: 'Loose Cable Plug',
  category: 'downtime',
  goes: ['bar', 'card'],
  catalogId: 'M0377',
  description:
    'A heavy cable dangles from your offline banner. Swing the plug about and push it into the socket: while the network is down it gets spat out with a shower of sparks, and each push counts as a retry. When the connection returns the plug dives in by itself and the light turns green.',
  tags: ['offline', 'cable', 'plug', 'rope', 'drag', 'retry'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'keys'],
  reducedMotion: 'The cable hangs still. Enter on the plug still retries, and it shows plugged in once online.',
  maxObjects: 56,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The offline banner the cable hangs from. Keep your own Retry button in it.' },
    { name: 'online', type: 'boolean', default: 'false', description: 'Set it when the connection is back: the plug flies in and stays in.' },
    { name: 'onRetry', type: '() => void', description: 'Called when the plug is pushed in while offline.' },
    { name: 'hold', type: 'number', default: '700', range: [200, 3000, 100], description: 'Milliseconds the plug stays in before it is spat out while offline.' },
    { name: 'height', type: 'number', default: '200', range: [140, 260, 10], description: 'Room under the banner for the cable, in px.' },
    { name: 'color', type: 'string', default: '"#ff9f1c"', description: 'Cable and plug colour.' },
    { name: 'socketColor', type: 'string', default: '"#e8ecf3"', description: 'Colour of the socket block.' },
    { name: 'sparks', type: 'number', default: '18', range: [0, 40, 1], description: 'How many sparks fly when it pops out.' },
    { name: 'sparkColor', type: 'string', default: '"#ffe45e"', description: 'Spark colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<OfflineCablePlug online={isOnline} onRetry={checkConnection}>
  <OfflineBanner />
</OfflineCablePlug>`,
  tryIt: 'Grab the plug and push it into the socket. Then press "Bring the network back" and watch it plug itself in.',
  since: '0.4.0',
}
