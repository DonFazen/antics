import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'jelly-press-button',
  name: 'JellyPressButton',
  title: 'Jelly Press Button',
  category: 'cursor-toys',
  catalogId: 'M0793',
  description:
    'Wrap any real button and it squashes under the press, then wobbles like set jelly on release, leaning away from the spot you pressed. The button still clicks, focuses and works from the keyboard exactly as before.',
  tags: ['button', 'spring', 'squash', 'wobble', 'press'],
  tech: 'dom',
  interaction: ['click', 'press and hold', 'keys'],
  reducedMotion: 'No movement. The button dims slightly while pressed.',
  maxObjects: 1,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Your real button or link.' },
    { name: 'squish', type: 'number', default: '1', description: 'How far it squashes: 0 is rigid, 2 is very soft.' },
    { name: 'wobble', type: 'number', default: '1', description: 'How long it wobbles after release: 0 settles at once, 2 is very wobbly.' },
    ...COMMON_PROPS,
  ],
  usage: `<JellyPressButton>
  <button onClick={save}>Save</button>
</JellyPressButton>`,
  tryIt: 'Click the buttons near their left or right edge, hold one down, or Tab to one and press Space.',
}
