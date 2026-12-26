import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame, inert } from '../../core'

export interface LockedFeaturePadlockProps extends AnticProps {
  /** The feature that is not available yet. It cannot be used until `unlocked`. */
  children: ReactNode
  /** Is it available? The lock pops open and the chain falls away. Default `false`. */
  unlocked?: boolean
  /** Why it is locked and how it opens. Shown when someone tries it. */
  reason?: ReactNode
  /** Called when someone clicks the locked feature. */
  onTry?: () => void
  /** Called when the chain has dropped off. */
  onFree?: () => void
  /** Padlock size in px. Default 56. */
  size?: number
  /** Padlock colour. Default `"#f0b429"`. */
  color?: string
  /** Chain colour. Default `"#aab4c5"`. */
  chainColor?: string
  className?: string
  style?: CSSProperties
}

const N = 25 // chain points, odd so the lock hangs in the middle
const MID = (N - 1) / 2
const B = 40
const TOP = 110 // room for the lock to fly up without being cut off
const DROP = 170

/**
 * A chain and a heavy padlock across something that is not available yet.
 * Click it and the lock jumps and swings, drag it and the chain pulls tight.
 * Once unlocked, the shackle pops open and the whole lot clatters off.
 */
export function LockedFeaturePadlock({
  children,
  unlocked = false,
  reason = 'Not available yet.',
  onTry,
  onFree,
  size = 56,
  color = '#f0b429',
  chainColor = '#aab4c5',
  className,
  style,
  ...schedule
}: LockedFeaturePadlockProps) {
  const enabled = useEnabled(schedule)
  const [gone, setGone] = useState(unlocked)
  const [tip, setTip] = useState(false)
  const grip = useRef<HTMLDivElement | null>(null)
  const timer = useRef(0)
  const s = useRef({
    x: new Float64Array(N),
    y: new Float64Array(N),
    ox: new Float64Array(N),
    oy: new Float64Array(N),
    w: 0,
    h: 0,
    a: 0, // swing of the lock
    va: 0,
    held: false,
    gx: 0,
    gy: 0,
    t: 0, // seconds since it was unlocked
    pop: 0, // how far the shackle is open
    slow: false,
  }).current
  const shut = enabled && !gone

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    const { x, y, ox, oy } = s
    const H = h - TOP - DROP
    const lx = B + 4
    const rx = w - B - 4
    const ay = TOP + Math.min(16, H * 0.2)
    // slack enough for the lock to hang in the middle of the card
    const deep = clamp(H * 0.46 - size * 0.45, 5, 90)
    const seg = (Math.hypot((rx - lx) / 2, deep) * 2) / (N - 1)
    if (s.w !== w || s.h !== h) {
      for (let i = 0; i < N; i++) {
        x[i] = ox[i] = lerp(lx, rx, i / (N - 1))
        y[i] = oy[i] = ay + deep * (1 - Math.abs(i / MID - 1))
      }
      if (!s.w && !reduced) s.va = 2.4
      s.w = w
      s.h = h
      s.a = 0
    }
    if (unlocked) s.t += dt
    const free = s.t > 0.42
    s.pop = unlocked ? (reduced ? 1 : Math.min(1, s.pop + dt * 9)) : 0
    if (unlocked && (reduced || y[MID] > h + 90 || s.t > 2.5)) {
      ctx.clearRect(0, 0, w, h)
      setGone(true)
      onFree?.()
      return false
    }

    const n = reduced ? 0 : Math.ceil(dt * 120)
    const q = dt / n || 0
    let busy = 0
    for (let k = 0; k < n; k++) {
      const drag = Math.exp(-q * (free ? 0.4 : s.slow ? 6 : 1.8))
      const ovx = x[MID] - ox[MID]
      for (let i = 0; i < N; i++) {
        const vx = clamp((x[i] - ox[i]) * drag, -13, 13)
        const vy = clamp((y[i] - oy[i]) * drag, -13, 13)
        ox[i] = x[i]
        oy[i] = y[i]
        x[i] += vx
        y[i] += vy + 2100 * q * q
      }
      for (let it = 0; it < 16; it++) {
        if (s.held) {
          x[MID] = lerp(x[MID], pointer.x - s.gx, 0.5)
          y[MID] = lerp(y[MID], pointer.y - s.gy, 0.5)
        }
        if (!free) {
          x[0] = lx
          y[0] = y[N - 1] = ay
          x[N - 1] = rx
        } else if (s.t < 0.75) {
          // one end lets go first, so it slithers off
          x[0] = lx
          y[0] = ay
        }
        for (let j = 0; j < N - 1; j++) {
          const i = it % 2 ? N - 2 - j : j
          const dx = x[i + 1] - x[i]
          const dy = y[i + 1] - y[i]
          const d = Math.hypot(dx, dy) || 1
          if (d <= seg) continue
          const c = (d - seg) / d
          const a = i === MID ? 0.12 : i + 1 === MID ? 0.88 : 0.5 // the lock is the heavy part
          x[i] += dx * c * a
          y[i] += dy * c * a
          x[i + 1] -= dx * c * (1 - a)
          y[i + 1] -= dy * c * (1 - a)
        }
      }
      // the lock is a pendulum on the middle link, thrown about by how that link moves
      const acc = (x[MID] - ox[MID] - ovx) / q
      s.va += (-Math.sin(s.a) * 130 - s.va * (free ? 0.3 : 2.1)) * q - clamp(acc, -900, 900) * 0.016 * Math.cos(s.a)
      s.a += clamp(s.va, -16, 16) * q
    }
    if (reduced) s.a = 0
    for (let i = 0; i < N; i++) busy = Math.max(busy, Math.abs(x[i] - ox[i]) + Math.abs(y[i] - oy[i]))
    s.slow = busy < 0.7

    ctx.clearRect(0, 0, w, h)
    // links: every other one is seen edge on
    ctx.lineCap = 'round'
    for (let i = 0; i < N - 1; i++) {
      const mx = (x[i] + x[i + 1]) / 2
      const my = (y[i] + y[i + 1]) / 2
      ctx.save()
      ctx.translate(mx, my)
      ctx.rotate(Math.atan2(y[i + 1] - y[i], x[i + 1] - x[i]))
      const l = seg * 0.66
      const flat = i % 2 ? 1.6 : 5
      for (const [dy, c, lw] of [[1.6, 'rgba(0,0,0,.45)', 4.6], [0, chainColor, 4], [-0.9, 'rgba(255,255,255,.6)', 1.1]] as const) {
        ctx.strokeStyle = c
        ctx.lineWidth = lw
        ctx.beginPath()
        ctx.ellipse(0, dy, l, flat, 0, 0, TAU)
        ctx.stroke()
      }
      ctx.restore()
    }
    // bolts that hold the chain
    for (const bx of [lx, rx]) {
      ctx.fillStyle = '#39404f'
      ctx.beginPath()
      ctx.arc(bx, ay, 7, 0, TAU)
      ctx.fill()
      ctx.fillStyle = chainColor
      ctx.beginPath()
      ctx.arc(bx - 0.6, ay - 0.8, 5, 0, TAU)
      ctx.fill()
    }
    ctx.save()
    ctx.translate(x[MID], y[MID])
    ctx.rotate(s.a)
    padlock(ctx, size, color, s.pop)
    ctx.restore()

    if (grip.current) grip.current.style.transform = `translate(${x[MID] - B - size * 0.6}px,${y[MID] - TOP - 8}px)`
    if (reduced) return false
    return unlocked || s.held || busy > 0.04 || Math.abs(s.va) > 0.04 || Math.abs(Math.sin(s.a)) > 0.01
  }
  const { ref, wake } = useAnticCanvas(draw, shut)

  useEffect(() => {
    s.t = 0
    if (!unlocked) {
      s.w = 0
      setGone(false)
    } else setTip(false)
    wake()
  }, [unlocked])
  useEffect(
    () => () => {
      clearTimeout(timer.current)
      s.held = false
      s.w = 0
    },
    [],
  )

  const jolt = () => {
    // every click hits it harder while it is still swinging
    s.va += (s.va < 0 ? -1 : 1) * 9
    s.oy[MID] += 7
    s.ox[MID] -= Math.sign(s.va) * 2
    setTip(true)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setTip(false), 3500)
    onTry?.()
    wake()
  }

  let sx = 0
  let sy = 0
  let far = false
  return (
    <AnticHost canvasRef={ref} bleed={shut ? [TOP, B, DROP, B] : 0} className={className} style={style}>
      <div ref={inert(shut)} style={{ transition: 'filter .4s', filter: shut ? 'grayscale(.7) brightness(.75)' : undefined }}>
        {children}
      </div>
      {shut && !unlocked && (
        <>
          <button
            type="button"
            aria-label="Locked. Press to find out why"
            onClick={jolt}
            style={{ position: 'absolute', inset: 0, padding: 0, border: 0, borderRadius: 14, background: 'none', cursor: 'not-allowed', zIndex: 2 }}
          />
          <div
            ref={grip}
            aria-hidden="true"
            onPointerDown={(e) => {
              if (e.button) return
              e.currentTarget.setPointerCapture(e.pointerId)
              const c = ref.current!.getBoundingClientRect()
              s.gx = e.clientX - c.left - s.x[MID]
              s.gy = e.clientY - c.top - s.y[MID]
              s.held = true
              far = false
              sx = e.clientX
              sy = e.clientY
              wake()
            }}
            onPointerMove={(e) => {
              if (Math.hypot(e.clientX - sx, e.clientY - sy) > 5) far = true
            }}
            onLostPointerCapture={() => {
              s.held = false
              wake()
            }}
            onClick={() => {
              if (!far) jolt()
              far = false
            }}
            style={{ position: 'absolute', left: 0, top: 0, width: size * 1.2, height: size * 1.55, cursor: 'grab', touchAction: 'none', zIndex: 3 }}
          />
          <div
            role="status"
            style={{
              position: 'absolute',
              left: '50%',
              top: '100%',
              width: 'max-content',
              maxWidth: '92%',
              boxSizing: 'border-box',
              padding: '8px 14px',
              borderRadius: 10,
              background: '#f4f6fb',
              color: '#1b1f2a',
              font: '600 13px/1.35 system-ui,sans-serif',
              boxShadow: '0 8px 22px #0006',
              transform: `translate(-50%,${tip ? 12 : 2}px)`,
              opacity: tip ? 1 : 0,
              transition: 'transform .2s,opacity .2s',
              pointerEvents: 'none',
              zIndex: 4,
            }}
          >
            {tip && reason}
          </div>
        </>
      )}
    </AnticHost>
  )
}

