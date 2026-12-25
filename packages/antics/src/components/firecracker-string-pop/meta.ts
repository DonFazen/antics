import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'firecracker-string-pop',
  name: 'FirecrackerStringPop',
  title: 'Firecracker String',
  category: 'asian-festivals',
  catalogId: 'M0056',
  description:
    'A string of red firecrackers hangs down the side of whatever you wrap. Click it to light the fuse and they pop one by one, littering the top edge of the element with paper scraps you can sweep off with the cursor. A fresh string grows back.',
  tags: ['lunar new year', 'firecrackers', 'chain reaction', 'confetti', 'click'],
  tech: 'canvas',
  interaction: ['click', 'swipe'],
  reducedMotion: 'Nothing flies or flashes. A press swaps the whole string for a spent one with scraps already lying on the edge, and back.',
  season: { from: '01-20', to: '02-20', label: 'Lunar New Year (dates vary by year)' },
  maxObjects: 210,
  props: [
    { name: 'children', type: 'ReactNode', description: 'The element the string hangs from. Scraps land on its top edge.' },
    { name: 'side', type: '"left" | "right"', default: '"right"', description: 'Which side the string hangs on.' },
    { name: 'count', type: 'number', default: 'from height', description: 'How many firecrackers, 4 to 26.' },
    { name: 'color', type: 'string', default: '"#d8232e"', description: 'Firecracker and paper colour.' },
    { name: 'accent', type: 'string', default: '"#f4c24f"', description: 'Trim, spark and odd-scrap colour.' },
    { name: 'trigger', type: 'unknown', description: 'Change this value to light the fuse from code, for example after a win.' },
    { name: 'onFinish', type: '() => void', description: 'Called when the last firecracker has gone off.' },
    ...COMMON_PROPS,
  ],
  usage: `<FirecrackerStringPop from="01-20" to="02-20" trigger={orderCount}>
  <Card />
</FirecrackerStringPop>`,
  tryIt: 'Click the string (or the button) to light the fuse, then sweep the red scraps off the top of the card.',
}
