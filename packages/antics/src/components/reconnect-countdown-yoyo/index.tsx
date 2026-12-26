import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ReconnectCountdownYoyoProps extends AnticProps {
  /** The "reconnecting" banner the yo-yo hangs from. Keep your own Retry button in it. */
  children?: ReactNode
  /** Seconds between automatic retries, counted down on the yo-yo. Default 20. */
  seconds?: number
  /** Called when the countdown ends, or the yo-yo is pulled down and let go. */
  onRetry?: () => void
  /** Is the connection back? The yo-yo then winds itself up into the banner. Default `false`. */
  online?: boolean
  /** Yo-yo size (radius) in px. Default 32. */
  size?: number
  /** String length in px. Default 130. */
  length?: number
  /** Yo-yo colour. Default `"#ff4f6d"`. */
  color?: string
  /** Colour of the face with the number on it. Default `"#fff4d6"`. */
  faceColor?: string
  /** String colour. Default `"#f2ead8"`. */
  stringColor?: string
  className?: string
  style?: CSSProperties
}

const B = 40 // bleed at the sides

/**
 * The retry countdown is printed on a yo-yo hanging from the banner. Throw it
 * about, tap it to make it climb its string, or pull it down hard and let go:
 * it zips up, bumps the banner and retries at once.
 */
