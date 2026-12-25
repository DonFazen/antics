import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { clamp, prefersReducedMotion, useEnabled, type AnticProps } from '../../core'

export interface CrookedFrameFixProps extends AnticProps {
  /** The card or image that hangs askew. It keeps every click and keystroke. */
  children: ReactNode
  /** How crooked it hangs, in degrees. Negative leans left. Default -4. */
  tilt?: number
  /** Seconds a straightened frame stays level before it slips again. 0 never slips. Default 45. */
  slipAfter?: number
  /** How close to level, in degrees, counts as straight. Default 1.2. */
  tolerance?: number
  /** Called when the frame is let go level. */
  onLevel?: () => void
  /** Colour of the hanging wire and the corner grips. */
  wire?: string
  /** Colour of the spirit level. It turns green when the frame is straight. */
  level?: string
  className?: string
  style?: CSSProperties
}

const NAIL = 24 // the nail sits this far above the frame's top edge
const LIMIT = 15 // degrees it can be turned either way
const DEG = 180 / Math.PI

/**
 * Hangs what you wrap from a single nail, slightly askew. Drag a bottom corner
 * to straighten it against the little spirit level; let go off-level and it
 * swings back crooked, and a straightened frame slowly slips again.
 */
export function CrookedFrameFix({
  children,
  tilt = -4,
  slipAfter = 45,
  tolerance = 1.2,
  onLevel,
  wire = '#8b93a7',
  level = '#e9c54a',
  className,
  style,
  ...schedule
}: CrookedFrameFixProps) {
  const enabled = useEnabled(schedule)
  const [straight, setStraight] = useState(false)
  const host = useRef<HTMLDivElement | null>(null)
  const frame = useRef<HTMLDivElement | null>(null)
  const bubble = useRef<HTMLSpanElement | null>(null)
  const grip = useRef<HTMLSpanElement | null>(null)
  const s = useRef({ a: 0, v: 0, rest: 0, raf: 0, last: 0, timer: 0, drag: false, start: 0, ok: false }).current
  const live = useRef({ tilt, slipAfter, onLevel })
  live.current = { tilt, slipAfter, onLevel }

  const show = () => {
    if (frame.current) frame.current.style.transform = s.a ? `rotate(${s.a}deg)` : ''
    // the bubble floats to the high side
    if (bubble.current) bubble.current.style.transform = `translateX(${clamp(-s.a * 2.5, -10, 10)}px)`
    grip.current?.setAttribute('aria-valuenow', s.a.toFixed(1))
  }

  const tick = (now: number) => {
    const dt = clamp((now - s.last) / 1000, 0, 0.033)
    s.last = now
    // a lightly damped pendulum about its resting angle
    s.v += ((s.rest - s.a) * 70 - s.v * 2.6) * dt
    s.a += s.v * dt
    const settled = Math.abs(s.v) < 0.08 && Math.abs(s.rest - s.a) < 0.03
    if (settled) s.a = s.rest
    show()
    s.raf = settled ? 0 : requestAnimationFrame(tick)
  }

  /** Let the frame swing to `rest` degrees. */
  const swing = (rest: number) => {
    s.rest = rest
    if (prefersReducedMotion()) {
      s.a = rest
      s.v = 0
      return show()
    }
    if (!s.raf) {
      s.last = performance.now()
      s.raf = requestAnimationFrame(tick)
    }
  }

  /** Hang it straight, then let it slip to the other side after a while. */
  const fix = () => {
    setStraight(true)
    swing(0)
    if (!s.ok) live.current.onLevel?.() // a nudge that ends level again is not a new win
    s.ok = true
    const { slipAfter, tilt } = live.current
    clearTimeout(s.timer)
    if (slipAfter > 0) {
      s.timer = window.setTimeout(() => {
        s.ok = false
        setStraight(false)
        swing(tilt)
      }, slipAfter * 1000)
    }
  }

  /** Called when the user lets go (pointer or keys): level enough holds, anything else falls back crooked. */
  const release = () => {
    if (Math.abs(s.a) <= tolerance) return fix()
    s.ok = false
    const crook = Math.abs(live.current.tilt)
    swing(s.a < 0 ? -crook : crook)
  }

  const hold = () => {
    cancelAnimationFrame(s.raf)
    clearTimeout(s.timer)
    s.raf = s.v = 0
    setStraight(false)
  }

  useEffect(() => {
    if (!enabled) return
    s.a = s.rest = tilt
    show()
    return () => {
      cancelAnimationFrame(s.raf)
      clearTimeout(s.timer)
      s.raf = s.a = s.v = 0
      s.drag = s.ok = false
      show()
      setStraight(false)
    }
  }, [enabled, tilt])

  /** Angle of the pointer as seen from the nail, in degrees. */
  const bearing = (e: PointerEvent) => {
    const r = host.current!.getBoundingClientRect()
    return Math.atan2(e.clientY - (r.top - NAIL), e.clientX - (r.left + r.width / 2)) * DEG
  }
  const down = (e: PointerEvent<HTMLSpanElement>) => {
    if (e.button) return
    e.preventDefault()
    e.currentTarget.setPointerCapture(e.pointerId)
    hold()
    s.drag = true
    s.start = bearing(e) - s.a
  }
  const move = (e: PointerEvent) => {
    if (!s.drag) return
    // the short way round, so a drag up past the nail does not flip it over
    const turn = bearing(e) - s.start
    s.a = clamp(turn - 360 * Math.round(turn / 360), -LIMIT, LIMIT)
    show()
  }
  const up = () => {
    if (!s.drag) return
    s.drag = false
    release()
  }
  const key = (e: KeyboardEvent) => {
    const step = e.key === 'ArrowLeft' || e.key === 'ArrowDown' ? -0.5 : e.key === 'ArrowRight' || e.key === 'ArrowUp' ? 0.5 : 0
    if (!step) return
    e.preventDefault()
    hold()
    s.a = clamp(Math.round((s.a + step) * 2) / 2, -LIMIT, LIMIT)
    show()
    if (!s.a) fix()
  }

  const corner = (right: boolean) => (
    <span
      ref={right ? grip : undefined}
      role={right ? 'slider' : undefined}
      tabIndex={right ? 0 : undefined}
      aria-hidden={right ? undefined : true}
      aria-label={right ? 'Straighten the frame' : undefined}
      aria-valuemin={right ? -LIMIT : undefined}
      aria-valuemax={right ? LIMIT : undefined}
      aria-valuenow={right ? 0 : undefined}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
      onKeyDown={right ? key : undefined}
      onBlur={right ? () => !s.raf && s.a !== s.rest && release() : undefined}
      style={{
        position: 'absolute',
        bottom: -9,
        [right ? 'right' : 'left']: -9,
        width: 20,
        height: 20,
        boxSizing: 'border-box',
        borderBottom: `3px solid ${wire}`,
        [right ? 'borderRight' : 'borderLeft']: `3px solid ${wire}`,
        borderRadius: right ? '0 0 7px 0' : '0 0 0 7px',
        cursor: 'grab',
        touchAction: 'none',
        userSelect: 'none',
        zIndex: 2,
      }}
    />
  )

  return (
    <div ref={host} className={className} data-antic="" style={{ position: 'relative', display: 'inline-block', ...style }}>
      <div ref={frame} style={{ position: 'relative', transformOrigin: `50% -${NAIL}px` }}>
        {enabled && (
          <svg
            aria-hidden="true"
            viewBox="0 0 100 24"
            preserveAspectRatio="none"
            style={{ position: 'absolute', left: '14%', top: -NAIL, width: '72%', height: NAIL, overflow: 'visible', pointerEvents: 'none' }}
          >
            <path d="M0 24 50 0 100 24" fill="none" stroke={wire} strokeWidth="1.5" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        {children}
        {enabled && (
          <>
            {/* the spirit level resting on the top edge */}
            <span
              aria-hidden="true"
              style={{
                position: 'absolute',
                left: '50%',
                top: -13,
                width: 46,
                height: 12,
                marginLeft: -23,
                borderRadius: 3,
                background: straight ? '#4ade80' : level,
                transition: 'background .25s',
                boxShadow: '0 1px 2px rgba(0,0,0,.45)',
                pointerEvents: 'none',
              }}
            >
              <span style={{ position: 'absolute', inset: '2px 8px', borderRadius: 9, background: '#e4f5c4', overflow: 'hidden' }}>
                <span
                  ref={bubble}
                  style={{
                    position: 'absolute',
                    left: '50%',
                    top: 1,
                    width: 8,
                    height: 6,
                    marginLeft: -4,
                    borderRadius: '50%',
                    background: '#fff',
                    boxShadow: '0 0 0 1.5px rgba(20,40,10,.6)',
                  }}
                />
                <span style={{ position: 'absolute', left: '50%', top: 0, bottom: 0, width: 1, marginLeft: -0.5, boxShadow: '-6px 0 rgba(20,40,10,.5),6px 0 rgba(20,40,10,.5)' }} />
              </span>
            </span>
            {corner(false)}
            {corner(true)}
          </>
        )}
      </div>
      {enabled && (
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            top: -NAIL - 4,
            width: 8,
            height: 8,
            marginLeft: -4,
            borderRadius: '50%',
            background: 'radial-gradient(circle at 35% 30%,#fff,#aab1c0 55%,#5b6272)',
            boxShadow: '0 1px 2px rgba(0,0,0,.5)',
            pointerEvents: 'none',
          }}
        />
      )}
    </div>
  )
}
