import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface RateLimitHotButtonProps extends AnticProps {
  /** The button label, for example "Send again". The time left is added after it while waiting. */
  children?: ReactNode
  /** Seconds until the next request is allowed, straight from the Retry-After header. Counted from the moment the value is set. */
  retryAfter?: number
  /** Or the moment the limit resets (epoch ms or Date). Wins over `retryAfter`; pass a new value for each new limit. */
  resetAt?: number | Date
  /** Called when the cooled button is pressed. */
  onRetry?: () => void
  /** Call `onRetry` by itself the moment the wait is over. */
  autoRetry?: boolean
  /** Red-hot colour. */
  hot?: string
  /** The button's normal colour. */
  color?: string
  /** Label colour. */
  text?: string
  /** Steam colour. Pass a grey on light pages. */
  steam?: string
  className?: string
  style?: CSSProperties
}

interface Puff {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** 1 → 0 as it thins out. */
  a: number
}

/** How far the canvas reaches past the button: top, right, bottom, left. */
const BLEED: [number, number, number, number] = [64, 48, 8, 48]
const MAX_PUFFS = 36

/**
 * A rate-limited button that glows red-hot and cools on the real Retry-After
 * schedule. Swipe across it to fan off puffs of steam; fanning is only for
 * fun and never changes the wait. It re-enables the moment the time is up.
 */
