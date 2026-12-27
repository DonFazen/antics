import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'message-bottle-drift',
  name: 'MessageBottleDrift',
  title: 'Message Bottle Drift',
  category: 'seasons',
  goes: ['bar', 'card', 'page'],
  catalogId: 'M0329',
  description:
    'A corked bottle bobs on water along the top edge of a footer. Tap it: the cork pops out and the message unrolls. Write something back and the bottle is hurled out to sea, then another one washes in. You can also pick it up and throw it for a splash.',
  tags: ['bottle', 'message', 'sea', 'footer', 'feedback', 'water'],
  tech: 'canvas',
  interaction: ['click', 'drag', 'throw', 'type', 'keys'],
  reducedMotion: 'Still water. The message opens and is sent without the flight.',
  season: { from: '06-01', to: '08-31', label: 'Summer (northern hemisphere)' },
  maxObjects: 72,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The footer or card the water laps against. Leave about 250 px of room above it for the note.' },
    { name: 'note', type: 'string', default: '"Greetings from the far side of the page. The weather is fine and nobody has scrolled this far in weeks."', description: 'What the message in the bottle says.' },
    { name: 'placeholder', type: 'string', default: '"Write back…"', description: 'Hint in the reply box.' },
    { name: 'onCast', type: '(text: string) => void', description: 'Called with the text the reader casts out. Not called for an empty reply.' },
    { name: 'size', type: 'number', default: '92', range: [54, 130, 2], description: 'Length of the bottle in px.' },
    { name: 'waves', type: 'number', default: '1', range: [0, 2, 0.1], description: 'How choppy the water is.' },
    { name: 'glassColor', type: 'string', default: '"#5fc99a"', description: 'Glass colour.' },
    { name: 'waterColor', type: 'string', default: '"#2f8fc4"', description: 'Water colour.' },
    { name: 'paperColor', type: 'string', default: '"#f7e8c6"', description: 'Paper colour.' },
    ...COMMON_PROPS,
  ],
  usage: `<MessageBottleDrift note="Thanks for reading to the end!" onCast={sendFeedback}>
  <Footer />
</MessageBottleDrift>`,
  tryIt: 'Tap the bottle to read the message, write something back and cast it out to sea. Or grab the bottle and throw it.',
  since: '0.4.0',
}
