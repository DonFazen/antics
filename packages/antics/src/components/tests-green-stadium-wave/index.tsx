import { Children, useEffect, useRef, type CSSProperties, type MouseEvent, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface TestsGreenStadiumWaveProps extends AnticProps {
  /** The row of status dots (or avatars, or badges). Each direct child is one seat in the stadium. */
  children: ReactNode
  /** The wave runs left to right each time this value changes (not on mount). */
  trigger?: unknown
  /** How high the seats jump: `'low'` 5px, `'medium'` 9px, `'high'` 14px and the wave comes back again. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  /** How high the seats jump, in px. Overrides the height `intensity` picks. */
  height?: number
  /** How fast the wave runs. Default 1. */
  speed?: number
  /** Let a click on a seat start a small wave from there. Default `true`. */
  interactive?: boolean
  className?: string
  style?: CSSProperties
}

const MAX_SEATS = 80
const HOP = { low: 5, medium: 9, high: 14 }
const DURATION = 460
const REACH = 4 // seats each side that join a clicked wave

/**
 * A stadium wave along a row of test dots when the whole suite goes green.
 * Click any dot to start a smaller wave from that seat.
 */
export function TestsGreenStadiumWave({
  children,
  trigger,
  intensity = 'medium',
  height,
  speed = 1,
  interactive = true,
  className,
  style,
  ...schedule
}: TestsGreenStadiumWaveProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const top = height ?? HOP[intensity]
  const pace = 1 / clamp(speed, 0.1, 10)
  const box = useRef<HTMLDivElement | null>(null)
  const seen = useRef(trigger)
  const s = useRef({ anims: [] as Animation[][] }).current

  const hop = (el: Element, i: number, h: number, delay: number) => {
    const still = 'translateY(0) scale(1,1)'
    const a = el.animate(
      reduced
        ? [{ filter: 'brightness(1)' }, { filter: 'brightness(1.5)' }, { filter: 'brightness(1)' }]
        : [
            // no start pose: it leaves from wherever the seat is, even mid-hop from the wave before
            { easing: 'cubic-bezier(.2,.7,.3,1)' },
            { transform: `translateY(${-h}px) scale(.92,1.14)`, filter: 'brightness(1.35)', offset: 0.38, easing: 'cubic-bezier(.6,0,.9,.5)' },
            { transform: 'translateY(0) scale(1.12,.86)', filter: 'brightness(1)', offset: 0.72, easing: 'ease-out' },
            { transform: still, filter: 'brightness(1)' },
          ],
      { duration: DURATION * pace, delay: delay * pace },
    )
    s.anims[i].push(a)
  }

  /** Seats within `reach` of `origin` stand up one after the other. */
  const wave = (origin: number, reach: number, height: number, back: boolean) => {
    const seats = box.current?.children
    if (!seats) return
    const n = Math.min(seats.length, MAX_SEATS)
    const step = reduced ? 0 : clamp(700 / n, 16, 70)
    for (let i = 0; i < n; i++) {
      const d = Math.abs(i - origin)
      if (d > reach) continue
      // a seat still in the air finishes its hop until the new wave takes over; hops it has not started are dropped
      s.anims[i] = (s.anims[i] ?? []).filter((a) => {
        if (a.playState === 'finished') return false
        if (Number(a.currentTime) > Number(a.effect?.getTiming().delay)) return true
        a.cancel()
        return false
      })
      hop(seats[i], i, reach < n ? height * (1 - d / (reach + 1)) : height, d * step)
      if (back && !reduced) hop(seats[i], i, height * 0.6, (n - 1) * step + DURATION + (n - 1 - i) * step)
    }
  }

  useEffect(() => {
    if (seen.current === trigger) return
    seen.current = trigger
    if (enabled) wave(0, MAX_SEATS, top, intensity === 'high')
  }, [trigger])

  useEffect(
    () => () => {
      for (const list of s.anims) list?.forEach((a) => a.cancel())
    },
    [],
  )

  const click = (e: MouseEvent) => {
    const el = box.current
    if (!enabled || !interactive || !el) return
    const seat = (e.target as Element).closest?.('[data-seat]')
    const i = seat ? Array.prototype.indexOf.call(el.children, seat) : -1
    if (i >= 0 && i < MAX_SEATS) wave(i, REACH, top * 0.8, false)
  }

  return (
    <div ref={box} className={className} data-antic="" onClick={click} style={{ display: 'inline-flex', alignItems: 'center', ...style }}>
      {Children.toArray(children).map((child, i) => (
        <span key={i} data-seat="" style={{ display: 'inline-flex', transformOrigin: '50% 100%' }}>
          {child}
        </span>
      ))}
    </div>
  )
}
