import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface DownloadBucketCatchProps extends AnticProps {
  /** Real progress, 0 to 1. At 1 `children` show instead. */
  value: number
  children?: ReactNode
  /** Height of the scene in px. Default 210. */
  height?: number
  /** Width of the bucket in px. Default 104. */
  size?: number
  /** Colour of the drops and the water. */
  dropColor?: string
  /** Colour of the bucket rim and handle. */
  bucketColor?: string
  /** Drops per second. Default 5. */
  rain?: number
  /** Size of a drop in px. Default 9. */
  dropSize?: number
  /** Accessible name of the progressbar. */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Drop {
  x: number
  y: number
  vx: number
  vy: number
  r: number
  /** A splash bit rather than a falling drop. */
  bit: boolean
}

const N = 24 // columns of water in the bucket
const { abs, min, max, hypot, PI } = Math

interface LoaderProps {
  draw: (frame: Frame, out: number) => boolean
  /** A press at canvas x, y. Return true if it landed on the toy. */
  press: (x: number, y: number) => boolean
  /** Arrow keys give -1 or 1, Space and Enter 0. */
  poke: (dir: number) => void
  done: boolean
  /** Seconds the canvas plays on over the finished content. */
  tail: number
  play: boolean
  w: number | string
  h: number
  /** Canvas reach past the box: top, right, bottom, left. */
  bleed: [number, number, number, number]
  label: string
  value?: number
  className?: string
  style?: CSSProperties
  children?: ReactNode
}

/** The box and canvas of the loader. `children` replace it in the very render `done` is set; the ending plays over them. */
function Loader({ draw, press, poke, done, tail, play, w, h, bleed, label, value, className, style, children }: LoaderProps) {
  const [t, r, b, l] = bleed
  const host = useRef<HTMLDivElement | null>(null)
  const [gone, setGone] = useState(done)
  const live = !done || !gone
  const out = useRef(0)
  const { ref, wake } = useAnticCanvas((f) => {
    out.current = done ? out.current + f.dt : 0
    f.ctx.clearRect(0, 0, f.w, f.h)
    if (done && (f.reduced || out.current > tail)) {
      setGone(true)
      return false
    }
    return draw(f, out.current)
  }, live)
  useEffect(() => {
    if (!done) setGone(false)
  }, [done])

  const latest = useRef(press)
  latest.current = press
  const on = play && !done
  useEffect(() => {
    const el = host.current
    if (!el || !on) return
    let mine = false
    const down = (e: PointerEvent) => {
      const box = ref.current!.getBoundingClientRect()
      mine = !e.button && latest.current(e.clientX - box.left, e.clientY - box.top)
      if (mine) wake()
    }
    // only a press on the toy itself keeps the page from scrolling
    const touch = (e: TouchEvent) => mine && e.preventDefault()
    el.addEventListener('pointerdown', down)
    el.addEventListener('touchstart', touch, { passive: false })
    return () => {
      el.removeEventListener('pointerdown', down)
      el.removeEventListener('touchstart', touch)
    }
  }, [on])

  const wide = typeof w === 'string'
  const loading = !done && {
    role: 'progressbar',
    'aria-label': label,
    'aria-valuemin': 0,
    'aria-valuemax': 100,
    'aria-valuenow': value === undefined ? undefined : Math.round(value * 100),
    tabIndex: play ? 0 : undefined,
    onKeyDown: (e: KeyboardEvent) => {
      const dir = { ArrowLeft: -1, ArrowRight: 1, ' ': 0, Enter: 0 }[e.key]
      if (!on || dir === undefined) return
      e.preventDefault()
      poke(dir)
      wake()
    },
  }
  return (
    <div
      ref={host}
      data-antic=""
      className={className}
      {...loading}
      style={{
        position: 'relative',
        display: wide ? 'block' : 'inline-block',
        verticalAlign: 'middle',
        ...(!done && { width: w, height: h, userSelect: 'none', WebkitUserSelect: 'none' }),
        ...style,
      }}
    >
      {done && children}
      {live && (
        <canvas
          ref={ref}
          aria-hidden="true"
          style={{
            position: 'absolute',
            top: `calc(50% - ${h / 2 + t}px)`,
            left: wide ? -l : `calc(50% - ${(w as number) / 2 + l}px)`,
            width: wide ? `calc(100% + ${l + r}px)` : (w as number) + l + r,
            height: h + t + b,
            pointerEvents: 'none',
            zIndex: 1,
          }}
        />
      )}
    </div>
  )
}

/**
 * A download as drops falling into a bucket you can slide about. The level is
 * the real percentage; catching is for the fun of it.
 */
export function DownloadBucketCatch({
  value,
  children,
  height = 210,
  size = 104,
  dropColor = '#38bdf8',
  bucketColor = '#ff8a4c',
  rain = 5,
  dropSize = 9,
  label = 'Downloading',
  className,
  style,
  ...schedule
}: DownloadBucketCatchProps) {
  const enabled = useEnabled(schedule)
  const v = clamp(value || 0, 0, 1)
  const done = v >= 1
  const s = useRef({
    x: -1,
    v: 0,
    tilt: 0,
    dtilt: 0,
    level: v,
    held: false,
    gx: 0,
    to: -1, // where the arrow keys sent it
    y: new Float32Array(N),
    vy: new Float32Array(N),
    drops: [] as Drop[],
    puddles: [] as number[][],
    next: 0,
    w: 1,
  }).current
  const tall = size * 0.86

  const splash = (x: number, y: number, n: number, power: number) => {
    while (n-- > 0 && s.drops.length < 90) s.drops.push({ x, y, vx: rand(-1, 1) * power * 0.7, vy: -rand(0.4, 1) * power, r: rand(0.18, 0.4) * dropSize + 0.6, bit: true })
  }

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame, out: number) => {
    s.w = w
    const half = size / 2
    const floor = h - 26
    const lip = floor - tall
    if (w < size) return false
    if (s.x < 0) s.x = w / 2
    s.level += (v - s.level) * (reduced ? 1 : min(1, dt * 7))

    /* slide */
    if (!pointer.down) s.held = false
    const before = s.v
    const lo = half + 6
    const hi = max(lo, w - half - 6)
    const follow = enabled && !done && (s.held || pointer.inside)
    if (follow) s.to = pointer.x + (s.held ? s.gx : 0)
    if (reduced) {
      s.x = s.held ? s.to : clamp(s.x, lo, hi)
    } else if (s.to >= 0) {
      s.v += ((clamp(s.to, lo, hi) - s.x) * (s.held ? 420 : 150) - s.v * (s.held ? 34 : 19)) * dt
      s.x += s.v * dt
    }
    s.x = clamp(s.x, lo, hi)
    const push = clamp(s.v - before, -300, 300)
    s.dtilt += (-90 * s.tilt - 7 * s.dtilt) * dt - push * 0.006
    s.tilt = reduced ? 0 : clamp(s.tilt + s.dtilt * dt, -0.5, 0.5)

    /* water in the bucket */
    const wide = (k: number) => half * (0.74 + 0.26 * k) - 3 // half its width at height k, 0 bottom to 1 lip
    const { y } = s
    const top = -(tall - 12) * s.level // measured up from the bottom
    const sub = dt / 3
    if (reduced) y.fill(0)
    for (let k = 0; k < 3 && !reduced; k++) {
      let mean = 0
      for (let i = 0; i < N; i++) {
        const a = y[i ? i - 1 : 0]
        const b = y[i < N - 1 ? i + 1 : i]
        s.vy[i] += (1500 * (a + b - 2 * y[i]) - 24 * y[i] - 2.4 * s.vy[i]) * sub - (i / (N - 1) - 0.5) * push * 0.75
      }
      for (let i = 0; i < N; i++) mean += (y[i] += s.vy[i] * sub) / N
      for (let i = 0; i < N; i++) y[i] = clamp(y[i] - mean, top * 0.8 - 1, tall * 0.35)
    }
    if (!reduced && !done) {
      for (const i of [0, N - 1]) {
        // a hard shove slops some over the side
        if (-top + y[i] > tall + 1 && Math.random() < 0.6) splash(s.x + (i ? half : -half), lip, 2, 220)
      }
    }

    /* rain */
    s.next -= dt * rain
    if (!done && !reduced && s.next <= 0 && rain > 0) {
      s.next = rand(0.6, 1.4)
      if (s.drops.length < 70) s.drops.push({ x: rand(16, w - 16), y: -14, vx: 0, vy: rand(60, 120), r: dropSize * rand(0.75, 1.2), bit: false })
    }
    if (reduced) s.drops.length = 0
    if (done && out < 0.1 && !reduced) splash(s.x + rand(-half, half), lip, 7, 420)

    const fade = done ? max(0, 1 - out * 2.8) : 1
    ctx.strokeStyle = 'rgba(130,145,175,.4)'
    ctx.lineWidth = 2
    ctx.lineCap = 'round'
    ctx.globalAlpha = fade
    ctx.beginPath()
    ctx.moveTo(4, floor + 2)
    ctx.lineTo(w - 4, floor + 2)
    ctx.stroke()
    ctx.fillStyle = dropColor
    s.puddles = s.puddles.filter((p) => {
      p[2] -= dt * 0.8
      if (p[2] <= 0) return false
      ctx.globalAlpha = p[2] * 0.6 * fade
      ctx.beginPath()
      ctx.ellipse(p[0], floor + 2, p[1] * (1.6 - p[2] * 0.5), 2.4, 0, 0, TAU)
      ctx.fill()
      return true
    })

    /* back of the bucket: handle, inside wall */
    const turn = () => {
      ctx.translate(s.x, floor)
      ctx.rotate(s.tilt)
    }
    const shell = () => {
      ctx.beginPath()
      ctx.moveTo(-half, -tall)
      ctx.lineTo(half, -tall)
      ctx.lineTo(half * 0.76, -5)
      ctx.quadraticCurveTo(half * 0.73, 0, half * 0.64, 0)
      ctx.lineTo(-half * 0.64, 0)
      ctx.quadraticCurveTo(-half * 0.73, 0, -half * 0.76, -5)
      ctx.closePath()
    }
    ctx.save()
    turn()
    ctx.globalAlpha = fade
    ctx.strokeStyle = bucketColor
    ctx.lineWidth = size * 0.045
    ctx.beginPath()
    // the handle lags behind the bucket
    ctx.save()
    ctx.translate(0, -tall)
    ctx.rotate(-s.tilt * 1.3)
    ctx.ellipse(0, 0, half * 0.99, half * 0.72, 0, PI, TAU)
    ctx.restore()
    ctx.stroke()
    ctx.fillStyle = 'rgba(160,185,225,.16)'
    shell()
    ctx.fill()
    ctx.restore()

    /* drops */
    for (let i = s.drops.length - 1; i >= 0; i--) {
      const d = s.drops[i]
      const py = d.y
      d.vy += (d.bit ? 1100 : 330) * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      const into = !d.bit && !done && abs(d.x - s.x) < half - d.r * 0.3
      const sea = floor + top
      if (into && py < sea && d.y >= sea && d.y > lip) {
        const c = clamp(Math.round(((d.x - s.x) / (2 * half) + 0.5) * (N - 1)), 1, N - 2)
        for (let j = -1; j < 2; j++) s.vy[c + j] -= 170
        splash(d.x, sea, 5, 170)
        s.drops.splice(i, 1)
        continue
      }
      if (d.y > floor - 1) {
        if (!d.bit) {
          splash(d.x, floor - 2, 5, 150)
          if (s.puddles.length < 20) s.puddles.push([d.x, d.r * 1.2, 1])
        }
        s.drops.splice(i, 1)
        continue
      }
      // bounces off the outside of the bucket
      if (!d.bit && !into && d.y > lip && abs(d.x - s.x) < half + d.r) d.vx = (d.x < s.x ? -1 : 1) * (60 + abs(s.v) * 0.5)
      ctx.globalAlpha = done ? clamp(2.2 - out * 3, 0, 1) : d.bit ? 1 : clamp(d.y / 26, 0, 1)
      ctx.fillStyle = dropColor
      ctx.beginPath()
      if (d.bit) ctx.arc(d.x, d.y, d.r, 0, TAU)
      else {
        // a drop with its tail up
        const r = d.r
        ctx.arc(d.x, d.y, r, -0.35, PI + 0.35)
        ctx.quadraticCurveTo(d.x - r * 0.35, d.y - r * 1.1, d.x, d.y - r * 2.1)
        ctx.quadraticCurveTo(d.x + r * 0.35, d.y - r * 1.1, d.x + r * 0.94, d.y - r * 0.34)
      }
      ctx.fill()
      if (!d.bit) {
        ctx.fillStyle = 'rgba(0,20,80,.2)'
        ctx.beginPath()
        ctx.arc(d.x + d.r * 0.1, d.y + d.r * 0.12, d.r * 0.8, 0.2, 2)
        ctx.fill()
        ctx.fillStyle = 'rgba(255,255,255,.8)'
        ctx.beginPath()
        ctx.ellipse(d.x - d.r * 0.38, d.y - d.r * 0.1, d.r * 0.17, d.r * 0.32, 0.3, 0, TAU)
        ctx.fill()
      }
    }

    /* water, then the front of the bucket */
    ctx.save()
    turn()
    ctx.save()
    shell()
    ctx.clip()
    ctx.globalAlpha = fade * 0.86
    const k = s.level
    const e = wide(k) + 4
    const sheet = (dip: number, close: boolean) => {
      ctx.beginPath()
      if (close) ctx.moveTo(-e, 2)
      for (let i = 0; i < N; i++) {
        const x = ((i / (N - 1)) * 2 - 1) * e
        ctx.lineTo(x, top - y[i] - s.tilt * x * 0.8 + dip)
      }
      if (close) ctx.lineTo(e, 2)
    }
    ctx.fillStyle = dropColor
    ctx.globalAlpha = fade * 0.45
    sheet(-4, true)
    ctx.fill()
    ctx.globalAlpha = fade * 0.85
    sheet(0, true)
    ctx.fill()
    const g = ctx.createLinearGradient(0, top, 0, 0)
    g.addColorStop(0, 'rgba(255,255,255,.25)')
    g.addColorStop(0.4, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(0,10,70,.4)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,255,255,.8)'
    ctx.lineWidth = 2
    sheet(0, false)
    ctx.stroke()
    ctx.restore()
    ctx.globalAlpha = fade
    const body = ctx.createLinearGradient(-half, 0, half, 0)
    body.addColorStop(0, 'rgba(255,255,255,.4)')
    body.addColorStop(0.2, 'rgba(255,255,255,.06)')
    body.addColorStop(0.7, 'rgba(255,255,255,.02)')
    body.addColorStop(1, 'rgba(0,10,50,.3)')
    shell()
    ctx.fillStyle = body
    ctx.fill()
    ctx.strokeStyle = 'rgba(200,215,240,.65)'
    ctx.lineWidth = 2
    ctx.stroke()
    const band = tall * 0.11
    ctx.beginPath()
    ctx.roundRect(-half - 4, -tall - band / 2, size + 8, band, band / 2)
    ctx.fillStyle = bucketColor
    ctx.fill()
    ctx.fillStyle = body
    ctx.fill()
    if (!done) {
      ctx.fillStyle = '#fff'
      ctx.font = `800 ${Math.round(size * 0.21)}px system-ui,sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.shadowColor = 'rgba(0,20,60,.7)'
      ctx.shadowBlur = 5
      ctx.fillText(`${Math.round(v * 100)}%`, 0, -tall * 0.42)
    }
    ctx.restore()
    ctx.globalAlpha = 1
    return !reduced && (rain > 0 || done || s.drops.length + s.puddles.length > 0 || pointer.inside || hypot(s.v, s.dtilt * 50) > 1 || s.vy.some((q) => abs(q) > 1))
  }

  const press = (x: number, y: number) => {
    if (abs(x - s.x) > size / 2 + 10 || y < height - tall - size * 0.55) return false
    s.held = true
    s.gx = s.x - x
    return true
  }
  const poke = (dir: number) => {
    s.to = clamp((s.to < 0 ? s.x : s.to) + dir * size * 0.8, 0, s.w)
    if (!dir) s.dtilt += 5
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={poke}
      done={done}
      tail={0.8}
      play={enabled}
      w="100%"
      h={height}
      bleed={[0, 0, 16, 0]}
      label={label}
      value={v}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
