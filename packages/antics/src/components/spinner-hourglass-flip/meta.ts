import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'spinner-hourglass-flip',
  name: 'SpinnerHourglassFlip',
  title: 'Flip Hourglass',
  category: 'waiting',
  goes: ['card'],
  catalogId: 'M0506',
  description:
    'An hourglass with real falling sand as a loading spinner. Click to flip it, or grab it and turn it any way you like: the sand tumbles, piles up and pours whichever way is down, and a hard flick sends it spinning. When the wait ends the glass vanishes and the sand bursts out over your content.',
  tags: ['spinner', 'hourglass', 'sand', 'flip', 'physics'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'flick', 'keys'],
  reducedMotion: 'A still hourglass. A click turns it over at once.',
  maxObjects: 600,
  props: [
    { name: 'done', type: 'boolean', description: 'The wait is over: `children` show in the same render, and the ending plays over them without blocking anything.' },
    { name: 'children', type: 'ReactNode', description: 'What to show once the wait is over.' },
    { name: 'size', type: 'number', default: '170', range: [90, 240, 5], description: 'Height in px.' },
    { name: 'sandColors', type: 'string[]', default: '["#ffd166","#ff9f5a","#ff6f91"]', description: 'Colours of the sand, in layers.' },
    { name: 'frameColor', type: 'string', default: '"#b87a45"', description: 'Colour of the wooden ends.' },
    { name: 'fill', type: 'number', default: '0.62', range: [0.2, 0.9, 0.02], description: 'How full one bulb is, 0.2 to 0.9.' },
    { name: 'seconds', type: 'number', default: '9', range: [3, 30, 1], description: 'How long the sand takes to run through before the glass turns itself over.' },
    { name: 'label', type: 'string', default: '"Loading"', description: 'Accessible name of the progressbar.' },
    ...COMMON_PROPS,
  ],
  usage: `<SpinnerHourglassFlip done={!isLoading}>
  <Results />
</SpinnerHourglassFlip>`,
  tryIt: 'Click the hourglass to flip it, or grab one end and spin it.',
  since: '0.4.0',
}
