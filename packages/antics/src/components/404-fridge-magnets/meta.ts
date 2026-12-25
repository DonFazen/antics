import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: '404-fridge-magnets',
  name: 'FridgeMagnets404',
  title: '404 Fridge Magnets',
  category: 'downtime',
  catalogId: 'M0408',
  description:
    'The page-not-found message is spelled in fridge magnets, with a few spare letters. Drag them anywhere on the board to write something better, then tidy up. The home link is a magnet too and still navigates on a click.',
  tags: ['404', 'not found', 'drag', 'letters', 'magnets'],
  tech: 'dom',
  interaction: ['drag', 'click', 'keys'],
  reducedMotion: 'Magnets still move with the pointer, but nothing drops in, springs or glides.',
  maxObjects: 40,
  props: [
    { name: 'message', type: 'string', default: '"404 page not found"', description: 'The not-found message. Every letter becomes a magnet.' },
    { name: 'spares', type: 'string', default: '"lost?"', description: 'Extra loose letters to spell new things with.' },
    { name: 'href', type: 'string', default: '"/"', description: 'Where the home magnet goes. It is a real link.' },
    { name: 'homeLabel', type: 'ReactNode', default: '"Take me home"', description: 'Text of the home magnet.' },
    { name: 'tidyLabel', type: 'string', default: '"Tidy up"', description: 'Text of the button that puts every magnet back.' },
    { name: 'colors', type: 'string[]', description: 'Magnet colours, used in turn.' },
    { name: 'size', type: 'number', default: '26', description: 'Letter size in px.' },
    { name: 'children', type: 'ReactNode', description: 'Extra actions such as search, shown under the magnets and never draggable.' },
    ...COMMON_PROPS,
  ],
  usage: `<FridgeMagnets404 message="404 page not found" href="/" />`,
  tryIt: 'Drag the letters around to spell something new (or focus one and use the arrow keys), then press Tidy up. The home magnet is a real link.',
}
