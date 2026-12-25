import { useEffect, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { clamp, pick, useEnabled, type AnticProps } from '../../core'

export interface MaintenancePipePuzzleProps extends AnticProps {
  /** Status text and links. Shown under the puzzle, outside the grid, the whole time. */
  children?: ReactNode
  /** The service is back: the pipes turn into place by themselves and the water runs. */
  done?: boolean
  /** Called when the player links the server to the browser. */
  onSolve?: () => void
  /** Grid columns, 2 to 8. Default 6. */
  cols?: number
  /** Grid rows, 1 to 6. Default 3. */
  rows?: number
  /** Tile size in px. Default 44. */
  cell?: number
  /** Colour of a dry pipe. */
  pipe?: string
  /** Colour of water, and of the focus ring. */
  water?: string
  /** Line under the grid while the pipes are not linked. */
  hint?: string
  /** Line under the grid once water reaches the browser. */
  solvedLabel?: string
  /** Text of the button that deals a new puzzle. */
  shuffleLabel?: string
  className?: string
  style?: CSSProperties
}

/* Openings are bits: north 1, east 2, south 4, west 8. */
const DIRS = [
  [-1, 0],
  [0, 1],
  [1, 0],
  [0, -1],
] as const
const KEYS = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']

/** Openings of a tile after `k` quarter turns clockwise. */
const turn = (m: number, k: number) => ((m << (k & 3)) | (m >> (4 - (k & 3)))) & 15
/** Index of the neighbour in direction `d`, or -1 at the edge. */
const next = (i: number, d: number, rows: number, cols: number) => {
  const r = ((i / cols) | 0) + DIRS[d][0]
  const c = (i % cols) + DIRS[d][1]
  return r < 0 || c < 0 || r >= rows || c >= cols ? -1 : r * cols + c
}

/** A random maze over the whole grid, so every tile is a piece of pipe. */
function plumb(rows: number, cols: number): number[] {
  const mask: number[] = new Array(rows * cols).fill(0)
  const seen = new Uint8Array(rows * cols)
  const stack = [0]
  const open: number[] = []
  seen[0] = 1
  while (stack.length) {
    const i = stack[stack.length - 1]
    open.length = 0
    for (let d = 0; d < 4; d++) {
      const j = next(i, d, rows, cols)
      if (j >= 0 && !seen[j]) open.push(d)
    }
    if (!open.length) {
      stack.pop()
      continue
    }
    const d = pick(open)
    const j = next(i, d, rows, cols)
    mask[i] |= 1 << d
    mask[j] |= 1 << ((d + 2) & 3)
    seen[j] = 1
    stack.push(j)
  }
  const mid = (rows >> 1) * cols
  mask[mid] |= 8 // inlet from the server
  mask[mid + cols - 1] |= 2 // outlet to the browser
  return mask
}

/** How many tiles the water crosses to reach each tile, -1 if it stays dry. */
function flow(mask: number[], rot: number[], rows: number, cols: number): number[] {
  const dist: number[] = new Array(mask.length).fill(-1)
  const mid = (rows >> 1) * cols
  if (!(turn(mask[mid], rot[mid]) & 8)) return dist
  const queue = [mid]
  dist[mid] = 0
  for (let h = 0; h < queue.length; h++) {
    const i = queue[h]
    const m = turn(mask[i], rot[i])
    for (let d = 0; d < 4; d++) {
      const j = m & (1 << d) ? next(i, d, rows, cols) : -1
      if (j >= 0 && dist[j] < 0 && turn(mask[j], rot[j]) & (1 << ((d + 2) & 3))) {
        dist[j] = dist[i] + 1
        queue.push(j)
      }
    }
  }
  return dist
}

const path = (m: number) => {
  let d = ''
  for (let k = 0; k < 4; k++) if (m & (1 << k)) d += `M22 22L${22 + DIRS[k][1] * 22} ${22 + DIRS[k][0] * 22}`
  return d
}

const CSS =
  '.antic-pp{display:flex;flex-direction:column;align-items:center;gap:10px}' +
  // tiles shrink together when the page is too narrow for full-size ones
  '.antic-pp-g{container-type:inline-size;max-width:100%}' +
  '.antic-pp-f span{text-align:center}' +
  '.antic-pp-w{display:flex;align-items:flex-start}' +
  '.antic-pp-b{display:grid;gap:2px}' +
  '.antic-pp-c{display:block;width:var(--s);height:var(--s);margin:0;padding:0;border:0;border-radius:7px;overflow:hidden;background:rgba(127,137,160,.1);box-shadow:inset 0 0 0 1px rgba(127,137,160,.2);cursor:pointer;touch-action:manipulation;transition:background .15s}' +
  '.antic-pp-c:hover{background:rgba(127,137,160,.22)}' +
  '.antic-pp-c:focus-visible{outline:2px solid var(--w);outline-offset:1px;position:relative;z-index:1}' +
  '.antic-pp svg{display:block;width:var(--s);height:var(--s);fill:none;stroke-linecap:round;stroke-linejoin:round}' +
  '.antic-pp-c svg{transition:rotate .22s cubic-bezier(.3,1.4,.5,1)}' +
  '.antic-pp .o{stroke:rgba(0,0,0,.42);stroke-width:17}' +
  '.antic-pp .w{stroke-width:10;transition:stroke .25s,fill .25s}' +
  '.antic-pp .l{stroke:currentColor;stroke-width:2;opacity:.75}' +
  '.antic-pp-f{display:flex;align-items:center;flex-wrap:wrap;justify-content:center;gap:6px 12px;font-size:.85em}' +
  '.antic-pp-f button{font:inherit;color:inherit;background:none;border:1px solid;border-radius:99px;padding:3px 11px;opacity:.7;cursor:pointer}' +
  '.antic-pp-f button:hover,.antic-pp-f button:focus-visible{opacity:1}' +
  '.antic-pp-f button:disabled{opacity:.3;cursor:default}' +
  '@media (prefers-reduced-motion:reduce){.antic-pp *{transition:none!important}}'

/**
 * A rotate-the-tile pipe puzzle for a maintenance page. Turn the tiles until
 * water runs from the server on the left to the browser on the right. It is
 * optional: when `done` turns true every pipe swings into place by itself.
 * Status text and links passed as children stay outside the grid.
 */
export function MaintenancePipePuzzle({
  children,
  done = false,
  onSolve,
  cols = 6,
  rows = 3,
  cell = 44,
  pipe = '#5b657b',
  water = '#4cc2ff',
  hint = 'Turn the pipes to link the server to the browser.',
  solvedLabel = 'Linked. The water is running.',
  shuffleLabel = 'New puzzle',
  className,
  style,
  ...schedule
}: MaintenancePipePuzzleProps) {
  const enabled = useEnabled(schedule)
  cols = clamp(cols | 0, 2, 8)
  rows = clamp(rows | 0, 1, 6)
  const [deal, setDeal] = useState(0)
  const [cur, setCur] = useState(0)
  const [game, setGame] = useState<{ mask: number[]; rot: number[] } | null>(null)
  const g = game && game.mask.length === rows * cols ? game : null
  const end = (rows >> 1) * cols + cols - 1

  const dist = g ? flow(g.mask, g.rot, rows, cols) : []
  const win = !!g && dist[end] >= 0 && (turn(g.mask[end], g.rot[end]) & 2) > 0

  // Deal a puzzle after mount (random, so not during render). `done` solves the current one.
  useEffect(() => {
    const mask = plumb(rows, cols)
    let rot: number[]
    let tries = 0
    do rot = mask.map(() => (Math.random() * 4) | 0)
    while (flow(mask, rot, rows, cols)[end] >= 0 && tries++ < 20)
    setGame((old) =>
      done
        ? old && old.mask.length === mask.length
          ? { mask: old.mask, rot: old.rot.map((r) => Math.ceil(r / 4) * 4) }
          : { mask, rot: mask.map(() => 0) }
        : { mask, rot },
    )
  }, [rows, cols, done, deal])

  useEffect(() => {
    if (win && !done) onSolve?.()
  }, [win])

  const key = (e: KeyboardEvent) => {
    const d = KEYS.indexOf(e.key)
    const i = +((e.target as HTMLElement).dataset.i ?? -1)
    if (d < 0 || i < 0) return
    e.preventDefault()
    const j = next(i, d, rows, cols)
    if (j >= 0) (e.currentTarget.children[j] as HTMLElement).focus()
  }

  const stub = (d: string, wet: boolean, delay: number) => (
    <>
      <path className="o" d={d} />
      <path className="w" d={d} style={{ stroke: wet ? water : pipe, transitionDelay: `${delay}ms` }} />
    </>
  )
  const lift = { marginTop: `calc((var(--s) + 2px) * ${rows >> 1})`, flex: 'none' }
  const after = win ? dist[end] * 60 + 60 : 0

  return (
    <div
      className={className ? `antic-pp ${className}` : 'antic-pp'}
      style={{ '--w': water, ...style } as CSSProperties}
      data-antic=""
    >
      <style>{CSS}</style>
      {enabled && (
        <div className="antic-pp-g" style={{ width: (cols + 2) * cell + cols * 2 - 2 }}>
          <div className="antic-pp-w" style={{ '--s': `min(${cell}px,calc((100cqi - ${cols * 2 - 2}px) / ${cols + 2}))` } as CSSProperties}>
            <svg viewBox="0 0 44 44" style={lift} aria-hidden="true">
              {stub('M40 22H44', true, 0)}
              <path className="l" d="M9 7h18a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4zM5 17h26M5 27h26M11 12h.1M11 22h.1M11 32h.1" />
            </svg>
            <div
              className="antic-pp-b"
              role="group"
              aria-label={hint}
              onKeyDown={key}
              style={{ gridTemplateColumns: `repeat(${cols},var(--s))`, minHeight: `calc((var(--s) + 2px) * ${rows} - 2px)` }}
            >
              {g &&
                g.mask.map((m, i) => {
                const wet = dist[i] >= 0
                const d = path(m)
                return (
                  <button
                    key={i}
                    type="button"
                    className="antic-pp-c"
                    data-i={i}
                    tabIndex={i === (cur < g.mask.length ? cur : 0) ? 0 : -1}
                    aria-disabled={done}
                    aria-label={`Pipe, row ${((i / cols) | 0) + 1}, column ${(i % cols) + 1}, ${wet ? 'water flowing' : 'dry'}. Press to turn.`}
                    onFocus={() => setCur(i)}
                    onClick={() => {
                      if (!done) setGame({ mask: g.mask, rot: g.rot.map((r, n) => (n === i ? r + 1 : r)) })
                    }}
                  >
                    <svg
                      viewBox="0 0 44 44"
                      style={{ rotate: `${g.rot[i] * 90}deg`, transitionDelay: done ? `${i * 25}ms` : undefined }}
                    >
                      <path className="o" d={d} />
                      <path
                        className="w"
                        d={d}
                        style={{ stroke: wet ? water : pipe, transitionDelay: wet ? `${dist[i] * 60}ms` : undefined }}
                      />
                    </svg>
                  </button>
                )
              })}
            </div>
            <svg viewBox="0 0 44 44" style={lift} aria-hidden="true">
              {stub('M0 22H4', win, after)}
              <path
                className="l w"
                style={{ fill: win ? water : 'transparent', fillOpacity: 0.3, strokeWidth: 2, transitionDelay: `${after}ms` }}
                d="M17 7h18a4 4 0 0 1 4 4v22a4 4 0 0 1-4 4H17a4 4 0 0 1-4-4V11a4 4 0 0 1 4-4zM13 15h26M17 11h.1M21 11h.1"
              />
            </svg>
          </div>
        </div>
      )}
      {enabled && (
        <div className="antic-pp-f">
          <span role="status">{win ? solvedLabel : hint}</span>
          <button type="button" disabled={done} onClick={() => setDeal((n) => n + 1)}>
            {shuffleLabel}
          </button>
        </div>
      )}
      {children}
    </div>
  )
}
