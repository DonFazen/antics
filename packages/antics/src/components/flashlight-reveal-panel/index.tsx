import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { useEnabled, useReducedMotion, type AnticProps } from '../../core'
import { isPrimaryPress } from '../../core/press'

export interface FlashlightRevealPanelProps extends AnticProps {
  /** The content kept in the dark. It stays in the page, clickable and readable by screen readers. */
  children: ReactNode
  /** Radius of the pool of light, in px. Default 90. */
  radius?: number
  /** Colour of the darkness. */
  cover?: string
  /** How dark the darkness is, 0 to 1. A little under 1 leaves a faint ghost of the content. Default 0.94. */
  dim?: number
  /** Warm tint in the middle of the light. Pass `"transparent"` for none. */
  tint?: string
  /** Where the light waits when nobody is pointing, as `[x, y]` fractions of the panel. */
  rest?: [number, number]
  className?: string
  style?: CSSProperties
}

const PULSE = 0.9 // seconds the beam stays wide after a click

/**
 * Keeps a panel in the dark except for a soft pool of light that follows the
 * pointer. Clicking widens the beam for a moment, and keyboard focus moves
 * the light onto the focused control, so nothing in the panel is out of reach.
 */
export function FlashlightRevealPanel({
  children,
  radius = 90,
  cover = '#05060a',
  dim = 0.94,
  tint = 'rgba(255,221,160,.14)',
  rest = [0.3, 0.42],
  className,
  style,
  ...schedule
}: FlashlightRevealPanelProps) {
  const enabled = useEnabled(schedule)
  const reduced = useReducedMotion()
  const root = useRef<HTMLDivElement | null>(null)
  const shade = useRef<HTMLDivElement | null>(null)
  const [rx, ry] = rest

  useEffect(() => {
    const el = root.current
    const ov = shade.current
    if (!el || !ov || !enabled) return
    let mode = 0 // 0 parked, 1 following the pointer, 2 on the focused control
    let x = 0
    let y = 0
    let r = radius
    let tx = 0
    let ty = 0
    let tr = radius
    let pulse = 0
    let raf = 0
    let last = 0

    const paint = () => {
      const css = ov.style
      css.setProperty('--ax', x.toFixed(1) + 'px')
      css.setProperty('--ay', y.toFixed(1) + 'px')
      css.setProperty('--ar', r.toFixed(1) + 'px')
    }
    const tick = (now: number) => {
      raf = 0
      const dt = Math.min((now - last) / 1000, 0.05)
      last = now
      pulse = Math.max(0, pulse - dt)
      const goal = tr * (1 + 0.7 * Math.min(1, pulse / 0.25))
      const k = reduced ? 1 : 1 - Math.exp(-dt * 14)
      x += (tx - x) * k
      y += (ty - y) * k
      r += (goal - r) * (reduced ? 1 : 1 - Math.exp(-dt * 8))
      paint()
      if (pulse > 0 || Math.abs(tx - x) + Math.abs(ty - y) + Math.abs(goal - r) > 0.25) raf = requestAnimationFrame(tick)
    }
    const wake = () => {
      if (raf) return
      last = performance.now()
      raf = requestAnimationFrame(tick)
    }
    const park = () => {
      mode = 0
      tx = ov.offsetWidth * rx
      ty = ov.offsetHeight * ry
      tr = radius
      wake()
    }
    /** Is this the control the keyboard is on, inside the panel? */
    const lit = (t: Element | null): t is Element => !!t && t !== el && el.contains(t) && t.matches(':focus-visible')
    const aim = (t: Element) => {
      const b = ov.getBoundingClientRect()
      const f = t.getBoundingClientRect()
      mode = 2
      tx = f.left + f.width / 2 - b.left
      ty = f.top + f.height / 2 - b.top
      tr = Math.max(radius, Math.hypot(f.width, f.height) / 2 + 18)
      wake()
    }
    const onMove = (e: PointerEvent) => {
      const b = ov.getBoundingClientRect()
      mode = 1
      tx = e.clientX - b.left
      ty = e.clientY - b.top
      tr = radius
      wake()
    }
    const onDown = (e: PointerEvent) => {
      onMove(e)
      if (!reduced && isPrimaryPress(e)) pulse = PULSE
    }
    const onKeys = () => {
      const t = document.activeElement
      if (lit(t)) aim(t)
    }
    const onLeave = () => {
      const t = document.activeElement
      if (lit(t)) aim(t)
      else park()
    }
    const onBlur = () => {
      if (mode === 2) park()
    }

    park()
    x = tx
    y = ty
    r = tr
    paint()
    const ro = new ResizeObserver(() => {
      if (!mode) park()
    })
    ro.observe(ov)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointerleave', onLeave)
    el.addEventListener('pointercancel', onLeave)
    el.addEventListener('focusin', onKeys)
    el.addEventListener('keydown', onKeys)
    el.addEventListener('focusout', onBlur)
    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointerleave', onLeave)
      el.removeEventListener('pointercancel', onLeave)
      el.removeEventListener('focusin', onKeys)
      el.removeEventListener('keydown', onKeys)
      el.removeEventListener('focusout', onBlur)
    }
  }, [enabled, reduced, radius, rx, ry])

  const at = 'circle at var(--ax) var(--ay)'
  return (
    <div ref={root} className={className} style={{ position: 'relative', ...style }} data-antic="">
      {children}
      {enabled && (
        <div
          ref={shade}
          aria-hidden="true"
          style={
            {
              '--ax': rx * 100 + '%',
              '--ay': ry * 100 + '%',
              '--ar': radius + 'px',
              position: 'absolute',
              inset: 0,
              zIndex: 1,
              pointerEvents: 'none',
              borderRadius: 'inherit',
              opacity: dim,
              background:
                `radial-gradient(${at}, ${tint}, transparent calc(var(--ar) * .9)), ` +
                `radial-gradient(${at}, transparent calc(var(--ar) * .3), color-mix(in srgb, ${cover} 58%, transparent) calc(var(--ar) * .68), ${cover} var(--ar))`,
            } as CSSProperties
          }
        />
      )}
    </div>
  )
}
