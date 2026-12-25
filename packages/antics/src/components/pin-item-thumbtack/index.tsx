import { useEffect, useRef, type CSSProperties, type MouseEvent as ReactMouseEvent, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react'
import { clamp, useEnabled, useReducedMotion, type AnticProps } from '../../core'

export interface PinItemThumbtackProps extends AnticProps {
  /** The card or note that gets pinned. */
  children: ReactNode
  /** Is the item pinned? The tack is pushed in when this turns true and pulled out when it turns false. */
  pinned: boolean
  /** Where the tack goes along the top edge, 0 (left) to 1 (right). Default 0.5. */
  position?: number
  /** How far below the top edge the tack sits, in px. Default 11. */
  inset?: number
  /** Tack colour. Default red. */
  color?: string
  /** How far the card swings when the tack goes in. Default `'medium'`. */
  intensity?: 'low' | 'medium' | 'high'
  className?: string
  style?: CSSProperties
}

const SWING = { low: 1.2, medium: 2.4, high: 4.5 } // degrees
const STIFF = 70 // spring pulling the card back to plumb
const DAMP = 2.3
const LOOSE = 9 // damping once the tack is out: the card just drops back into place
const GRIP = 40 // px from a bottom corner that count as "the corner"
const LIMIT = 14 // degrees the card can be pulled

/**
 * Pushes a thumbtack into a card when it is pinned. The card dips under the
 * push and swings from the tack until it settles. Drag a bottom corner to
 * swing it yourself.
 */
export function PinItemThumbtack({
  children,
  pinned,
  position = 0.5,
  inset = 11,
  color = '#e5484d',
  intensity = 'medium',
  className,
  style,
  ...schedule
}: PinItemThumbtackProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const host = useRef<HTMLDivElement | null>(null)
  const card = useRef<HTMLDivElement | null>(null)
  const tack = useRef<HTMLSpanElement | null>(null)
  const s = useRef({
    a: 0, // angle, degrees
    w: 0, // angular speed, degrees per second
    dip: 0, // 1 right after a push, decays to 0
    raf: 0,
    last: 0,
    timer: 0,
    was: null as boolean | null,
    /** 0 idle, 1 pressed on a corner, 2 swinging it. */
    drag: 0,
    grab: 0,
    from: 0,
    sx: 0,
    sy: 0,
    stamp: 0,
    /** The tack is in. */
    held: false,
    release: null as (() => void) | null,
    anim: null as Animation | null,
  }).current
  const live = enabled && pinned && !reduced
  s.held = live

  const apply = () => {
    if (card.current) card.current.style.transform = s.a || s.dip ? `translateY(${s.dip * 3}px) rotate(${s.a}deg)` : ''
  }

  const tick = (now: number) => {
    s.raf = 0
    if (s.drag === 2) return // the pointer drives the card; nothing to simulate
    const dt = Math.min((now - s.last) / 1000, 0.05)
    s.last = now
    s.w += (-STIFF * s.a - (s.held ? DAMP : LOOSE) * s.w) * dt
    s.a += s.w * dt
    s.dip *= Math.exp(-9 * dt)
    if (Math.abs(s.a) < 0.03 && Math.abs(s.w) < 0.4 && s.dip < 0.02) s.a = s.w = s.dip = 0
    else run()
    apply()
  }
  const run = () => {
    if (s.raf) return
    s.last = performance.now()
    s.raf = requestAnimationFrame(tick)
  }

  /** Angle of the pointer as seen from the tack, in degrees. */
  const bearing = (e: PointerEvent) => {
    const r = host.current!.getBoundingClientRect()
    return (Math.atan2(e.clientY - r.top - inset, e.clientX - r.left - r.width * position) * 180) / Math.PI
  }
  const onCorner = (e: ReactMouseEvent) => {
    // buttons and fields near a corner keep their presses
    if ((e.target as Element).closest('a,button,input,select,textarea,label,[contenteditable]')) return false
    const r = host.current!.getBoundingClientRect()
    // turn the point back by the card's angle, so the corner is where it looks to be mid-swing
    const t = (-s.a * Math.PI) / 180
    const dx = e.clientX - r.left - r.width * position
    const dy = e.clientY - r.top - inset
    const x = dx * Math.cos(t) - dy * Math.sin(t) + r.width * position
    const y = dx * Math.sin(t) + dy * Math.cos(t) + inset
    return r.height - y < GRIP && (x < GRIP || x > r.width - GRIP)
  }

  const down = (e: ReactPointerEvent) => {
    if (!live || e.button || !onCorner(e)) return
    s.drag = 1
    s.sx = e.clientX
    s.sy = e.clientY
    // follow the press on the window: a fast pull can be off the card before its first move arrives
    s.release?.()
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    s.release = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      s.release = null
    }
  }
  const hover = (e: ReactPointerEvent) => {
    if (!s.drag && host.current) host.current.style.cursor = live && onCorner(e) ? 'grab' : ''
  }
  const move = (e: PointerEvent) => {
    const el = host.current
    if (!el || !s.drag) return
    if (!e.buttons) return up()
    const now = performance.now()
    if (s.drag === 1) {
      if (Math.hypot(e.clientX - s.sx, e.clientY - s.sy) < 4) return
      s.drag = 2
      s.grab = bearing(e)
      s.from = s.a
      s.stamp = now
      el.style.cursor = 'grabbing'
      el.style.userSelect = 'none'
      try {
        el.setPointerCapture(e.pointerId)
      } catch {
        /* the pointer is already gone */
      }
    }
    const a = clamp(s.from + bearing(e) - s.grab, -LIMIT, LIMIT)
    const dt = Math.max(now - s.stamp, 8) / 1000
    s.w = clamp(s.w * 0.5 + ((a - s.a) / dt) * 0.5, -160, 160)
    s.a = a
    s.stamp = now
    apply()
  }
  const up = () => {
    const el = host.current
    const swung = s.drag === 2
    s.drag = 0
    s.release?.()
    if (el) el.style.cursor = el.style.userSelect = ''
    if (swung) {
      if (performance.now() - s.stamp > 90) s.w = 0 // held still before letting go
      run()
    }
  }

  useEffect(() => {
    const t = tack.current
    if (enabled && s.was !== null && s.was !== pinned && !reduced && t) {
      s.anim?.cancel()
      clearTimeout(s.timer)
      if (pinned) {
        s.anim = t.animate(
          [
            { transform: 'translateY(-22px) scale(1.6)', opacity: 0, easing: 'cubic-bezier(.5,0,1,.7)' },
            { transform: 'translateY(0) scale(.8)', opacity: 1, offset: 0.6, easing: 'ease-out' },
            { transform: 'translateY(0) scale(1)', opacity: 1 },
          ],
          { duration: 260 },
        )
        // the push lands: the card dips and is knocked off plumb
        s.timer = window.setTimeout(() => {
          s.dip = 1
          s.w += (s.a < 0 || (!s.a && Math.random() < 0.5) ? -1 : 1) * SWING[intensity] * Math.sqrt(STIFF) * 1.15
          run()
        }, 150)
      } else {
        s.anim = t.animate(
          [
            { transform: 'translateY(0) scale(1)', opacity: 1 },
            { transform: 'translateY(-18px) scale(1.45)', opacity: 0 },
          ],
          { duration: 200, easing: 'ease-in' },
        )
        up()
        s.dip = 0.6
        run()
      }
    }
    s.was = enabled ? pinned : null
    if (!live) {
      // nothing holds the card off plumb any more
      s.drag = 0
      s.release?.()
      if (reduced || !enabled) s.a = s.w = s.dip = 0
      apply()
      if (s.a) run()
    }
  }, [pinned, enabled, reduced])

  useEffect(
    () => () => {
      cancelAnimationFrame(s.raf)
      clearTimeout(s.timer)
      s.anim?.cancel()
      s.release?.()
    },
    [],
  )

  return (
    <div
      ref={host}
      className={className}
      data-antic=""
      onPointerDown={down}
      onPointerMove={hover}
      // pulling a corner must not start a text selection
      onMouseDown={(e) => live && !e.button && onCorner(e) && e.preventDefault()}
      style={{ position: 'relative', ...(live ? { touchAction: 'pan-y' } : null), ...style }}
    >
      <div ref={card} style={{ transformOrigin: `${position * 100}% ${inset}px` }}>
        {children}
      </div>
      <span
        ref={tack}
        aria-hidden="true"
        style={{
          position: 'absolute',
          left: `${position * 100}%`,
          top: inset,
          width: 16,
          height: 16,
          margin: '-8px 0 0 -8px',
          borderRadius: '50%',
          background: `radial-gradient(circle at 36% 30%,rgba(255,255,255,.75) 0 9%,transparent 26%),radial-gradient(circle,${color} 0 54%,color-mix(in srgb,${color} 62%,#000) 58%)`,
          boxShadow: '1px 3px 4px rgba(0,0,0,.45)',
          pointerEvents: 'none',
          opacity: enabled && pinned ? 1 : 0,
        }}
      />
    </div>
  )
}
