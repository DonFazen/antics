import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface CountdownFuseSparkProps extends AnticProps {
  /** The real moment the countdown reaches zero (a Date or epoch milliseconds). */
  target: number | Date
  /** When the fuse was lit, so its burnt share is right. Default: when this `target` was first rendered. */
  start?: number | Date
  /** What launches: rendered instead of the fuse from the moment of zero. */
  children?: ReactNode
  /** Called once when zero is reached. */
  onZero?: () => void
  /** Height of the fuse area in px. Default 84. */
  height?: number
  /** Colour of the unburnt fuse. */
  fuse?: string
  /** Colour of the spark and its sparks. */
  spark?: string
  /** Colour of the glow around the spark. */
  ember?: string
  /** Show the remaining time as text under the fuse. Default true. */
  showTime?: boolean
  /** Accessible name of the timer. Default "Time remaining". */
  label?: string
  className?: string
  style?: CSSProperties
}

const N = 160 // fuse samples
const MAX_SPARKS = 48
const BLEED = 40 // canvas reach around the fuse, for flying sparks
const HIDDEN: CSSProperties = { position: 'absolute', width: 1, height: 1, overflow: 'hidden', clipPath: 'inset(50%)', whiteSpace: 'nowrap' }
const two = (n: number) => String(n).padStart(2, '0')

function format(ms: number) {
  const t = Math.ceil(ms / 1000)
  const d = Math.floor(t / 86400)
  const h = Math.floor(t / 3600) % 24
  return (d ? d + 'd ' : '') + (d || h ? two(h) + ':' : '') + two(Math.floor(t / 60) % 60) + ':' + two(t % 60)
}

/**
 * A countdown as a coiled fuse that burns down in step with the real time
 * left. Swipe near the spark and it flares and scatters, but it can be
 * neither put out nor hurried. At zero the launch content takes its place.
 */
