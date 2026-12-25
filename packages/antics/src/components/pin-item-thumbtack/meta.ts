import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'pin-item-thumbtack',
  name: 'PinItemThumbtack',
  title: 'Thumbtack Pin',
  category: 'wins',
  catalogId: 'M0744',
  description:
    'Pinning an item pushes a thumbtack into its card: the card dips under the push, then swings from the tack until it hangs straight again. Drag a bottom corner of a pinned card to swing it yourself.',
  tags: ['pin', 'micro-success', 'card', 'pendulum', 'drag'],
  tech: 'dom',
  interaction: ['drag'],
  reducedMotion: 'The tack appears and disappears at once and the card stays still.',
  maxObjects: 2,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The card or note that gets pinned.' },
    { name: 'pinned', type: 'boolean', description: 'Is the item pinned? The tack is pushed in when this turns true and pulled out when it turns false.' },
    { name: 'position', type: 'number', default: '0.5', description: 'Where the tack goes along the top edge, 0 (left) to 1 (right).' },
    { name: 'inset', type: 'number', default: '11', description: 'How far below the top edge the tack sits, in px.' },
    { name: 'color', type: 'string', default: '"#e5484d"', description: 'Tack colour.' },
    { name: 'intensity', type: "'low' | 'medium' | 'high'", default: "'medium'", description: 'How far the card swings when the tack goes in.' },
    ...COMMON_PROPS,
  ],
  usage: `<PinItemThumbtack pinned={note.pinned}>
  <NoteCard note={note} onTogglePin={() => togglePin(note.id)} />
</PinItemThumbtack>`,
  tryIt: 'Press "Pin" on the second note to push a tack in, then drag a bottom corner of a pinned note and let go.',
  since: '0.2.0',
}
