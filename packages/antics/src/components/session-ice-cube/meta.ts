import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'session-ice-cube',
  name: 'SessionIceCube',
  title: 'Session Ice Cube',
  category: 'downtime',
  goes: ['bar', 'card'],
  catalogId: 'M0424',
  description:
    'An ice cube with a key frozen inside stands on your header and melts at the real speed of the session, dripping over the edge. Flick it and it skids along the bar. Tap it and frost shoots across and freezes it solid again, which is your keep-alive call. Once melted, a sign-in button stands over the puddle.',
  tags: ['session', 'timeout', 'ice', 'melt', 'keep alive', 'slide'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'throw', 'keys'],
  reducedMotion: 'The cube still shrinks with the session, without drips or skidding. Tapping still refreezes it.',
  maxObjects: 120,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The header or card the cube stands on. Leave about 80 px free above it.' },
    { name: 'seconds', type: 'number', default: '300', range: [5, 1800, 5], description: 'Seconds until the session ends. The cube melts over exactly this long.' },
    { name: 'resetKey', type: 'string | number', description: 'Change it to start a fresh cube, for example after signing in again.' },
    { name: 'onKeepAlive', type: '() => void', description: 'Called when the cube is tapped. Make your keep-alive call here.' },
    { name: 'onExpire', type: '() => void', description: 'Called when it has melted completely.' },
    { name: 'onSignIn', type: '() => void', description: 'Called by the button that appears over the puddle.' },
    { name: 'signInLabel', type: 'string', default: '"Sign in again"', description: 'Text of that button.' },
    { name: 'size', type: 'number', default: '58', range: [36, 90, 2], description: 'Cube size in px.' },
    { name: 'color', type: 'string', default: '"#a9e2ff"', description: 'Ice colour.' },
    { name: 'keyColor', type: 'string', default: '"#ffc83d"', description: 'Colour of the key frozen inside.' },
    ...COMMON_PROPS,
  ],
  usage: `<SessionIceCube seconds={300} onKeepAlive={refreshSession} onSignIn={goToSignIn}>
  <Header />
</SessionIceCube>`,
  tryIt: 'Flick the ice cube along the bar, or tap it to freeze it again. Leave it alone and it melts away in 25 seconds.',
  since: '0.4.0',
}
