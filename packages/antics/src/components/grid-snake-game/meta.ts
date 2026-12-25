import { COMMON_PROPS, type AnticMeta } from '../../types'

export const meta: AnticMeta = {
  slug: 'grid-snake-game',
  name: 'GridSnakeGame',
  title: 'Grid Snake Game',
  category: 'easter-eggs',
  catalogId: 'M0991',
  description:
    'A secret word starts a game of snake in the real cells of any grid you wrap, such as an activity heatmap. The snake is painted over the cells, the square to eat is the one left glowing in its true colour, and the edges wrap around. Escape ends it and the grid shows its data again.',
  tags: ['mini-game', 'snake', 'heatmap', 'grid', 'keyboard'],
  tech: 'canvas',
  interaction: ['type', 'keys', 'click'],
  reducedMotion: 'Turn-based: nothing moves by itself, the snake advances one cell each time you press a direction.',
  maxObjects: 600,
  props: [
    { name: 'children', type: 'ReactNode', description: 'Something containing a grid of cells.' },
    { name: 'cells', type: 'string', default: '"[data-cell]"', description: 'Selector for the cells. They only need to line up in rows and columns.' },
    { name: 'open', type: 'boolean', description: 'Start the game without the secret word, for a menu item or a demo button.' },
    { name: 'onOpenChange', type: '(open: boolean) => void', description: 'The game started or ended itself (word typed, Escape).' },
    { name: 'word', type: 'string', default: '"snake"', description: 'Secret word, typed anywhere outside a text field.' },
    { name: 'speed', type: 'number', default: '7', description: 'Cells per second.' },
    { name: 'color', type: 'string', default: '"#7cf5a5"', description: 'Snake colour.' },
    { name: 'foodColor', type: 'string', default: '"#ffd23f"', description: 'Colour of the ring around the cell to eat.' },
    { name: 'dim', type: 'string', default: '"rgba(8,10,16,.62)"', description: 'Veil over the other cells. Use a light one on light pages.' },
    { name: 'radius', type: 'number', default: '3', description: 'Corner radius of a cell in px.' },
    { name: 'onScore', type: '(score: number) => void', description: 'A cell was eaten.' },
    { name: 'onGameOver', type: '(score: number) => void', description: 'The snake ran into itself.' },
    { name: 'storageKey', type: 'string', description: 'Keep the best score in localStorage under this key.' },
    ...COMMON_PROPS,
  ],
  usage: `<GridSnakeGame cells=".day">
  <ActivityHeatmap />
</GridSnakeGame>`,
  tryIt: 'Type "snake" (or press the "Play snake" button), then steer with the arrow keys or W A S D, or click beside the head to turn. Eat the glowing square; the edges wrap. Escape ends the game.',
  since: '0.2.0',
}
