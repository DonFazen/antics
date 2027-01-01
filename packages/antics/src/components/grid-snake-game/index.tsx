import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, prefersReducedMotion, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered, isPrimaryPress } from '../../core/press'

export interface GridSnakeGameProps extends AnticProps {
  /** Something containing a grid of cells: a contribution heatmap, a calendar, a seat map. */
  children: ReactNode
  /** Selector for the cells. They only need to line up in rows and columns. Default `'[data-cell]'`. */
  cells?: string
  /** Start the game without the secret word (for a menu item or a demo button). When set, your app decides: update it in `onOpenChange`. */
  open?: boolean
  /** The game started or ended itself (word typed, Escape). */
  onOpenChange?: (open: boolean) => void
  /** Secret word to type anywhere outside a text field. Default `'snake'`. */
  word?: string
  /** Cells per second. Default 7. */
  speed?: number
  /** Snake colour. */
  color?: string
  /** Colour of the ring around the cell to eat. */
  foodColor?: string
  /** Veil laid over the other cells so the game reads. Use a light one on light pages. */
  dim?: string
  /** Corner radius of a cell in px. Default 3. */
  radius?: number
  /** A cell was eaten. */
  onScore?: (score: number) => void
  /** The snake ran into itself. */
  onGameOver?: (score: number) => void
  /** Keep the best score in `localStorage` under this key. Default: in memory only. */
  storageKey?: string
  className?: string
  style?: CSSProperties
}

interface Box {
  x: number
  y: number
  w: number
  h: number
}

const TOP = 30 // canvas reach above the element, for the score
const MAX_CELLS = 600
const DX = [1, 0, -1, 0]
const DY = [0, 1, 0, -1]
const KEYS: Record<string, number> = { arrowright: 0, d: 0, arrowdown: 1, s: 1, arrowleft: 2, a: 2, arrowup: 3, w: 3 }
const FONT = 'bold 11px ui-monospace,SFMono-Regular,Menlo,Consolas,monospace'

const isTyping = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))
const pad = (n: number) => String(n).padStart(3, '0')

/**
 * A secret word starts a game of snake in the real cells of any grid you wrap.
 * The snake is painted over the cells, the cell to eat is the one left
 * glowing, and the edges wrap around. Escape ends it and the grid shows its
 * true data again; nothing in the DOM was ever changed.
 */
