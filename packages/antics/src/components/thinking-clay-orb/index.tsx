import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface ThinkingClayOrbProps extends AnticProps {
  /** The answer has started: show `children` instead. */
  done?: boolean
  children?: ReactNode
  /** Size of the lump in px. Default 116. */
  size?: number
  /** Colour of the clay. */
  color?: string
  /** How far it stretches before a lump comes off. Default 1. */
  softness?: number
  /** How much it moves by itself. Default 1. */
  knead?: number
  /** Accessible name. Default "Thinking". */
  label?: string
  className?: string
  style?: CSSProperties
}

interface Lump {
  x: number
  y: number
  vx: number
  vy: number
  /** Seconds left of being off on its own. */
  free: number
}

const N = 10
const { cos, sin, hypot, min, max, sqrt } = Math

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
 * A thinking indicator made of clay: ten lumps drawn as one lit surface, so
 * they stretch, part and merge. Pull a piece off and it rolls back home.
 */
export function ThinkingClayOrb({
  done = false,
  children,
  size = 116,
  color = '#ff7d5c',
  softness = 1,
  knead = 1,
  label = 'Thinking',
  className,
  style,
  ...schedule
}: ThinkingClayOrbProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    lumps: [] as Lump[],
    held: -1,
    /** Lumps that come along with the held one. */
    mates: [] as number[],
    gx: 0,
    gy: 0,
    squash: 0,
    dsquash: 0,
    tile: null as HTMLCanvasElement | null,
    img: null as ImageData | null,
    field: new Float32Array(0),
  }).current
  const bleed = Math.round(size * 0.75)
  const mid = size / 2 + bleed
  const R = size * 0.36 // reach of one lump

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame, out: number) => {
    const all = s.lumps
    while (all.length < N) all.push({ x: 0, y: 0, vx: 0, vy: 0, free: 0 })
    if (s.held >= 0 && !pointer.down) {
      const p = all[s.held]
      const off = hypot(p.x, p.y) > size * 0.55 * softness
      for (const i of [s.held, ...s.mates]) {
        if (off) all[i].free = 0.9
        all[i].vx = clamp(pointer.vx * 0.5, -500, 500)
        all[i].vy = clamp(pointer.vy * 0.5, -500, 500)
      }
      s.held = -1
    }

    /* move */
    const wall = mid - R * 0.62
    const T = t * 0.9 * (reduced ? 0 : knead)
    const grab = s.held >= 0 ? all[s.held] : null
    const stretch = grab ? hypot(grab.x, grab.y) : 0
    all.forEach((p, i) => {
      const mate = grab ? s.mates.indexOf(i) : -1
      // one lump in the middle and nine round it, drifting on slow loops
      const a = i * 2.4 + T * 0.5
      const d = i ? size * (0.17 + 0.05 * knead * sin(T * 1.7 + i * 1.9)) : 0
      let tx = cos(a) * d
      let ty = sin(a) * d * 0.96
      if (done) {
        tx = -mid + bleed + 3
        ty = (i / (N - 1) - 0.5) * 17
      }
      if (reduced) {
        if (p !== grab) {
          p.x = tx
          p.y = ty
        } else {
          p.x = clamp(pointer.x - mid + s.gx, -wall, wall)
          p.y = clamp(pointer.y - mid + s.gy, -wall, wall)
        }
        return
      }
      for (let k = 0; k < 4; k++) {
        const q = dt / 4
        if (p === grab) {
          const gx = clamp(pointer.x - mid + s.gx, -wall, wall)
          const gy = clamp(pointer.y - mid + s.gy, -wall, wall)
          p.vx = (gx - p.x) * 40
          p.vy = (gy - p.y) * 40
        } else {
          p.free = max(0, p.free - q)
          if (grab && mate >= 0) {
            tx = grab.x + (mate - 0.5) * size * 0.16
            ty = grab.y + (mate ? -0.1 : 0.12) * size
          }
          const k = done || mate >= 0 ? 420 : p.free ? 0 : 95
          const c = done || mate >= 0 ? 34 : p.free ? 3 : 7.5
          p.vx += ((tx - p.x) * k - p.vx * c) * q
          p.vy += ((ty - p.y) * k - p.vy * c) * q
          // neighbours of the held lump are dragged out into a neck, until it lets go
          if (grab && mate < 0 && stretch < size * 0.75 * softness) {
            const near = hypot(p.x - grab.x, p.y - grab.y)
            const f = 260 * max(0, 1 - near / (size * 0.9)) * (i % 3 ? 0.35 : 1)
            p.vx += (grab.x - p.x) * f * q
            p.vy += (grab.y - p.y) * f * q
          }
        }
        p.x += p.vx * q
        p.y += p.vy * q
        if (!done && hypot(p.x, p.y) > wall) {
          const k = wall / hypot(p.x, p.y)
          p.x *= k
          p.y *= k
          p.vx *= -0.4
          p.vy *= -0.4
        }
      }
    })
    s.dsquash += ((grab && stretch < size * 0.3 ? 0.17 : 0) - s.squash) * 260 * dt - s.dsquash * 11 * dt
    s.squash = reduced ? 0 : clamp(s.squash + s.dsquash * dt, -0.25, 0.25)

    /* the lumps add up to one height field; its slope gives the light */
    const W = Math.ceil(w)
    const H = Math.ceil(h)
    if (!s.tile || s.tile.width !== W || s.tile.height !== H) {
      s.tile = document.createElement('canvas')
      s.tile.width = W
      s.tile.height = H
      s.img = s.tile.getContext('2d')!.createImageData(W, H)
      s.field = new Float32Array(W * H)
    }
    const { field } = s
    const data = s.img!.data
    field.fill(0)
    const thin = done ? max(0, 1 - out / 0.24) : 1
    const r = R * thin + 7 * (1 - thin)
    const sx = 1 + s.squash
    const sy = 1 - s.squash
    for (const p of all) {
      const px = mid + p.x * sx
      const py = mid + p.y * sy
      const rx = r * sx
      const ry = r * sy
      const y1 = min(H - 1, py + ry)
      const x1 = min(W - 1, px + rx)
      for (let y = max(0, Math.ceil(py - ry)); y <= y1; y++) {
        const dy = ((y - py) / ry) ** 2
        for (let x = max(0, Math.ceil(px - rx)); x <= x1; x++) {
          const d = 1 - dy - ((x - px) / rx) ** 2
          if (d > 0) field[y * W + x] += d * d * d
        }
      }
    }
    ctx.fillStyle = '#ff7d5c'
    ctx.fillStyle = color
    const hex = parseInt(String(ctx.fillStyle).slice(1), 16) || 0
    const base = [hex >> 16, (hex >> 8) & 255, hex & 255]
    const edge = 0.2
    const bump = size * 0.62
    for (let y = 1; y < H - 1; y++) {
      for (let x = 1; x < W - 1; x++) {
        const i = y * W + x
        const f = field[i]
        const o = i * 4
        if (f < edge * 0.6) {
          data[o + 3] = 0
          continue
        }
        const lift = (v: number) => sqrt(max(0, v - edge) / (max(0, v - edge) + 2.4)) * bump
        // faint ridges, like fingerprints
        const nx = lift(field[i - 1]) - lift(field[i + 1]) + sin(x * 0.55 + sin(y * 0.16) * 3) * 0.05
        const ny = lift(field[i - W]) - lift(field[i + W]) + sin(y * 0.6 + sin(x * 0.13) * 3) * 0.05
        const len = sqrt(nx * nx + ny * ny + 4)
        const lit = (-0.5 * nx - 0.68 * ny + 1.05) / len
        const shine = max(0, lit) ** 14 * 70
        const k = 0.42 + 0.98 * max(0, lit)
        for (let c = 0; c < 3; c++) data[o + c] = base[c] * k + shine
        const grow = max(0.004, hypot(field[i - 1] - field[i + 1], field[i - W] - field[i + W]) / 2)
        data[o + 3] = 255 * clamp((f - edge) / grow + 0.5, 0, 1)
      }
    }
    s.tile.getContext('2d')!.putImageData(s.img!, 0, 0)
    ctx.globalAlpha = done ? clamp((0.42 - out) * 8, 0, 1) : 1
    if (!done) {
      ctx.fillStyle = 'rgba(0,0,0,.16)'
      ctx.beginPath()
      ctx.ellipse(mid, mid + size * 0.5, size * 0.3, size * 0.045, 0, 0, TAU)
      ctx.fill()
    }
    ctx.drawImage(s.tile, 0, 0)
    ctx.globalAlpha = 1
    return !reduced && (knead > 0 || done || s.held >= 0 || all.some((p) => p.free > 0 || hypot(p.vx, p.vy) > 1))
  }

  const press = (x: number, y: number) => {
    let best = R * 0.8
    s.lumps.forEach((p, i) => {
      const d = hypot(p.x - x + mid, p.y - y + mid) - (p.free ? 6 : 0)
      if (d < best) {
        best = d
        s.held = i
        s.gx = p.x - x + mid
        s.gy = p.y - y + mid
      }
    })
    const g = s.lumps[s.held]
    const near = (i: number) => hypot(s.lumps[i].x - g.x, s.lumps[i].y - g.y)
    if (g) s.mates = s.lumps.map((_, i) => i).filter((i) => i !== s.held).sort((a, b) => near(a) - near(b)).slice(0, 2)
    return !!g
  }
  const poke = (dir: number) => {
    const p = s.lumps[1 + Math.floor(Math.random() * (N - 1))]
    if (!p) return
    p.free = 0.7
    p.vx = dir * 420
    p.vy = dir ? -120 : -420
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={poke}
      done={done}
      tail={0.42}
      play={enabled}
      w={size}
      h={size}
      bleed={[bleed, bleed, bleed, bleed]}
      label={label}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
