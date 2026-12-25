import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'praise-sticker-slap',
  name: 'PraiseStickerSlap',
  title: 'Praise Sticker',
  category: 'wins',
  catalogId: 'M0719',
  description:
    "A round sticker is slapped onto a corner of a teammate's message or card at a slight angle, and the card gives a little under the press. Hover the sticker and its corner peels up to show who gave it; click it to press it down again.",
  tags: ['kudos', 'team', 'praise', 'sticker', 'peel'],
  tech: 'dom',
  interaction: ['hover', 'click'],
  reducedMotion: 'The sticker appears and disappears at once. Hovering still shows who gave it, without the peel easing.',
  maxObjects: 3,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The message or card that gets the sticker.' },
    { name: 'stuck', type: 'boolean', description: 'Is the sticker on? It is slapped on when this turns true and peeled off when it turns false.' },
    { name: 'label', type: 'ReactNode', default: '"Nice!"', description: 'What the sticker says. Keep it to a word or two.' },
    { name: 'giver', type: 'string', description: 'Who gave it. Shown on a small tag when the sticker is hovered.' },
    { name: 'corner', type: "'top-left' | 'top-right' | 'bottom-left' | 'bottom-right'", default: "'top-right'", description: 'Which corner of the element it lands on.' },
    { name: 'size', type: 'number', default: '64', description: 'Sticker diameter in px.' },
    { name: 'color', type: 'string', default: '"#ffcc3d"', description: 'Sticker colour.' },
    { name: 'ink', type: 'string', default: '"#3b2600"', description: 'Label colour.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'How hard the slap is: how far the sticker and the element give.' },
    ...COMMON_PROPS,
  ],
  usage: `<PraiseStickerSlap stuck={message.praised} label="Great work" giver={message.praisedBy}>
  <MessageCard message={message} />
</PraiseStickerSlap>`,
  tryIt: 'Press "Give kudos" to slap a sticker on the second message, hover a sticker to peel its corner, and click one to press it flat.',
  since: '0.2.0',
}
