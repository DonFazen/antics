import { Fragment, useEffect, useRef, type CSSProperties, type KeyboardEvent } from 'react'
import { useEnabled, useReducedMotion, type AnticProps } from '../../core'
import { isPrimaryPress } from '../../core/press'

export interface CounterOdometerRollProps extends AnticProps {
  /** The number to show (a non-negative whole number). Changing it rolls the wheels. */
  value: number
  /** Every multiple of this is a milestone: all wheels roll over together and the counter bounces. `0` turns milestones off. Default 100. */
  milestone?: number
  /** How big a milestone feels: a bounce only, one full turn, or two turns and a bigger bounce. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  /** Minimum number of wheels; shorter numbers are padded with zeros. Default 1. */
  digits?: number
  /** Thousands separator. Pass `''` for none. Default `','`. */
  separator?: string
  /** Colour the digits flash at a milestone. Default a warm gold. */
  glow?: string
  /** Let the user spin the wheels (click a wheel, or focus the counter and press Enter). Default true. */
  interactive?: boolean
  className?: string
  style?: CSSProperties
}

const CELL = 1.3 // height of one digit, in em
const COPIES = 4 // the 0-9 strip is repeated so a wheel can roll forward up to two extra turns
const STRIP = Array.from({ length: COPIES * 10 }, (_, i) => i % 10).join('\n')
const TURNS = { low: 0, medium: 1, high: 2 }
const BOUNCE = { low: 0.04, medium: 0.08, high: 0.13 }
const TICK = 'cubic-bezier(.3,1.45,.5,1)' // a short step lands with a small overshoot
const SPIN = 'cubic-bezier(.2,.75,.25,1.03)' // a long roll coasts in and clunks

/**
 * Roll one wheel to `to` from wherever it is right now, even mid-roll.
 * Wheels turn forward when counting up and back when counting down.
 * Returns how long the roll takes, in ms.
 */
function roll(strip: HTMLElement, to: number, turns: number, back: boolean, animate: boolean, delay = 0): number {
  const cell = strip.offsetHeight / (COPIES * 10)
  let at = cell ? -new DOMMatrixReadOnly(getComputedStyle(strip).transform).f / cell : to
  at = ((at % 10) + 10) % 10
  if (Math.abs(at - Math.round(at)) < 0.02) at = Math.round(at) % 10
  let d = (((to - at) % 10) + 10) % 10
  if (back && d) d -= 10
  // a wheel caught in the small overshoot past its digit eases back; it does not go all the way round
  if (Math.abs(d) > 9.4) d -= Math.sign(d) * 10
  d += turns * 10
  const from = d < 0 ? at + 10 : at
  const ms = animate && d ? (turns ? 550 + turns * 300 : 260 + 50 * Math.abs(d)) : 0
  const st = strip.style
  st.transition = 'none'
  st.transform = `translateY(${-(ms ? from : to) * CELL}em)`
  if (ms) {
    void strip.offsetHeight // commit the start position before animating away from it
    st.transition = `transform ${ms}ms ${Math.abs(d) > 2 ? SPIN : TICK} ${delay}ms`
    st.transform = `translateY(${-(from + d) * CELL}em)`
  }
  return ms + delay
}

/**
 * A stat whose digits roll like a mechanical odometer. At each milestone every
 * wheel rolls over together and the counter lands with a bounce. Click a wheel
 * to spin it; it always comes back to the true value.
 */
export function CounterOdometerRoll({
  value,
  milestone = 100,
  intensity = 'medium',
  digits = 1,
  separator = ',',
  glow = '#ffc94a',
  interactive = true,
  className,
  style,
  ...schedule
}: CounterOdometerRollProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const root = useRef<HTMLSpanElement | null>(null)
  const prev = useRef<number | null>(null)
  const clunk = useRef<Animation | null>(null)
  /** The digit each wheel was first rendered at, so React never moves a wheel itself. */
  const start = useRef<Record<number, number>>({}).current

  const v = Math.max(0, Math.floor(value)) || 0
  const text = String(v).padStart(digits, '0')
  const n = text.length
  const playful = interactive && enabled && !reduced

  const strips = () => root.current?.querySelectorAll<HTMLElement>('[data-wheel]>span') ?? []

  useEffect(() => {
    const el = root.current
    if (!el) return
    const was = prev.current
    prev.current = v
    const animate = enabled && !reduced && was !== null && was !== v
    const hit = animate && was !== null && milestone > 0 && v > was && Math.floor(v / milestone) > Math.floor(was / milestone)
    let ms = 0
    strips().forEach((strip, i) => {
      ms = Math.max(ms, roll(strip, +text[i], hit ? TURNS[intensity] : 0, animate && was !== null && v < was, animate))
    })
    // a new milestone replaces the last clunk, and counting back down calls it off
    if (hit || (was !== null && v < was)) clunk.current?.cancel()
    if (hit && el.animate) {
      // the clunk: squash down as the wheels land, spring up, settle
      const b = BOUNCE[intensity]
      clunk.current = el.animate(
        [
          { transform: 'none' },
          { transform: `translateY(${b}em) scale(${1 + b},${1 - b})`, color: glow, offset: 0.3 },
          { transform: `translateY(${-b / 2}em) scale(${1 - b / 3},${1 + b / 3})`, offset: 0.62 },
          { transform: 'none' },
        ],
        { duration: 480, delay: ms * 0.72, easing: 'ease-out' },
      )
    }
  }, [v, n, enabled, reduced])

  const spin = (strip: HTMLElement, to: number, delay = 0) => {
    if (playful) roll(strip, to, Math.random() < 0.4 ? 2 : 1, false, true, delay)
  }

  const onKey = (e: KeyboardEvent) => {
    if (e.key !== 'Enter' && e.key !== ' ') return
    e.preventDefault()
    strips().forEach((strip, i) => spin(strip, +text[i], (n - 1 - i) * 70))
  }

  return (
    <span
      ref={root}
      role="img"
      aria-label={String(v)}
      tabIndex={playful ? 0 : undefined}
      onKeyDown={playful ? onKey : undefined}
      className={className}
      data-antic=""
      style={{
        display: 'inline-flex',
        verticalAlign: 'middle',
        lineHeight: CELL,
        fontVariantNumeric: 'tabular-nums',
        transformOrigin: '50% 100%',
        ...style,
      }}
    >
      {Array.from(text, (ch, i) => {
        const place = n - 1 - i // 0 is the ones wheel, so wheels keep their identity as digits are added
        if (!(place in start)) start[place] = prev.current === null ? +ch : 0
        const fade = 'linear-gradient(transparent,#000 14%,#000 86%,transparent)'
        return (
          <Fragment key={place}>
            <span
              data-wheel=""
              aria-hidden="true"
              onPointerDown={(e) => isPrimaryPress(e) && spin(e.currentTarget.firstElementChild as HTMLElement, +ch)}
              style={{
                display: 'block',
                height: `${CELL}em`,
                overflow: 'hidden',
                userSelect: 'none',
                WebkitUserSelect: 'none',
                cursor: playful ? 'pointer' : undefined,
                maskImage: fade,
                WebkitMaskImage: fade,
              }}
            >
              <span style={{ display: 'block', whiteSpace: 'pre', textAlign: 'center', transform: `translateY(${-start[place] * CELL}em)` }}>
                {STRIP}
              </span>
            </span>
            {separator && place && place % 3 === 0 ? <span aria-hidden="true">{separator}</span> : null}
          </Fragment>
        )
      })}
    </span>
  )
}
