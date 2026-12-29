import { useEffect, useMemo, useRef, type CSSProperties } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'
import { splitGraphemes } from '../../core/graphemes'

export interface DominoToppleTextProps extends AnticProps {
  /** The line of text. Kept on one line; put the component inside your own heading. */
  children: string
  /** How far a letter leans on its neighbour once it has fallen, in degrees. Default 62. */
  lean?: number
  /** How long the letters stay down before they stand up again, in ms. Default 1400. */
  hold?: number
  /** How fast the letters fall and stand up. Default 1. */
  speed?: number
  /** Knock the first letter over once when it appears. Default false. */
  intro?: boolean
  className?: string
  style?: CSSProperties
}

const MAX_LETTERS = 120
const TRIGGER = 14 // degrees of lean at which a letter hits the next one

const LETTER: CSSProperties = { display: 'inline-block', whiteSpace: 'pre' }
// The real text, for screen readers and find-in-page. Not selectable, so a copy
// of the visible letters never comes out doubled.
const SR_ONLY: CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
  userSelect: 'none',
}

/**
 * A line of text whose letters stand like dominoes. Push one sideways with the
 * pointer and it tips over its bottom corner, falls under its own weight and
 * knocks down the next, all the way along the line in the direction of the
 * push. A moment later they stand back up in the same order, with a wobble.
 */
