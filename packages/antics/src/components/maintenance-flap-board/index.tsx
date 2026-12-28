import { useEffect, useMemo, useRef, type CSSProperties, type MouseEvent, type PointerEvent } from 'react'
import { pick, prefersReducedMotion, rand, useEnabled, type AnticProps } from '../../core'
import { splitGraphemes } from '../../core/graphemes'

export interface MaintenanceFlapBoardProps extends AnticProps {
  /** What the board shows while the service is down, for example "BACK 14:30". */
  text: string
  /** The service is back: the board flips to `openText` and becomes the way in. */
  open?: boolean
  /** Shown once `open` is true. Default "OPEN". */
  openText?: string
  /** Where pressing the open board goes. */
  href?: string
  /** Called when the open board is pressed. */
  onEnter?: () => void
  /** Number of flaps. Default: enough for the longer of `text` and `openText`. */
  cells?: number
  /** Letter size in px. Default 30. */
  size?: number
  /** Letter colour. */
  color?: string
  /** Flap colour. */
  background?: string
  /** Letter and glow colour once open. */
  openColor?: string
  className?: string
  style?: CSSProperties
}

interface Cell {
  /** The glyph showing now. */
  cur: string
  /** The glyph it must end on. */
  to: string
  /** Random flips still to make before heading for `to`. */
  spins: number
  busy: boolean
  flap?: Animation
}

const GLYPHS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789:']
const HALF = 45 // ms for each half of one flip

const CSS =
  '.antic-fb{display:inline-flex;justify-content:center;box-sizing:border-box;max-width:100%;gap:.1em;margin:0;padding:.3em;border:0;border-radius:.3em;background:#07090d;color:var(--fg);font:700 1em/1 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;cursor:pointer;touch-action:pan-y;user-select:none;-webkit-user-select:none;-webkit-tap-highlight-color:transparent;box-shadow:0 0 0 1px rgba(128,140,160,.25);transition:color .5s,box-shadow .5s}' +
  '.antic-fb[data-open]{color:var(--go);box-shadow:0 0 0 2px var(--go),0 0 1.4em -.3em var(--go)}' +
  '.antic-fb:focus-visible{outline:2px solid var(--fg);outline-offset:4px}' +
  '.antic-fb i{position:relative;display:block;width:1.05em;min-width:0;height:1.6em;perspective:5em;font-style:normal}' +
  '.antic-fb i::after{content:"";position:absolute;left:0;right:0;top:50%;height:2px;margin-top:-1px;background:#07090d;z-index:1}' +
  '.antic-fb b{position:absolute;left:0;right:0;height:50%;overflow:hidden;text-align:center;white-space:pre;font-weight:inherit;background:var(--bg)}' +
  '.antic-fb b:nth-child(odd){top:0;line-height:1.6em;border-radius:.14em .14em 0 0;transform-origin:bottom}' +
  '.antic-fb b:nth-child(even){bottom:0;line-height:0;border-radius:0 0 .14em .14em;transform-origin:top;box-shadow:inset 0 .5em .4em -.4em rgba(0,0,0,.5)}'

/**
 * A split-flap departure board for your maintenance page. Click or swipe the
 * flaps and they spin, then clatter back to the real text. When `open` turns
 * true it flips to OPEN and the whole board is the button into the app.
 */
