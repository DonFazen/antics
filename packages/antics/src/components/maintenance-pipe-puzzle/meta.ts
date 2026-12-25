import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'maintenance-pipe-puzzle',
  name: 'MaintenancePipePuzzle',
  title: 'Pipe Connect Puzzle',
  category: 'downtime',
  catalogId: 'M0402',
  description:
    'A rotate-the-tile pipe puzzle for your downtime page: turn the pieces until water runs from the server to the browser. Status text and links stay outside the grid, and when the service is really back every pipe swings into place and the water runs by itself.',
  tags: ['maintenance', 'puzzle', 'pipes', 'rotate', 'downtime'],
  tech: 'svg',
  interaction: ['click', 'keys'],
  reducedMotion: 'Tiles and water change instantly, with no turning or flowing animation.',
  maxObjects: 48,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Status text and links. Shown under the puzzle, outside the grid, the whole time.' },
    { name: 'done', type: 'boolean', default: 'false', description: 'The service is back: the pipes turn into place by themselves and the water runs.' },
    { name: 'onSolve', type: '() => void', description: 'Called when the player links the server to the browser.' },
    { name: 'cols', type: 'number', default: '6', description: 'Grid columns, 2 to 8.' },
    { name: 'rows', type: 'number', default: '3', description: 'Grid rows, 1 to 6.' },
    { name: 'cell', type: 'number', default: '44', description: 'Tile size in px.' },
    { name: 'pipe', type: 'string', default: '"#5b657b"', description: 'Colour of a dry pipe.' },
    { name: 'water', type: 'string', default: '"#4cc2ff"', description: 'Colour of water and of the focus ring.' },
    { name: 'hint', type: 'string', default: '"Turn the pipes to link the server to the browser."', description: 'Line under the grid while the pipes are not linked.' },
    { name: 'solvedLabel', type: 'string', default: '"Linked. The water is running."', description: 'Line under the grid once water reaches the browser.' },
    { name: 'shuffleLabel', type: 'string', default: '"New puzzle"', description: 'Text of the button that deals a new puzzle.' },
    ...COMMON_PROPS,
  ],
  usage: `<MaintenancePipePuzzle done={serviceIsBack}>
  <p>Back around 14:30. <a href="/status">Status page</a></p>
</MaintenancePipePuzzle>`,
  tryIt: 'Click a tile to turn it (or Tab into the grid, move with the arrow keys and press Enter) until the blue water reaches the browser on the right. The button simulates the service coming back.',
  since: '0.2.0',
}