export function RateLimitHotButton({
  children,
  retryAfter = 0,
  resetAt,
  onRetry,
  autoRetry = false,
  hot = '#ff5a1f',
  color = '#2f3646',
  text = '#fff',
  steam = '#dfe6f2',
  className,
  style,
  ...schedule
}: RateLimitHotButtonProps) {
  const enabled = useEnabled(schedule)
  const at = resetAt == null ? null : +resetAt
  // Milliseconds left. Before mount it is the full wait (or "some" for a reset time), so the server never renders an enabled button.
  const [left, setLeft] = useState(at == null ? retryAfter * 1000 : 1)
  const s = useRef({ end: 0, total: 1, burst: false, wind: 0, acc: 0, puffs: [] as Puff[] }).current
  const cb = useRef({ onRetry, autoRetry })
  cb.current = { onRetry, autoRetry }

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    ctx.clearRect(0, 0, w, h)
    if (reduced) return false
    const [bt, br, , bl] = BLEED
    const bw = w - bl - br
    const heat = clamp((s.end - Date.now()) / s.total, 0, 1)
    const puffs = s.puffs
    const puff = (x: number, vx: number) => {
      if (puffs.length < MAX_PUFFS) puffs.push({ x, y: bt + rand(-3, 3), vx: vx + rand(-10, 10), vy: -rand(26, 50), r: rand(4, 7), a: 1 })
    }

    // Fanning: a fast pointer over the hot button blows steam off it and bends the shimmer.
    const speed = Math.hypot(pointer.vx, pointer.vy)
    const near = pointer.x > bl - 16 && pointer.x < bl + bw + 16 && pointer.y > bt - 28 && pointer.y < h
    if (near && heat > 0 && speed > 220) {
      s.wind += (clamp(pointer.vx / 800, -1, 1) - s.wind) * Math.min(1, dt * 8)
      s.acc += (dt * speed) / 45
      for (; s.acc >= 1; s.acc--) puff(clamp(pointer.x, bl, bl + bw) + rand(-8, 8), clamp(pointer.vx * 0.06, -45, 45))
    } else s.wind *= 1 - Math.min(1, dt * 3)
    // The last of the heat leaves as one hiss of steam.
    if (s.burst) for (let i = 0; i < 10; i++) puff(bl + rand(0, bw), 0)
    s.burst = false

    // Heat shimmer: wavy lines rising off the top edge, shorter and fainter as it cools.
    if (heat > 0) {
      const n = Math.max(3, (bw / 20) | 0)
      const rise = 6 + 30 * Math.sqrt(heat)
      ctx.strokeStyle = hot
      ctx.lineWidth = 1.5
      ctx.lineCap = 'round'
      for (let seg = 0; seg < 3; seg++) {
        ctx.globalAlpha = 0.45 * heat * (1 - seg / 3)
        ctx.beginPath()
        for (let i = 0; i < n; i++) {
          const x0 = bl + ((i + 0.5) * bw) / n
          for (let k = 0; k <= 4; k++) {
            const up = ((seg + k / 4) * rise) / 3
            const x = x0 + Math.sin(up * 0.22 - t * 6 + i * 1.7) * (0.6 + up * 0.09) + s.wind * up * 0.5
            if (k) ctx.lineTo(x, bt - 3 - up)
            else ctx.moveTo(x, bt - 3 - up)
          }
        }
        ctx.stroke()
      }
    }

    ctx.fillStyle = steam
    for (let i = puffs.length - 1; i >= 0; i--) {
      const p = puffs[i]
      p.a -= dt / 1.1
      if (p.a <= 0) {
        puffs[i] = puffs[puffs.length - 1]
        puffs.pop()
        continue
      }
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vx *= 1 - dt * 1.5
      p.r += dt * 9
      // thin out towards the canvas edge, so no puff is ever cut off
      ctx.globalAlpha = p.a * 0.3 * clamp((Math.min(p.x, w - p.x, p.y) - p.r) / 10, 0, 1)
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.r, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return heat > 0 || puffs.length > 0 || Math.abs(s.wind) > 0.01
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  // The clock. It reads the wall time, so a sleeping tab or a dropped frame never stretches the wait.
  useEffect(() => {
    const now = Date.now()
    s.end = at ?? now + retryAfter * 1000
    s.total = Math.max(s.end - now, 1)
    const waited = s.end > now
    let id: ReturnType<typeof setTimeout> | undefined
    const tick = () => {
      const ms = Math.max(0, s.end - Date.now())
      setLeft(ms)
      if (ms) {
        id = setTimeout(tick, Math.min(200, ms)) // the last one lands on the reset time itself
        return
      }
      if (waited) {
        s.burst = true
        if (cb.current.autoRetry) cb.current.onRetry?.()
      }
      wake()
    }
    tick()
    wake()
    return () => clearTimeout(id)
  }, [at, retryAfter])

  const waiting = left > 0
  const heat = clamp(left / s.total, 0, 1)
  const secs = Math.ceil(left / 1000)

  return (
    <AnticHost canvasRef={ref} bleed={BLEED} className={className} style={{ display: 'inline-block', ...style }}>
      <button
        type="button"
        // Not `disabled`: the action stays focusable and announces itself while it cools.
        aria-disabled={waiting || undefined}
        onClick={() => {
          if (!waiting) onRetry?.()
        }}
        style={{
          position: 'relative',
          overflow: 'hidden',
          font: 'inherit',
          fontWeight: 600,
          padding: '10px 18px',
          border: 0,
          borderRadius: 10,
          background: color,
          color: text,
          cursor: waiting ? 'not-allowed' : 'pointer',
          fontVariantNumeric: 'tabular-nums',
          textShadow: '0 1px 2px rgba(0,0,0,.45)',
          boxShadow: waiting ? `0 0 ${6 + heat * 22}px ${heat * 3}px ${hot}` : 'inset 0 0 0 1px rgba(255,255,255,.28)',
          transition: 'box-shadow .2s linear',
        }}
      >
        <span
          aria-hidden="true"
          style={{
            position: 'absolute',
            inset: 0,
            background: `radial-gradient(120% 150% at 50% 0%,#ffb347,${hot} 60%)`,
            opacity: heat ** 0.7,
            transition: 'opacity .2s linear',
          }}
        />
        <span style={{ position: 'relative' }}>
          {children}
          {waiting && ` in ${secs < 60 ? secs + 's' : ((secs / 60) | 0) + ':' + String(secs % 60).padStart(2, '0')}`}
        </span>
      </button>
    </AnticHost>
  )
}
