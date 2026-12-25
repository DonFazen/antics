import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface JellyPressButtonProps extends AnticProps {
  /** Your real button (or link). It keeps its own click, focus and keyboard behaviour. */
  children: ReactNode
  /** How far it squashes: 0 is rigid, 2 is very soft. Default 1. */
  squish?: number
  /** How long it wobbles after release: 0 settles at once, 2 is very wobbly. Default 1. */
  wobble?: number
  className?: string
  style?: CSSProperties
}

const STIFFNESS = 420 // squash spring, 1/s²
const LEAN_STIFFNESS = 300 // sideways shear spring: a different pitch, so the two wobbles drift apart
const MIN_HOLD = 90 // ms a quick tap still reads as a press

/**
 * Wrap a button and it squashes under the press and wobbles like set jelly on
 * release, leaning away from the spot that was pressed. Only the wrapper is
 * transformed, and it is transformed around the press point, so the pixel
 * under the pointer never moves and the click lands exactly as it would have.
 */
export function JellyPressButton({ children, squish = 1, wobble = 1, className, style, ...schedule }: JellyPressButtonProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const ref = useRef<HTMLSpanElement | null>(null)
  const tune = useRef({ squish, wobble })
  tune.current.squish = squish
  tune.current.wobble = wobble

  useEffect(() => {
    const el = ref.current
    if (!el || !enabled) return
    const css = el.style
    let q = 0 // squash: 0 at rest, 1 fully pressed
    let qv = 0
    let lean = 0 // shear in degrees
    let leanV = 0
    let side = 0 // where it was pressed: -1 left edge, 1 right edge
    let down = false
    let until = 0
    let raf = 0
    let last = 0

    const tick = (now: number) => {
      raf = 0
      const dt = clamp((now - last) / 1000, 0, 1 / 30)
      last = now
      const { squish, wobble } = tune.current
      const held = down || now < until
      const target = held ? 1 : 0
      // firm while a finger is on it, loose once it is let go
      const damp = held ? 30 : clamp(13 / wobble, 5, 45)
      qv += ((target - q) * STIFFNESS - qv * damp) * dt
      q += qv * dt
      leanV += (-lean * LEAN_STIFFNESS - leanV * damp * 0.7) * dt
      lean += leanV * dt

      if (Math.abs(target - q) < 0.002 && Math.abs(qv) < 0.02 && Math.abs(lean) < 0.01 && Math.abs(leanV) < 0.1) {
        if (!held) {
          q = qv = lean = leanV = 0
          css.transform = css.willChange = ''
          return
        }
        // held all the way down: nothing moves until release wakes the loop
        if (down) return
      }
      const k = q * squish
      css.transform = `rotate(${(side * k * 1.6).toFixed(3)}deg) skewX(${(lean * squish).toFixed(3)}deg) scale(${(1 + k * 0.07).toFixed(4)},${(1 - k * 0.14).toFixed(4)})`
      raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }

    /** Start a press at a viewport point, or at the centre for the keyboard. */
    const press = (x?: number, y?: number) => {
      if (down) return
      down = true
      if (reduced) {
        css.filter = 'brightness(.88)'
        return
      }
      const r = el.getBoundingClientRect()
      const w = el.offsetWidth
      const h = el.offsetHeight
      const ox = x == null ? w / 2 : clamp(x - r.left, 0, w)
      const oy = y == null ? h / 2 : clamp(y - r.top, 0, h)
      side = w ? (ox / w) * 2 - 1 : 0
      css.transformOrigin = `${ox}px ${oy}px`
      css.willChange = 'transform'
      until = performance.now() + MIN_HOLD
      qv += 6
      leanV -= side * 40
      wake()
    }
    const release = () => {
      if (!down) return
      down = false
      if (reduced) {
        css.filter = ''
        return
      }
      leanV += side * 110
      wake()
    }

    const onDown = (e: PointerEvent) => {
      if (e.button || (e.target as Element).closest?.(':disabled')) return
      press(e.clientX, e.clientY)
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.repeat && (e.key === ' ' || e.key === 'Enter')) press()
    }

    el.addEventListener('pointerdown', onDown)
    el.addEventListener('keydown', onKeyDown)
    el.addEventListener('keyup', release)
    el.addEventListener('focusout', release)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    window.addEventListener('blur', release)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('keydown', onKeyDown)
      el.removeEventListener('keyup', release)
      el.removeEventListener('focusout', release)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      window.removeEventListener('blur', release)
      css.transform = css.transformOrigin = css.willChange = css.filter = ''
    }
  }, [enabled, reduced])

  return (
    <span ref={ref} className={className} style={{ display: 'inline-flex', ...style }} data-antic="">
      {children}
    </span>
  )
}
