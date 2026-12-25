import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: '404-digit-breakout',
  name: 'DigitBreakout404',
  title: '404 Digit Breakout',
  category: 'downtime',
  catalogId: 'M0407',
  description:
    'The digits 404 are built from bricks under your not-found message. Steer the paddle with the pointer or arrow keys, serve with a click or Space and break every brick to reveal the suggested pages. A missed ball just returns to the paddle, and the home and search links stay above the playfield throughout.',
  tags: ['404', 'not found', 'game', 'bricks', 'paddle'],
  tech: 'canvas',
  interaction: ['move', 'click', 'keys'],
  reducedMotion: 'Still brick digits with the suggested pages shown straight away. No game.',
  maxObjects: 60,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The not-found message and its home and search links. Always shown above the playfield.' },
    { name: 'reveal', type: 'ReactNode', description: 'Suggested pages, revealed in the playfield once the last brick is gone.' },
    { name: 'onClear', type: '() => void', description: 'Called when the last brick breaks.' },
    { name: 'height', type: 'number', default: '190', description: 'Height of the playfield, in px.' },
    { name: 'colors', type: 'string[]', description: 'Brick colours, one per brick row from the top.' },
    { name: 'color', type: 'string', default: '"#e8ecf3"', description: 'Paddle, ball and hint colour. Pass a dark colour on light pages.' },
    { name: 'hint', type: 'string', default: '"Click or press Space to serve. Arrow keys move the paddle."', description: 'Hint drawn before a serve, also the accessible label of the playfield.' },
    { name: 'againLabel', type: 'string', default: '"Play again"', description: 'Text of the button that rebuilds the bricks.' },
    ...COMMON_PROPS,
  ],
  usage: `<DigitBreakout404 reveal={<PopularPages />}>
  <h1>Page not found</h1>
  <a href="/">Go home</a>
</DigitBreakout404>`,
  tryIt: 'Move the pointer over the playfield to steer the paddle and click to serve (or focus it, use the arrow keys and press Space). Clear all the bricks to reveal the suggested pages.',
  since: '0.2.0',
}