export function CountdownFuseSpark({
  target,
  start,
  children,
  onZero,
  height = 84,
  fuse = '#8a94ab',
  spark = '#ffc35c',
  ember = '#ff6b3d',
  showTime = true,
  label = 'Time remaining',
  className,
  style,
  ...schedule
}: CountdownFuseSparkProps) {
  const enabled = useEnabled(schedule)
  const end = +target
  const [now, setNow] = useState<number | null>(null)
  const s = useRef({
    lit: 0,
    /** x, y and length so far for each fuse sample. */
    pts: new Float32Array((N + 1) * 3),
    w: 0,
    h: 0,
    /** x, y, vx, vy, life per spark. */
    sparks: new Float32Array(MAX_SPARKS * 5),
    next: 0,
    owed: 0,
    flare: 0,
    px: -1e4,
    py: 0,
  }).current

  const draw = ({ ctx, w: cw, h: ch, dt, pointer, reduced }: Frame) => {
    const { pts, sparks } = s
    const w = cw - BLEED * 2
    const h = ch - BLEED * 2
    if (w !== s.w || h !== s.h) {
      // lay the fuse out: a line with a loop every 150 px or so
      const loops = Math.max(1, Math.round(w / 150))
      const b = Math.min(h * 0.28, 24)
      const a = (w - 48) / (loops * TAU)
      for (let i = 0; i <= N; i++) {
        const th = Math.PI + (i / N) * loops * TAU
        const x = (pts[i * 3] = BLEED + 16 + a * (th - Math.PI) - b * Math.sin(th))
        const y = (pts[i * 3 + 1] = BLEED + h / 2 + 2 - b * Math.cos(th))
        pts[i * 3 + 2] = i ? pts[i * 3 - 1] + Math.hypot(x - pts[i * 3 - 3], y - pts[i * 3 - 2]) : 0
      }
      s.w = w
      s.h = h
    }

    // where the spark is: the burnt share of the fuse is the elapsed share of the time
    const lit = start == null ? s.lit : +start
    const t = Date.now()
    const burnt = end > lit ? clamp((t - lit) / (end - lit), 0, 1) : 1
    const at = burnt * pts[N * 3 + 2]
    let k = 0
    while (k < N - 1 && pts[k * 3 + 5] < at) k++
    const seg = pts[k * 3 + 5] - pts[k * 3 + 2] || 1
    const u = (at - pts[k * 3 + 2]) / seg
    const dx = pts[k * 3 + 3] - pts[k * 3]
    const dy = pts[k * 3 + 4] - pts[k * 3 + 1]
    const sx = pts[k * 3] + dx * u
    const sy = pts[k * 3 + 1] + dy * u

    ctx.clearRect(0, 0, cw, ch)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.strokeStyle = ctx.fillStyle = fuse

    // ash behind the spark
    ctx.globalAlpha = 0.35
    ctx.lineWidth = 1.5
    ctx.setLineDash([1, 5])
    ctx.beginPath()
    ctx.moveTo(pts[0], pts[1])
    for (let i = 1; i <= k; i++) ctx.lineTo(pts[i * 3], pts[i * 3 + 1])
    ctx.lineTo(sx, sy)
    ctx.stroke()

    // the fuse still to burn, with a little twist drawn into the cord
    ctx.globalAlpha = 1
    ctx.setLineDash([])
    ctx.lineWidth = 3.5
    ctx.beginPath()
    ctx.moveTo(sx, sy)
    for (let i = k + 1; i <= N; i++) ctx.lineTo(pts[i * 3], pts[i * 3 + 1])
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.22)'
    ctx.lineWidth = 1.5
    ctx.setLineDash([2, 4])
    ctx.stroke()
    ctx.setLineDash([])

    // what it leads to
    ctx.beginPath()
    ctx.arc(pts[N * 3] + 7, pts[N * 3 + 1], 8, 0, TAU)
    ctx.fill()
    ctx.strokeStyle = spark
    ctx.stroke()

    if (!reduced) {
      // a swipe close to the spark fans it: brighter and messier, never faster
      const speed = Math.hypot(pointer.vx, pointer.vy)
      // (judged on its whole path since the last frame, or a fast swipe would jump past)
      const mx = s.px > -1e3 ? pointer.x - s.px : 0
      const my = s.px > -1e3 ? pointer.y - s.py : 0
      const back0 = clamp(((pointer.x - sx) * mx + (pointer.y - sy) * my) / (mx * mx + my * my || 1), 0, 1)
      const close = Math.hypot(pointer.x - mx * back0 - sx, pointer.y - my * back0 - sy) < 46 && speed > 60
      s.px = pointer.x
      s.py = pointer.y
      s.flare = close ? Math.min(1, s.flare + Math.max(speed * dt, Math.hypot(mx, my)) / 160) : s.flare * Math.exp(-2.5 * dt)
      const back = Math.atan2(-dy, -dx)
      s.owed += (18 + s.flare * 110) * dt
      while (s.owed >= 1) {
        s.owed--
        const o = (s.next = (s.next + 1) % MAX_SPARKS) * 5
        const dir = back + rand(-1.2, 1.2)
        const v = rand(30, 110) * (1 + s.flare)
        sparks[o] = sx
        sparks[o + 1] = sy
        sparks[o + 2] = Math.cos(dir) * v + (close ? clamp(pointer.vx * 0.3, -260, 260) : 0)
        sparks[o + 3] = Math.sin(dir) * v + (close ? clamp(pointer.vy * 0.3, -260, 260) : 0) - 30
        sparks[o + 4] = rand(0.25, 0.6)
      }
      ctx.strokeStyle = spark
      for (let o = 0; o < MAX_SPARKS * 5; o += 5) {
        if (sparks[o + 4] <= 0) continue
        sparks[o + 4] -= dt
        sparks[o + 3] += 200 * dt
        sparks[o] += sparks[o + 2] * dt
        sparks[o + 1] += sparks[o + 3] * dt
        // fade out before the edge of the canvas instead of being cut by it
        const room = Math.min(sparks[o], cw - sparks[o], sparks[o + 1], ch - sparks[o + 1])
        ctx.globalAlpha = clamp(Math.min(sparks[o + 4] * 4, room / 16), 0, 1)
        ctx.beginPath()
        ctx.moveTo(sparks[o], sparks[o + 1])
        ctx.lineTo(sparks[o] - sparks[o + 2] * 0.035, sparks[o + 1] - sparks[o + 3] * 0.035)
        ctx.stroke()
      }
    }

    const glow = reduced ? 0.5 : Math.random()
    for (let i = 0; i < 3; i++) {
      ctx.globalAlpha = i ? 1 : 0.4
      ctx.fillStyle = i > 1 ? '#fff' : i ? spark : ember
      ctx.beginPath()
      ctx.arc(sx, sy, [8 + s.flare * 7 + glow * 2.5, 3.4 + s.flare * 2 + glow, 1.5][i], 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    return !reduced
  }

  const over = now != null && now >= end
  const { ref, wake } = useAnticCanvas(draw, enabled && !over)

  // One timer: it fires on each whole second of the time left and exactly at zero.
  useEffect(() => {
    let id = 0
    s.lit = Date.now()
    const tick = () => {
      const t = Date.now()
      const left = end - t
      setNow(t)
      wake()
      if (left > 0) id = window.setTimeout(tick, Math.min(left, 1e9, left % 1000 || 1000))
    }
    tick()
    return () => clearTimeout(id)
  }, [end])

  const zero = useRef(onZero)
  zero.current = onZero
  useEffect(() => {
    if (over) zero.current?.()
  }, [over])

  if (over) return <>{children}</>

  return (
    <div className={className} style={style} data-antic="">
      {enabled && <AnticHost canvasRef={ref} bleed={BLEED} style={{ height }} />}
      <div role="timer" aria-label={label} style={showTime ? { textAlign: 'center', fontVariantNumeric: 'tabular-nums' } : HIDDEN}>
        {now == null ? '' : format(end - now)}
      </div>
    </div>
  )
}
