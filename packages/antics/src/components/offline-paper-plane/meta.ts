import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'offline-paper-plane',
  name: 'OfflinePaperPlane',
  title: 'Offline Paper Plane',
  category: 'downtime',
  catalogId: 'M0376',
  description:
    'While the app is offline, the unsent draft waits as a paper plane on top of your offline banner. Hold to pull the nose up, let go to dive, and ride the updrafts to stay airborne. When the connection returns it flies into the send button and the sky folds away.',
  tags: ['offline', 'game', 'one-button', 'paper plane', 'reconnect'],
  tech: 'canvas',
  interaction: ['hold', 'press', 'keys'],
  reducedMotion: 'A still plane rests on the banner. No game, and reconnecting is instant.',
  maxObjects: 41,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The offline banner or card. It stays fully usable while the game runs.' },
    { name: 'online', type: 'boolean', description: 'Connection state. Leave it out to follow the browser online and offline events.' },
    { name: 'onArrive', type: '() => void', description: 'Called when the plane reaches its target after reconnecting. Retry the request here.' },
    { name: 'height', type: 'number', default: '150', description: 'Height of the sky above the banner, in px.' },
    { name: 'color', type: 'string', default: '"#fff"', description: 'Plane colour.' },
    { name: 'accent', type: 'string', default: '"#5eb0ef"', description: 'Updrafts, score and hint colour.' },
    { name: 'hint', type: 'string', default: '"Hold Space or press to fly"', description: 'Hint text, also the accessible label of the game area.' },
    ...COMMON_PROPS,
  ],
  usage: `<OfflinePaperPlane onArrive={resend}>
  <OfflineBanner>
    <button data-plane-target onClick={resend}>Retry</button>
  </OfflineBanner>
</OfflinePaperPlane>`,
  tryIt: 'Press and hold in the sky (or focus it and hold Space) to climb, let go to dive, and catch the updrafts. The Reconnect button simulates the network coming back.',
}