export function DominoToppleText({
  children,
  lean = 62,
  hold = 1400,
  speed = 1,
  intro = false,
  className,
  style,
  ...schedule
}: DominoToppleTextProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const root = useRef<HTMLSpanElement | null>(null)
  // words and the spaces between them: each word runs in its own direction
  const words = useMemo(() => children.split(/(\s+)/).map(splitGraphemes), [children])

  useEffect(() => {
    const el = root.current
    if (!el || !enabled || reduced) return
    const letters = Array.from(el.querySelectorAll<HTMLElement>('[data-l]'))
      .slice(0, MAX_LETTERS)
      .sort((a, b) => a.offsetLeft - b.offsetLeft) // as seen, from the left
    const n = letters.length
    if (!n) return
    const a = new Float32Array(n) // lean in degrees, 0 is upright
    const w = new Float32Array(n) // degrees per second
    const dir = new Int8Array(n) // 1 falls right, -1 falls left
    const down = new Uint8Array(n) // 1 while falling or lying down
    const hit = new Uint8Array(n) // 1 once it has knocked its neighbour
    const up = new Float64Array(n) // when to stand up again
    const cx = new Float32Array(n) // letter centres, px from the left of the line
    let raf = 0
    let last = 0
    let lastX = NaN
    let lastY = 0

    const measure = () => {
      for (let i = 0; i < n; i++) cx[i] = letters[i].offsetLeft + letters[i].offsetWidth / 2
    }
    /** Index of the letter nearest to `x` px from the left of the line. */
    const at = (x: number) => {
      let best = 0
      for (let i = 1; i < n; i++) if (Math.abs(cx[i] - x) < Math.abs(cx[best] - x)) best = i
      return best
    }
    /** Is there nothing for letter `i` to land on in the direction it falls? */
    const open = (i: number) => {
      const j = i + dir[i]
      return j < 0 || j >= n || !letters[j].textContent?.trim()
    }
    /** Tip letter `i` over; true if it went. Letters that are already down, or still getting up, shrug it off. */
    const push = (i: number, d: number, speed: number) => {
      if (i < 0 || i >= n || down[i] || a[i] > 10) return false
      dir[i] = d
      down[i] = 1
      hit[i] = 0
      w[i] = speed
      up[i] = performance.now() + hold
      // it pivots on the bottom corner on the side it falls towards
      letters[i].style.transformOrigin = d > 0 ? '100% 100%' : '0 100%'
      wake()
      return true
    }

    const tick = (now: number) => {
      raf = 0
      const dt = clamp((now - last) / 1000, 0, 1 / 30) * clamp(speed, 0.1, 3)
      last = now
      let busy = false
      for (let i = 0; i < n; i++) {
        if (down[i]) {
          busy = true
          // a letter at the end of a word has nothing to lean on and falls flat
          const rest = open(i) ? 86 : lean
          w[i] += 1500 * Math.sin(((a[i] + 6) * Math.PI) / 180) * dt
          a[i] += w[i] * dt
          if (a[i] >= rest) {
            // lands with one small bounce
            a[i] = rest
            w[i] = w[i] > 90 ? -w[i] * 0.22 : 0
          }
          if (!hit[i] && a[i] > TRIGGER) {
            hit[i] = 1
            push(i + dir[i], dir[i], clamp(w[i] * 0.6, 90, 260))
          }
          if (now > up[i]) down[i] = 0
        } else if (a[i] || w[i]) {
          // stand back up on a spring, rocking past upright once or twice
          w[i] += (-260 * a[i] - 18 * w[i]) * dt
          a[i] += w[i] * dt
          if (Math.abs(a[i]) < 0.05 && Math.abs(w[i]) < 2) {
            a[i] = w[i] = 0
            letters[i].style.transform = letters[i].style.transformOrigin = ''
            continue
          }
          busy = true
        } else continue
        letters[i].style.transform = `rotate(${(dir[i] * a[i]).toFixed(2)}deg)`
      }
      // a letter knocked over above has already asked for the next frame
      if (busy && !raf) raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    const onMove = (e: PointerEvent) => {
      const x0 = lastX
      const y0 = lastY
      const dx = (lastX = e.clientX) - x0
      const dy = (lastY = e.clientY) - y0
      if (!(Math.abs(dx) >= 2)) return
      // the part of the pointer's path that crossed the line of text: a fast swipe can jump right over it
      const r = el.getBoundingClientRect()
      let from = (r.left - x0) / dx
      let to = (r.right - x0) / dx
      if (from > to) [from, to] = [to, from]
      if (dy) {
        const p = (r.top - y0) / dy
        const q = (r.bottom - y0) / dy
        from = Math.max(from, Math.min(p, q))
        to = Math.min(to, Math.max(p, q))
      } else if (y0 < r.top || y0 > r.bottom) return
      from = Math.max(from, 0)
      to = Math.min(to, 1)
      if (from > to) return
      // push the first letter on the way that is still standing, in the direction of travel; the rest topple in turn
      const d = dx > 0 ? 1 : -1
      const end = at(x0 + dx * to - r.left)
      for (let i = at(x0 + dx * from - r.left); (end - i) * d >= 0; i += d) {
        if (letters[i].textContent?.trim() && push(i, d, clamp(Math.abs(dx) * 14, 110, 320))) break
      }
    }
    // a new touch starts a new path
    const onPress = (e: PointerEvent) => {
      lastX = e.clientX
      lastY = e.clientY
    }
    // a tap pushes the letter away from the side that was touched
    const onDown = (e: PointerEvent) => {
      if (e.button) return
      const x = e.clientX - el.getBoundingClientRect().left
      const i = at(x)
      push(i, x < cx[i] ? 1 : -1, 160)
    }

    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    window.addEventListener('pointermove', onMove, { passive: true })
    window.addEventListener('pointerdown', onPress, { passive: true })
    el.addEventListener('pointerdown', onDown)
    const timer = intro ? setTimeout(() => push(0, 1, 130), 700) : undefined
    return () => {
      cancelAnimationFrame(raf)
      clearTimeout(timer)
      ro.disconnect()
      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerdown', onPress)
      el.removeEventListener('pointerdown', onDown)
      for (let i = 0; i < n; i++) letters[i].style.transform = letters[i].style.transformOrigin = ''
    }
  }, [enabled, reduced, children, lean, hold, speed, intro])

  return (
    <span
      ref={root}
      dir="auto"
      className={className}
      style={{ position: 'relative', display: 'inline-block', whiteSpace: 'nowrap', ...style }}
      data-antic=""
    >
      <span style={SR_ONLY}>{children}</span>
      <span aria-hidden="true">
        {words.map((word, w) => (
          <span key={w} dir="auto">
            {word.map((c, i) => (
              <span key={i} data-l="" style={LETTER}>
                {c}
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  )
}