export function GridSnakeGame({
  children,
  cells = '[data-cell]',
  open,
  onOpenChange,
  word = 'snake',
  speed = 7,
  color = '#7cf5a5',
  foodColor = '#ffd23f',
  dim = 'rgba(8,10,16,.62)',
  radius = 3,
  onScore,
  onGameOver,
  storageKey,
  className,
  style,
  ...schedule
}: GridSnakeGameProps) {
  const enabled = useEnabled(schedule)
  const [own, setOn] = useState(false)
  const on = open ?? own // the app decides when it passes `open`
  const hostRef = useRef<HTMLDivElement | null>(null)
  const cb = useRef({ onOpenChange, onScore, onGameOver })
  cb.current = { onOpenChange, onScore, onGameOver }
  const s = useRef({
    k: 0, // 0 hidden .. 1 playing
    w: 0,
    h: 0,
    stale: true,
    cols: 0,
    rows: 0,
    cell: [] as (Box | undefined)[],
    snake: [] as number[], // cell indices, head first
    d: 0,
    q: [] as number[], // turns waiting for their step
    food: -1,
    score: 0,
    best: 0,
    dead: false,
    over: 0, // when the last game ended
    acc: 0,
    typed: '',
  }).current

  const toggle = (next: boolean) => {
    setOn(next)
    cb.current.onOpenChange?.(next)
  }

  /** Read the real cells and sort them into columns and rows. */
  const measure = (canvas: HTMLCanvasElement) => {
    const o = canvas.getBoundingClientRect()
    const rects: DOMRect[] = []
    hostRef.current?.querySelectorAll(cells).forEach((el) => {
      const r = el.getBoundingClientRect()
      // cells cut off by the edge of the wrapped area are not part of the board
      if (r.width && r.left > o.left - 2 && r.right < o.right + 2 && rects.length < MAX_CELLS) rects.push(r)
    })
    const axis = (key: 'left' | 'top') =>
      rects
        .map((r) => r[key])
        .sort((a, b) => a - b)
        .filter((v, i, a) => !i || v - a[i - 1] > 2)
    const at = (list: number[], v: number) => {
      let best = 0
      for (let i = 1; i < list.length; i++) if (Math.abs(list[i] - v) < Math.abs(list[best] - v)) best = i
      return best
    }
    const xs = axis('left')
    const ys = axis('top')
    const changed = xs.length !== s.cols || ys.length !== s.rows
    s.cols = xs.length
    s.rows = ys.length
    s.cell = []
    for (const r of rects) s.cell[at(ys, r.top) * s.cols + at(xs, r.left)] = { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height }
    return changed
  }

  const food = () => {
    const free: number[] = []
    for (let i = 0; i < s.cols * s.rows; i++) if (s.cell[i] && !s.snake.includes(i)) free.push(i)
    s.food = free.length ? free[(Math.random() * free.length) | 0] : -1
    if (s.food < 0) {
      s.dead = true // nothing left to eat: that is a win
      s.over = performance.now()
    }
  }

  const reset = () => {
    const all: number[] = []
    for (let i = 0; i < s.cols * s.rows; i++) if (s.cell[i]) all.push(i)
    const mid = all.filter((i) => ((i / s.cols) | 0) === s.rows >> 1)
    const row = mid.length > 2 ? mid : all
    const a = clamp((row.length / 3) | 0, 0, row.length - 3)
    s.snake = row.length > 3 ? [row[a + 2], row[a + 1], row[a]] : []
    s.d = s.score = s.acc = s.q.length = 0
    s.dead = !s.snake.length
    if (!s.dead) food()
  }

  const step = () => {
    if (s.dead) return
    if (s.q.length) s.d = s.q.shift()!
    // Edges wrap, and gaps in the grid are skipped over.
    let x = s.snake[0] % s.cols
    let y = (s.snake[0] / s.cols) | 0
    let to = -1
    for (let i = 0; i < s.cols + s.rows && to < 0; i++) {
      x = (x + DX[s.d] + s.cols) % s.cols
      y = (y + DY[s.d] + s.rows) % s.rows
      if (s.cell[y * s.cols + x]) to = y * s.cols + x
    }
    if (to < 0) return
    const ate = to === s.food
    if (!ate) s.snake.pop()
    if (s.snake.includes(to)) {
      s.dead = true
      s.over = performance.now()
      if (storageKey) {
        try {
          localStorage.setItem(storageKey, String(s.best))
        } catch {
          /* storage blocked: keep it in memory */
        }
      }
      cb.current.onGameOver?.(s.score)
      return
    }
    s.snake.unshift(to)
    if (ate) {
      s.best = Math.max(s.best, ++s.score)
      cb.current.onScore?.(s.score)
      food()
    }
  }

  const draw = ({ ctx, canvas, w, h, dt, t, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const goal = on ? 1 : 0
    s.k = reduced ? goal : clamp(s.k + (goal ? dt * 5 : -dt * 6), 0, 1)
    if (!s.k && !on) return false // not while opening: the first frame can have no time in it
    if (on && (s.stale || w !== s.w || h !== s.h)) {
      if (measure(canvas) || s.stale) reset()
      s.stale = false
      s.w = w
      s.h = h
    }
    if (on && !reduced && !s.dead) {
      const T = 1 / clamp(speed, 1, 30)
      s.acc += dt
      while (s.acc >= T) {
        s.acc -= T
        step()
      }
    }

    /* veil every cell except the one to eat, which keeps its real colour */
    ctx.globalAlpha = s.k
    ctx.fillStyle = dim
    ctx.beginPath()
    for (let i = 0; i < s.cols * s.rows; i++) {
      const b = s.cell[i]
      if (b && i !== s.food) ctx.roundRect(b.x, b.y, b.w, b.h, radius)
    }
    ctx.fill()
    const f = s.cell[s.food]
    if (f) {
      const p = reduced ? 1 : 0.5 + 0.5 * Math.sin(t * 7)
      ctx.strokeStyle = foodColor
      ctx.lineWidth = 2
      ctx.shadowColor = foodColor
      ctx.shadowBlur = 4 + 6 * p
      ctx.beginPath()
      ctx.roundRect(f.x - 1 - p, f.y - 1 - p, f.w + 2 + 2 * p, f.h + 2 + 2 * p, radius + 1)
      ctx.stroke()
      ctx.shadowBlur = 0
    }

    /* snake: tail fades a little, the head has eyes that look where it is going */
    const len = s.snake.length
    ctx.fillStyle = s.dead && s.food >= 0 ? '#ff6b8b' : color
    for (let i = len - 1; i >= 0; i--) {
      const b = s.cell[s.snake[i]]
      if (!b) continue
      ctx.globalAlpha = s.k * (1 - (0.55 * i) / len)
      ctx.beginPath()
      ctx.roundRect(b.x, b.y, b.w, b.h, i ? radius : Math.min(b.w, b.h) * 0.32)
      ctx.fill()
    }
    const head = s.cell[s.snake[0]]
    ctx.globalAlpha = s.k
    if (head) {
      ctx.fillStyle = '#10141f'
      for (const side of [-1, 1]) {
        ctx.beginPath()
        ctx.arc(
          head.x + head.w / 2 + (DX[s.d] * 0.18 + DY[s.d] * side * 0.22) * head.w,
          head.y + head.h / 2 + (DY[s.d] * 0.18 + DX[s.d] * side * 0.22) * head.h,
          Math.max(1, head.w * 0.1),
          0,
          TAU,
        )
        ctx.fill()
      }
    }

    /* score, above the top right corner */
    const text = !len
      ? 'NO GRID HERE'
      : s.dead
        ? (s.food < 0 ? 'YOU WIN ' : 'GAME OVER ') + pad(s.score) + ' · ARROW KEY: AGAIN'
        : 'SNAKE ' + pad(s.score) + '  BEST ' + pad(s.best) + '  ESC EXITS'
    ctx.font = FONT
    ctx.textAlign = 'right'
    ctx.textBaseline = 'middle'
    const tw = ctx.measureText(text).width
    ctx.fillStyle = 'rgba(16,20,31,.95)'
    ctx.strokeStyle = color
    ctx.lineWidth = 1
    ctx.beginPath()
    ctx.roundRect(w - tw - 16.5, 3.5, tw + 16, 20, 10)
    ctx.fill()
    ctx.stroke()
    ctx.fillStyle = color
    ctx.fillText(text, w - 8.5, 14)
    ctx.globalAlpha = 1

    // Asleep once it is over, or (reduced motion) between key presses.
    return on ? s.k < 1 || (!s.dead && !reduced) : true
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  /** Queue a turn (never straight back into itself). After a game over, any turn starts again. */
  const turn = (d: number) => {
    if (s.dead) {
      // the turn that came a moment too late must not skip past the result
      if (performance.now() - s.over < 900) return
      reset()
    }
    const last = s.q.length ? s.q[s.q.length - 1] : s.d
    const still = prefersReducedMotion() // no clockwork: one press, one step
    if ((d + 2) % 4 !== last && (d !== last || still) && s.q.length < 2) {
      s.q.push(d)
      if (still) step()
    }
    wake()
  }

  useEffect(() => {
    if (!storageKey) return
    try {
      s.best = Math.max(s.best, +localStorage.getItem(storageKey)! || 0)
    } catch {
      /* ignore */
    }
  }, [storageKey])

  // A fresh game each time it opens.
  useEffect(() => {
    if (on) s.stale = true
    wake()
  }, [on])

  useEffect(() => {
    if (!enabled) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (on) toggle(false)
        return
      }
      if (isTyping(e.target) || e.ctrlKey || e.metaKey || e.altKey) return
      const key = e.key.toLowerCase()
      if (on) {
        const d = KEYS[key]
        if (typeof d !== 'number') return
        e.preventDefault() // the arrows steer instead of scrolling, only while the game is on
        if (!(e.repeat && s.dead)) turn(d)
      } else if (key.length === 1) {
        s.typed = (s.typed + key).slice(-word.length)
        if (s.typed === word.toLowerCase()) {
          s.typed = ''
          toggle(true)
        }
      }
    }
    // Touch and mouse: press on the side of the head you want to turn towards.
    const onDown = (e: PointerEvent) => {
      if (isCovered(e, ref.current)) return
      if (!isPrimaryPress(e)) return
      const canvas = ref.current
      const head = s.cell[s.snake[0]]
      if (!on || !canvas || !head || !(e.target instanceof Node) || !hostRef.current?.contains(e.target)) return
      const o = canvas.getBoundingClientRect()
      const dx = e.clientX - o.left - head.x - head.w / 2
      const dy = e.clientY - o.top - head.y - head.h / 2
      const across = dx > 0 ? 0 : 2
      const down = dy > 0 ? 1 : 3
      const wide = Math.abs(dx) > Math.abs(dy)
      // already travelling along that axis: take the other one
      turn((wide ? across : down) % 2 === s.d % 2 ? (wide ? down : across) : wide ? across : down)
    }
    window.addEventListener('keydown', onKey)
    window.addEventListener('pointerdown', onDown, { passive: true })
    return () => {
      window.removeEventListener('keydown', onKey)
      window.removeEventListener('pointerdown', onDown)
    }
  })

  return (
    <AnticHost canvasRef={ref} hostRef={hostRef} bleed={[TOP, 0, 0, 0]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}
