import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface BalloonHoldButtonProps extends AnticProps {
  /** Label of the button. */
  children?: ReactNode
  /** Held all the way: the action is confirmed. */
  onConfirm?: () => void
  /** Let go too early. `progress` is how far it got, 0 to 1. */
  onCancel?: (progress: number) => void
  /** Label for a moment after it has burst. Default `'Done'`. */
  doneLabel?: ReactNode
  /** Balloon colour. */
  color?: string
  /** Label colour. */
  textColor?: string
  /** Seconds of holding to confirm. Default 1.6. */
  duration?: number
  /** Diameter of the full balloon in px. Default 190. */
  fullSize?: number
  disabled?: boolean
  className?: string
  style?: CSSProperties
}

interface Bit {
  x: number
  y: number
  vx: number
  vy: number
  a: number
  va: number
  r: number
  life: number
  /** A shred of rubber, or a puff of air. */
  air: boolean
}

/**
 * Hold to confirm, by blowing up a balloon. The button swells while you hold
 * it, strains, and bursts at full size: confirmed. Let go early and the air
 * rushes out, sputtering it back to where it was.
 */
export function BalloonHoldButton({
  children = 'Hold to delete',
  onConfirm,
  onCancel,
  doneLabel = 'Done',
  color = '#ff4f6d',
  textColor = '#ffffff',
  duration = 1.6,
  fullSize = 190,
  disabled,
  className,
  style,
  ...schedule
}: BalloonHoldButtonProps) {
  const enabled = useEnabled(schedule)
  const btn = useRef<HTMLButtonElement | null>(null)
  const label = useRef<HTMLSpanElement | null>(null)
  const [done, setDone] = useState(false)
  const s = useRef({ p: 0, held: false, leak: 0, fresh: 1, bits: [] as Bit[], flash: 0, t: 0, rest: 0 }).current
  const say = useRef({ onConfirm, onCancel })
  say.current = { onConfirm, onCancel }
  const bleed = Math.ceil(fullSize * 0.62 + 26)

  const burst = (w: number, h: number, reduced: boolean) => {
    s.p = s.leak = 0
    s.held = false
    s.rest = 1.5
    if (!reduced) {
      s.fresh = 0
      s.flash = 1
      for (let i = 0; i < 34; i++) {
        const a = rand(0, TAU)
        const v = rand(140, 620)
        const d = fullSize * rand(0.2, 0.46)
        s.bits.push({ x: w / 2 + Math.cos(a) * d, y: h / 2 + Math.sin(a) * d, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 90, a: rand(0, TAU), va: rand(-14, 14), r: rand(5, 15), life: rand(0.7, 1.15), air: false })
      }
    }
    setDone(true)
    say.current.onConfirm?.()
  }

  const draw = ({ ctx, w, h, dt, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    const bw = w - bleed * 2
    const bh = h - bleed * 2
    if (bw < 10 || bh < 10) return false // hidden, or not resized to a new prop yet
    s.t += dt
    if (s.held) {
      s.p = Math.min(1, s.p + dt / Math.max(0.1, duration))
      if (s.p >= 1) burst(w, h, reduced)
    } else if (s.p > 0) {
      // the more air in it, the harder it blows
      s.p = Math.max(0, s.p - dt * (0.75 + s.p * 0.9))
      s.leak = s.p > 0 ? 1 : 0
    }
    if (s.rest > 0) {
      s.rest -= dt
      if (s.rest <= 0) setDone(false)
    }
    s.fresh = reduced ? 1 : Math.min(1, s.fresh + dt * 2.6)

    const p = reduced ? 0 : 1 - (1 - s.p) ** 1.7
    const strain = clamp((s.p - 0.72) / 0.28, 0, 1)
    // straining near the end; whipping about when it leaks
    const shake = s.leak && !reduced ? s.p : 0
    const ox = Math.sin(s.t * 47) * 13 * shake + Math.sin(s.t * 70) * 1.8 * strain * (s.held ? 1 : 0)
    const oy = Math.cos(s.t * 39) * 9 * shake - p * 6
    const tilt = Math.sin(s.t * 31) * 0.28 * shake + Math.sin(s.t * 3) * 0.02 * p
    const breath = s.held ? 1 + Math.sin(s.t * 11) * 0.012 : 1
    const back = s.fresh < 1 ? 1 + 2.4 * (s.fresh - 1) ** 3 + 1.4 * (s.fresh - 1) ** 2 : 1 // drops in with a little overshoot
    const A = lerp(bw / 2, fullSize * 0.46, p) * breath
    const B = lerp(bh / 2, fullSize * 0.5, p) / breath
    const egg = Math.min(1, p * 1.9)
    const r = Math.min(14, B)

    if (s.fresh > 0) {
      ctx.save()
      ctx.translate(w / 2 + ox, h / 2 + oy)
      ctx.rotate(tilt)
      ctx.scale(back, back)
      const shape = () => {
        ctx.beginPath()
        for (let i = 0; i <= 120; i++) {
          const a = (i / 120) * TAU
          const c = Math.cos(a)
          const n = Math.sin(a)
          // a rounded box that turns into an egg with a drawn-in neck
          const neck = n > 0 ? 1 - p * 0.16 * n ** 3 : 1
          const X = lerp(clamp(c * 7, -1, 1) * (A - r) + c * r, c * A, egg)
          const Y = lerp(clamp(n * 7, -1, 1) * (B - r) + n * r, n * B, egg)
          ctx.lineTo(X * neck, Y * (n > 0 ? 1 + p * 0.07 : 1))
        }
        ctx.closePath()
      }
      const low = B * (1 + p * 0.07)
      if (p > 0.02) {
        // the knot
        ctx.fillStyle = `color-mix(in srgb,${color},#000 30%)`
        ctx.beginPath()
        ctx.moveTo(0, low - 4)
        ctx.lineTo(9 * Math.min(1, p * 3), low + 11 * Math.min(1, p * 3))
        ctx.quadraticCurveTo(0, low + 7 * Math.min(1, p * 3), -9 * Math.min(1, p * 3), low + 11 * Math.min(1, p * 3))
        ctx.closePath()
        ctx.fill()
      }
      ctx.shadowColor = 'rgba(0,0,0,.4)'
      ctx.shadowBlur = 10 + p * 24
      ctx.shadowOffsetY = 4 + p * 14
      const thin = p * 26 // stretched rubber is paler
      const g = ctx.createRadialGradient(-A * 0.35, -B * 0.45, Math.min(A, B) * 0.05, 0, 0, Math.max(A, B) * 1.12)
      g.addColorStop(0, `color-mix(in srgb,${color},#fff ${(26 + thin).toFixed(0)}%)`)
      g.addColorStop(0.45, `color-mix(in srgb,${color},#fff ${(thin * 0.4).toFixed(0)}%)`)
      g.addColorStop(1, `color-mix(in srgb,${color},#000 26%)`)
      ctx.fillStyle = g
      shape()
      ctx.fill()
      ctx.shadowColor = 'transparent'
      if (reduced && s.p > 0) {
        // no swelling: it fills up from the left instead
        ctx.save()
        shape()
        ctx.clip()
        ctx.fillStyle = 'rgba(255,255,255,.35)'
        ctx.fillRect(-A, -B, A * 2 * s.p, B * 2)
        ctx.restore()
      }
      // window light
      ctx.save()
      shape()
      ctx.clip()
      ctx.fillStyle = `rgba(255,255,255,${(0.2 + p * 0.38).toFixed(3)})`
      ctx.beginPath()
      if (p < 0.15) ctx.ellipse(0, -B * 1.02, A * 0.94, B * 0.62, 0, 0, TAU)
      else ctx.ellipse(-A * 0.45, -B * 0.5, A * 0.15, B * 0.25, 0.62, 0, TAU)
      ctx.fill()
      ctx.restore()
      ctx.restore()

      if (shake && s.bits.length < 60) {
        s.bits.push({ x: w / 2 + ox + rand(-4, 4), y: h / 2 + oy + low + 10, vx: rand(-110, 110) - ox * 6, vy: rand(120, 330), a: 0, va: 0, r: rand(3, 8) * (0.5 + s.p), life: 0.42, air: true })
      }
    }

    if (s.flash > 0) {
      ctx.strokeStyle = '#fff'
      ctx.globalAlpha = s.flash
      ctx.lineWidth = 5 * s.flash
      ctx.beginPath()
      const r = fullSize * (0.72 - s.flash * 0.26)
      for (let i = 0; i < 14; i++) {
        const a = (i * TAU) / 14
        ctx.moveTo(w / 2 + Math.cos(a) * (r - 16 * s.flash), h / 2 + Math.sin(a) * (r - 16 * s.flash))
        ctx.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r)
      }
      ctx.stroke()
      s.flash -= dt * 4
    }
    for (let i = s.bits.length - 1; i >= 0; i--) {
      const b = s.bits[i]
      b.life -= dt
      if (b.life <= 0) {
        s.bits.splice(i, 1)
        continue
      }
      const drag = Math.exp(-dt * (b.air ? 4 : 2.2))
      b.vx *= drag
      b.vy = b.vy * drag + (b.air ? -60 : 950) * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      b.a += b.va * dt
      ctx.save()
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a)
      ctx.globalAlpha = Math.min(1, b.life * (b.air ? 1.2 : 3))
      if (b.air) {
        ctx.fillStyle = 'rgba(255,255,255,.75)'
        ctx.beginPath()
        ctx.arc(0, 0, b.r * (1.7 - b.life * 1.6), 0, TAU)
      } else {
        // a curled scrap of rubber
        ctx.fillStyle = i % 3 ? color : `color-mix(in srgb,${color},#000 28%)`
        ctx.beginPath()
        ctx.moveTo(-b.r, 0)
        ctx.quadraticCurveTo(-b.r * 0.2, -b.r * 1.1, b.r, -b.r * 0.2)
        ctx.quadraticCurveTo(b.r * 0.1, -b.r * 0.1, b.r * 0.3, b.r * 0.6)
        ctx.quadraticCurveTo(-b.r * 0.3, b.r * 0.1, -b.r, 0)
      }
      ctx.fill()
      ctx.restore()
    }
    ctx.globalAlpha = 1
    if (label.current) {
      const k = (1 + p * 0.32) * (s.fresh < 1 ? back : 1)
      label.current.style.transform = p || s.fresh < 1 ? `translate(${ox.toFixed(1)}px,${oy.toFixed(1)}px) rotate(${tilt.toFixed(3)}rad) scale(${Math.max(0, k).toFixed(3)})` : ''
    }
    return s.held || s.p > 0 || s.rest > 0 || s.flash > 0 || s.bits.length > 0 || s.fresh < 1
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const el = btn.current
    if (!el || !enabled) return
    let keyed = false
    const start = () => {
      if (el.disabled || s.held || s.rest > 0.5) return
      s.held = true
      s.leak = 0
      wake()
    }
    const stop = () => {
      if (!s.held) return
      s.held = false
      say.current.onCancel?.(s.p)
      wake()
    }
    const down = (e: PointerEvent) => !e.button && start()
    const isKey = (e: KeyboardEvent) => e.key === ' ' || e.key === 'Enter'
    const keyDown = (e: KeyboardEvent) => {
      if (!isKey(e)) return
      e.preventDefault()
      keyed = true
      if (!e.repeat) start()
    }
    const keyUp = (e: KeyboardEvent) => isKey(e) && stop()
    const click = (e: MouseEvent) => {
      // screen readers click without a press they could hold, so that counts as a yes
      if (!e.detail && !keyed && !el.disabled) burst(el.offsetWidth + bleed * 2, el.offsetHeight + bleed * 2, false)
      keyed = false
      wake()
    }
    // a long press on a phone must not open a menu
    const menu = (e: Event) => s.held && e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('keydown', keyDown)
    el.addEventListener('keyup', keyUp)
    el.addEventListener('click', click)
    el.addEventListener('blur', stop)
    el.addEventListener('contextmenu', menu)
    window.addEventListener('pointerup', stop)
    window.addEventListener('pointercancel', stop)
    window.addEventListener('blur', stop)
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('keydown', keyDown)
      el.removeEventListener('keyup', keyUp)
      el.removeEventListener('click', click)
      el.removeEventListener('blur', stop)
      el.removeEventListener('contextmenu', menu)
      window.removeEventListener('pointerup', stop)
      window.removeEventListener('pointercancel', stop)
      window.removeEventListener('blur', stop)
      s.held = false
      s.p = s.leak = s.rest = s.flash = 0
      s.fresh = 1
      s.bits.length = 0
      if (label.current) label.current.style.transform = ''
      setDone(false)
    }
  }, [enabled, bleed])

  return (
    <AnticHost canvasRef={ref} bleed={bleed} behind className={className} style={{ display: 'inline-block', isolation: 'isolate', ...style }}>
      <button
        ref={btn}
        type="button"
        disabled={disabled}
        aria-description="Hold to confirm"
        // switched off, it is an ordinary button that confirms on click
        onClick={enabled ? undefined : onConfirm}
        style={{
          font: '700 16px system-ui,sans-serif',
          color: textColor,
          textShadow: '0 1px 2px #0005',
          padding: '15px 28px',
          minWidth: 168,
          border: 0,
          borderRadius: 14,
          background: enabled ? 'none' : color,
          opacity: disabled ? 0.5 : 1,
          cursor: disabled ? 'default' : 'pointer',
          touchAction: 'none',
          userSelect: 'none',
          WebkitUserSelect: 'none',
          WebkitTouchCallout: 'none',
        }}
      >
        <span ref={label} aria-live="polite" style={{ display: 'inline-block' }}>
          {done ? doneLabel : children}
        </span>
      </button>
    </AnticHost>
  )
}