/** A padlock hanging from (0,0) by its shackle. */
function padlock(ctx: CanvasRenderingContext2D, d: number, color: string, open: number) {
  const r = d * 0.29
  const top = d * 0.46
  // shackle: slides up and turns aside when it opens
  ctx.save()
  ctx.translate(r, top)
  ctx.rotate(open * 0.5)
  ctx.translate(-r, -top - open * d * 0.12)
  for (const [w, c, o] of [[d * 0.17, '#5f6a7e', 0], [d * 0.13, '#c5cedd', 0], [d * 0.04, '#fff', -d * 0.02]] as const) {
    ctx.strokeStyle = c
    ctx.lineWidth = w
    ctx.lineCap = 'butt'
    ctx.beginPath()
    ctx.moveTo(-r + o, top + (open ? -d * 0.1 : d * 0.1))
    ctx.lineTo(-r + o, r - 2)
    ctx.arc(o, r - 2, r, Math.PI, 0)
    ctx.lineTo(r + o, top + d * 0.12)
    ctx.stroke()
  }
  ctx.restore()
  const x = -d / 2
  const h = d * 0.82
  ctx.shadowColor = 'rgba(0,0,0,.5)'
  ctx.shadowBlur = 12
  ctx.shadowOffsetY = 6
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.roundRect(x, top, d, h, d * 0.15)
  ctx.fill()
  ctx.shadowColor = 'transparent'
  const g = ctx.createLinearGradient(x, 0, -x, 0)
  g.addColorStop(0, 'rgba(0,0,0,.3)')
  g.addColorStop(0.22, 'rgba(255,255,255,.55)')
  g.addColorStop(0.42, 'rgba(255,255,255,.05)')
  g.addColorStop(1, 'rgba(60,20,0,.42)')
  ctx.fillStyle = g
  ctx.fill()
  ctx.fillStyle = 'rgba(70,30,0,.28)'
  ctx.fillRect(x + d * 0.08, top + h * 0.2, d * 0.84, 1.6)
  ctx.fillRect(x + d * 0.08, top + h * 0.8, d * 0.84, 1.6)
  // keyhole
  ctx.fillStyle = '#2a1a0a'
  ctx.beginPath()
  ctx.arc(0, top + h * 0.43, d * 0.095, 0, TAU)
  ctx.fill()
  ctx.beginPath()
  ctx.moveTo(-d * 0.045, top + h * 0.45)
  ctx.lineTo(d * 0.045, top + h * 0.45)
  ctx.lineTo(d * 0.075, top + h * 0.7)
  ctx.lineTo(-d * 0.075, top + h * 0.7)
  ctx.fill()
}