export function MaintenanceFlapBoard({
  text,
  open = false,
  openText = 'OPEN',
  href,
  onEnter,
  cells,
  size = 30,
  color = '#f3efe2',
  background = '#232836',
  openColor = '#6ee7a0',
  className,
  style,
  ...schedule
}: MaintenanceFlapBoardProps) {
  const enabled = useEnabled(schedule)
  const board = useRef<HTMLButtonElement | null>(null)
  const s = useRef({ cells: [] as Cell[], ran: false, at: -1 }).current

  const want = useMemo(() => {
    const down = splitGraphemes(text.toUpperCase())
    const up = splitGraphemes(openText.toUpperCase())
    const n = cells ?? Math.max(down.length, up.length)
    const word = (open ? up : down).slice(0, n)
    // The down message reads from the left; OPEN sits in the middle.
    const offset = open ? Math.floor((n - word.length) / 2) : 0
    return Array.from({ length: n }, (_, i) => word[i - offset] ?? ' ')
  }, [cells, open, openText, text])
  const n = want.length
  // The glyphs React rendered first. Later changes are flipped in by hand, so these never change.
  const first = useRef(want).current

  /** Flip cell `i` once: to a random glyph while it has spins left, then to its target. */
  const flip = (i: number) => {
    const c = s.cells[i]
    const el = board.current?.children[i]
    if (!c || !el) return
    const [top, bottom, falling, landing] = el.children as unknown as HTMLElement[]
    if (prefersReducedMotion()) c.spins = 0
    const ch = c.spins > 0 ? pick(GLYPHS) : c.to
    if (c.spins <= 0 && c.cur === ch) {
      c.busy = false
      return
    }
    c.spins--
    c.busy = true
    // The new glyph waits behind the top flap and rides in on the bottom one.
    top.textContent = landing.textContent = ch
    const settle = () => {
      bottom.textContent = falling.textContent = c.cur = ch
      a?.cancel()
      c.flap?.cancel()
      flip(i)
    }
    let a: Animation | undefined
    if (prefersReducedMotion()) {
      settle()
      return
    }
    a = falling.animate(
      { transform: ['rotateX(0)', 'rotateX(-90deg)'], filter: ['brightness(1)', 'brightness(.55)'] },
      { duration: HALF, easing: 'ease-in', fill: 'both' },
    )
    const b = landing.animate(
      { transform: ['rotateX(90deg)', 'rotateX(0)'], filter: ['brightness(.55)', 'brightness(1)'] },
      { duration: HALF, delay: HALF, easing: 'ease-out', fill: 'both' },
    )
    c.flap = b
    b.onfinish = settle
  }
  const spin = (i: number, spins: number) => {
    const c = s.cells[i]
    if (!c) return
    c.spins = Math.max(c.spins, spins)
    if (!c.busy) flip(i)
  }

  // Follow the text: a wave on first show, afterwards only the flaps that changed.
  useEffect(() => {
    s.cells.length = Math.min(s.cells.length, n)
    for (let i = 0; i < n; i++) {
      const c = (s.cells[i] ??= { cur: first[i] ?? ' ', to: ' ', spins: 0, busy: false })
      const changed = c.to !== want[i]
      c.to = want[i]
      spin(i, !enabled ? 0 : !s.ran ? 4 + i : changed ? 2 + (i % 4) : 0)
    }
    if (enabled) s.ran = true
  }, [want, n, enabled])

  // Stop any flap in mid-air on unmount.
  useEffect(() => () => s.cells.forEach((c) => c.flap?.cancel()), [])

  /** The flap nearest the pointer. By position, because a touch keeps reporting the flap it began on. */
  const cellAt = (e: MouseEvent | PointerEvent) =>
    [...e.currentTarget.children].findIndex((el, i) => i === n - 1 || e.clientX < el.getBoundingClientRect().right)
  const click = (e: MouseEvent) => {
    if (open) {
      onEnter?.()
      if (href) location.assign(href)
    } else if (enabled) {
      // A flick spins that flap hard and rattles its neighbours. From the keyboard, the whole row goes.
      const at = e.detail ? cellAt(e) : -1
      for (let i = 0; i < n; i++) {
        const d = Math.abs(i - at)
        if (at < 0) spin(i, 5 + i)
        else if (d < 3) spin(i, 11 - d * 4 + (rand(0, 3) | 0))
      }
    }
  }
  const swipe = (e: PointerEvent) => {
    if (!enabled || open || e.buttons !== 1) return
    const at = cellAt(e)
    if (at === s.at) return
    // Every flap between this event and the last, so a fast swipe skips none.
    const from = e.type === 'pointerdown' ? at : s.at + Math.sign(at - s.at)
    for (let i = Math.min(from, at); i <= Math.max(from, at); i++) spin(i, 7)
    s.at = at
  }

  const flaps = []
  for (let i = 0; i < n; i++) {
    const ch = first[i] ?? ' '
    flaps.push(
      <i key={i} aria-hidden="true">
        <b>{ch}</b>
        <b>{ch}</b>
        <b>{ch}</b>
        <b>{ch}</b>
      </i>,
    )
  }

  return (
    <>
      <style>{CSS}</style>
      <button
        ref={board}
        type="button"
        className={className ? `antic-fb ${className}` : 'antic-fb'}
        style={{ fontSize: size, '--fg': color, '--bg': background, '--go': openColor, ...style } as CSSProperties}
        data-antic=""
        data-open={open ? '' : undefined}
        aria-label={want.join('').trim()}
        onClick={click}
        onPointerDown={(e) => {
          s.at = -1
          swipe(e)
        }}
        onPointerMove={swipe}
      >
        {flaps}
      </button>
    </>
  )
}
