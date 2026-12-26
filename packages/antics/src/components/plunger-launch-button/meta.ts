import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'plunger-launch-button',
  name: 'PlungerLaunchButton',
  title: 'Plunger Launch Button',
  category: 'cursor-toys',
  goes: ['button'],
  catalogId: 'M0796',
  description:
    'Your button stands on a big coil spring with a ball resting on top. Pull it down like a pinball plunger and let go: it snaps up, fires its action and sends the ball flying, higher the further you pull. The ball drops back and bounces to rest on the button. A plain click or key press still works at once.',
  tags: ['button', 'spring', 'plunger', 'pinball', 'launch'],
  tech: 'canvas',
  interaction: ['pull', 'release', 'click', 'keys'],
  reducedMotion: 'The button still follows your pull and fires on release, but the ball stays put.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your real button. It keeps its own click, focus and keyboard behaviour.' },
    { name: 'onLaunch', type: '(power: number) => void', description: 'Fired on release, with how far it was pulled, 0 to 1. The button’s own click fires too.' },
    { name: 'ballColor', type: 'string', default: '"#ff4d5e"', description: 'Colour of the ball.' },
    { name: 'springColor', type: 'string', default: '"#cfd8e8"', description: 'Colour of the spring.' },
    { name: 'baseColor', type: 'string', default: '"#5b6478"', description: 'Colour of the base.' },
    { name: 'spring', type: 'number', default: '74', range: [40, 110, 2], description: 'Length of the spring in px: how far there is to pull.' },
    { name: 'reach', type: 'number', default: '170', range: [40, 240, 10], description: 'How high a full pull sends the ball, in px.' },
    { name: 'ballSize', type: 'number', default: '14', range: [6, 22, 1], description: 'Radius of the ball in px.' },
    ...COMMON_PROPS,
  ],
  usage: `<PlungerLaunchButton onLaunch={(power) => console.log(power)}>
  <button onClick={deploy}>Launch</button>
</PlungerLaunchButton>`,
  tryIt: 'Pull the button down as far as it goes, then let go.',
  since: '0.4.0',
}
