import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'reconnect-countdown-yoyo',
  name: 'ReconnectCountdownYoyo',
  title: 'Countdown Yo-yo',
  category: 'downtime',
  goes: ['bar', 'card'],
  catalogId: 'M0388',
  description:
    'The retry countdown is printed on a yo-yo hanging from your reconnecting banner. Swing it, throw it, or tap it and it spins up its string and back. Pull it down past the end and let go: it zips up, bumps the banner and retries at once. When the connection returns it winds itself in.',
  tags: ['offline', 'yo-yo', 'countdown', 'retry', 'pendulum', 'physics'],
  tech: 'canvas',
  interaction: ['drag', 'throw', 'click', 'keys'],
  reducedMotion: 'The yo-yo hangs still with the live number on it. Enter retries now.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The reconnecting banner. Keep your own Retry button in it.' },
    { name: 'seconds', type: 'number', default: '20', range: [3, 120, 1], description: 'Seconds between automatic retries.' },
    { name: 'onRetry', type: '() => void', description: 'Called when the countdown ends or the yo-yo is pulled down and let go.' },
    { name: 'online', type: 'boolean', default: 'false', description: 'Set it when the connection is back: the yo-yo winds itself up.' },
    { name: 'size', type: 'number', default: '32', range: [20, 44, 1], description: 'Radius of the yo-yo in px.' },
    { name: 'length', type: 'number', default: '130', range: [70, 160, 5], description: 'String length in px.' },
    { name: 'color', type: 'string', default: '"#ff4f6d"', description: 'Yo-yo colour.' },
    { name: 'faceColor', type: 'string', default: '"#fff4d6"', description: 'Colour of the face and rim stripes.' },
    { name: 'stringColor', type: 'string', default: '"#f2ead8"', description: 'String colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<ReconnectCountdownYoyo seconds={20} online={isOnline} onRetry={reconnect}>
  <ReconnectingBanner />
</ReconnectCountdownYoyo>`,
  tryIt: 'Pull the yo-yo down as far as it goes and let go to retry now. Or just throw it around.',
  since: '0.4.0',
}