export function ReconnectCountdownYoyo({
  children,
  seconds = 20,
  onRetry,
  online = false,
  size = 32,
  length = 130,
  color = '#ff4f6d',
  faceColor = '#fff4d6',
  stringColor = '#f2ead8',
  className,
  style,
  ...schedule
}: ReconnectCountdownYoyoProps) {
  const enabled = useEnabled(schedule)
  const grip = useRef<HTMLButtonElement | null>(null)
  const say = useRef<HTMLSpanElement | null>(null)
  const retry = useRef(onRetry)
  retry.current = onRetry
  const s = useRef({
    l: 0, // string paid out
    vl: 0,
    a: 0, // swing
    va: 0,
    spin: 0,
    vs: 0,
    held: false,
    was: false,
    pulled: false,
    zip: false, // going up to retry
    bump: 0,
    left: seconds,
    x: 0,
    y: 0,
  }).current

  const restart = () => {
    s.left = seconds
    retry.current?.()
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const L = length + size
    const top = h - L - size * 2 - 46
    const ax = w / 2
    const small = size * 0.9 // wound right up
    if (!s.l || reduced) {
      s.l = online ? small : L
      s.vl = s.va = s.vs = 0
      s.a = reduced || online ? 0 : 0.5
      s.spin = 0
    }
    const n = reduced ? 0 : Math.ceil(dt * 240)
    const q = dt / n || 0
    if (s.held) {
      const dx = pointer.x - ax
      const dy = Math.max(size, pointer.y - top)
      const far = Math.hypot(dx, dy)
      const max = L + 40
      const l = far > L ? L + (max - L) * (1 - Math.exp(-(far - L) / 60)) : far
      const a = Math.atan2(dx, dy)
      s.vl = (l - s.l) * 18
      s.va = clamp((a - s.a) * 18, -14, 14)
      s.spin += (l - s.l) * 0.02
      s.pulled = l > L + 14
      s.l = l
      s.a = a
    } else {
      if (s.was) {
        if (s.pulled) {
          s.zip = true
          s.vl = -1500
        } else {
          // thrown: keep the hand's speed, along the string and across it
          const c = Math.cos(s.a)
          const k = Math.sin(s.a)
          s.vl = clamp(pointer.vx * k + pointer.vy * c, -1500, 1500)
          s.va = clamp((pointer.vx * c - pointer.vy * k) / Math.max(60, s.l), -12, 12)
        }
      }
      for (let i = 0; i < n; i++) {
        if (online || s.zip) s.vl += (-1500 - s.vl) * q * 9
        else {
          s.vl += (1500 * Math.cos(s.a) + s.l * s.va * s.va) * q
          s.vl *= Math.exp(-q * 0.25)
        }
        s.va += (-(2200 * Math.sin(s.a)) / Math.max(50, s.l) - s.va * 1.7) * q
        s.l += s.vl * q
        s.a += s.va * q
        if (s.l > L) {
          // the string runs out: it bites and climbs back up, a little less each time
          s.l = L
          s.vl = s.vl > 170 ? -s.vl * 0.74 : 0
        }
        if (s.l < small) {
          s.l = small
          if (s.vl < -300) s.bump = Math.min(1, -s.vl / 1300)
          if (s.zip) {
            s.zip = false
            restart()
          }
          s.vl = online ? 0 : Math.abs(s.vl) * 0.25
        }
      }
      if (online) s.a *= Math.exp(-dt * 8)
      // the string unrolls from the axle, so it spins as it travels
      s.vs = s.vl * 0.045
      s.spin += s.vs * dt
      if (Math.abs(s.vl) < 30) {
        // settle with the number upright
        const up = Math.round(s.spin / TAU) * TAU
        s.spin = lerp(s.spin, up, 1 - Math.exp(-dt * 6))
      }
    }
    s.was = s.held
    s.bump *= Math.exp(-dt * 10)
    s.x = ax + Math.sin(s.a) * s.l
    s.y = top + Math.cos(s.a) * s.l
    const bx = clamp(s.x, size + 2, w - size - 2)
    const { y } = s

    ctx.clearRect(0, 0, w, h)
    // string
    ctx.lineWidth = 2
    ctx.strokeStyle = stringColor
    ctx.beginPath()
    ctx.moveTo(ax, top - 2)
    ctx.lineTo(bx, y)
    ctx.stroke()
    ctx.fillStyle = '#8b93a5'
    ctx.beginPath()
    ctx.roundRect(ax - 9, top - 4, 18, 8, 3)
    ctx.fill()

    ctx.save()
    ctx.translate(bx, y)
    ctx.shadowColor = 'rgba(0,0,0,.45)'
    ctx.shadowBlur = 14
    ctx.shadowOffsetY = 7
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.arc(0, 0, size, 0, TAU)
    ctx.fill()
    ctx.shadowColor = 'transparent'
    ctx.save()
    ctx.rotate(s.spin)
    // rim stripes make the spin visible
    ctx.lineWidth = size * 0.17
    ctx.strokeStyle = faceColor
    for (let i = 0; i < 6; i++) {
      ctx.beginPath()
      ctx.arc(0, 0, size * 0.86, (i * TAU) / 6, (i * TAU) / 6 + 0.45)
      ctx.stroke()
    }
    ctx.fillStyle = faceColor
    ctx.beginPath()
    ctx.arc(0, 0, size * 0.66, 0, TAU)
    ctx.fill()
    ctx.fillStyle = '#23202b'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const text = online ? '✓' : String(Math.max(0, s.left))
    ctx.font = `800 ${size * (text.length > 2 ? 0.55 : 0.78)}px system-ui,sans-serif`
    // a fast spin smears the number
    const blur = Math.min(5, 1 + Math.abs(s.vs) / 14) | 0
    for (let i = 0; i < blur; i++) {
      ctx.globalAlpha = 1 / (i * 1.5 + 1) / (blur > 1 ? 1.6 : 1)
      ctx.rotate(i ? -0.16 * Math.sign(s.vs) : 0)
      ctx.fillText(text, 0, size * 0.04)
    }
    ctx.restore()
    const g = ctx.createLinearGradient(-size, -size, size, size)
    g.addColorStop(0, 'rgba(255,255,255,.55)')
    g.addColorStop(0.4, 'rgba(255,255,255,.04)')
    g.addColorStop(0.6, 'rgba(0,0,0,.02)')
    g.addColorStop(1, 'rgba(0,0,0,.42)')
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.arc(0, 0, size, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = 'rgba(0,0,0,.16)'
    ctx.lineWidth = 1.5
    ctx.beginPath()
    ctx.arc(0, 0, size * 0.67, 0, TAU)
    ctx.stroke()
    ctx.restore()

    const el = grip.current
    if (el) {
      el.style.transform = `translate(${bx - B - size}px,${y - top - size}px)`
      const banner = el.parentElement!.previousElementSibling as HTMLElement | null
      if (banner) banner.style.transform = s.bump > 0.02 ? `translateY(${-s.bump * 9}px)` : ''
    }
    if (reduced) return false
    const rest = online ? Math.abs(s.l - small) < 0.5 : Math.abs(s.l - L) < 0.5
    return s.held || !rest || Math.abs(s.vl) + Math.abs(s.va) * 40 > 1.5 || Math.abs(s.a) > 0.004 || s.bump > 0.02 || Math.abs(s.spin - Math.round(s.spin / TAU) * TAU) > 0.01
  }
  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    s.left = seconds
    if (!enabled || online) return
    const id = setInterval(() => {
      if (document.hidden) return
      if (--s.left < 0) restart()
      if (say.current) say.current.textContent = `Retrying in ${s.left} seconds`
      wake()
    }, 1000)
    return () => clearInterval(id)
  }, [enabled, online, seconds])

  const climb = () => {
    s.vl = -620
    wake()
  }

  return (
    <AnticHost canvasRef={ref} bleed={[0, B, 0, B]} className={className} style={style}>
      <div>{children}</div>
      <div style={{ position: 'relative', height: enabled ? length + size * 3 + 46 : 0 }}>
        {enabled && (
          <button
            ref={grip}
            type="button"
            aria-label={online ? 'Connected' : 'Yo-yo: press to retry now'}
            onPointerDown={(e) => {
              if (e.button || online) return
              e.currentTarget.setPointerCapture(e.pointerId)
              s.held = s.was = true
              s.zip = false
              wake()
            }}
            onLostPointerCapture={() => {
              s.held = false
              wake()
            }}
            onClick={(e) => {
              if (online) return
              if (!e.detail) {
                // keyboard: the whole trick at once
                if (matchMedia('(prefers-reduced-motion: reduce)').matches) restart()
                else s.zip = true
                wake()
              } else if (Math.abs(s.l - length - size) < 12) climb()
            }}
            style={{
              position: 'absolute',
              left: 0,
              top: 0,
              width: size * 2,
              height: size * 2,
              padding: 0,
              border: 0,
              borderRadius: '50%',
              background: 'none',
              cursor: 'grab',
              touchAction: 'none',
              zIndex: 2,
            }}
          />
        )}
        <span ref={say} style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)' }}>
          {online ? 'Connected' : `Retrying in ${seconds} seconds`}
        </span>
      </div>
    </AnticHost>
  )
}
