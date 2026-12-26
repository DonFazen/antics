import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { TAU, clamp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'

export interface SpinnerHourglassFlipProps extends AnticProps {
  /** The wait is over: show `children` instead. */
  done?: boolean
  children?: ReactNode
  /** Height in px. Default 170. */
  size?: number
  /** Colours of the sand, in layers. */
  sandColors?: readonly string[]
  /** Colour of the wooden ends. */
  frameColor?: string
  /** How full one bulb is, 0.2 to 0.9. Default 0.62. */
  fill?: number
  /** Seconds the sand takes to run through. Default 9. */
  seconds?: number
  /** Accessible name. Default "Loading". */
  label?: string
  className?: string
  style?: CSSProperties
}

const COLORS = ['#ffd166', '#ff9f5a', '#ff6f91']
const COLS = 33
const ROWS = 60
const PI = Math.PI
const { abs, sin, cos, sign, min, max, round, hypot } = Math

/** Half the inside width of the glass, 0 to 1, at height u from -1 (one end) to 1 (the other). */
const bulb = (u: number) => {
  const a = abs(u)
  const k = clamp(a / 0.62, 0, 1)
  return (0.055 + 0.945 * k * k * (3 - 2 * k)) * (a > 0.8 ? Math.sqrt(max(0, 1 - ((a - 0.8) / 0.26) ** 2)) : 1)
}
const inside = (x: number, y: number) =>
  x >= 0 && y >= 0 && x < COLS && y < ROWS && abs(x - (COLS - 1) / 2) <= bulb(((y + 0.5) / ROWS) * 2 - 1) * (COLS / 2)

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
 * An hourglass whose sand is a grid of real grains that fall towards whatever
 * is down right now. Click to flip it, or grab it and turn it by hand.
 */
export function SpinnerHourglassFlip({
  done = false,
  children,
  size = 170,
  sandColors = COLORS,
  frameColor = '#b87a45',
  fill = 0.62,
  seconds = 9,
  label = 'Loading',
  className,
  style,
  ...schedule
}: SpinnerHourglassFlipProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    sand: new Uint8Array(COLS * ROWS), // 0 is empty, otherwise colour + 1
    fill: 0,
    count: 1,
    angle: 0,
    spin: 0,
    goal: 0,
    held: false,
    grip: 0,
    moved: 0,
    acc: 0,
    flow: 0,
    empty: 0,
  }).current
  const cell = (size * 0.84) / ROWS
  const wide = COLS * cell
  const bleed = size * 0.2
  const sides = size * 0.36 // room to lie on its side
  const cx = wide / 2 + size * 0.1 + sides
  const cy = size / 2 + bleed
  const W = wide + size * 0.2

  const flip = (dir: number) => {
    s.goal = round(s.goal / PI) * PI + dir * PI
    s.spin += dir * 5
  }

  /** Move every grain one cell towards `down`, if there is room. */
  const fall = (gx: number, gy: number) => {
    const { sand } = s
    const big = max(abs(gx), abs(gy))
    const hy = sign(gy) || 1
    const hx = sign(gx) || 1
    for (let j = 0; j < ROWS; j++) {
      const y = hy > 0 ? ROWS - 1 - j : j
      for (let i = 0; i < COLS; i++) {
        const x = hx > 0 ? COLS - 1 - i : i
        const at = y * COLS + x
        if (!sand[at]) continue
        // straight down, dithered between the eight directions; else slide to either side of it
        const dx = Math.random() < abs(gx) / big ? sign(gx) : 0
        const dy = Math.random() < abs(gy) / big ? sign(gy) : 0
        const turn = Math.random() < 0.5 ? 1 : -1
        for (const k of [0, turn, -turn]) {
          const nx = x + (k ? clamp(dx - dy * k, -1, 1) : dx)
          const ny = y + (k ? clamp(dy + dx * k, -1, 1) : dy)
          const to = ny * COLS + nx
          if ((nx === x && ny === y) || !inside(nx, ny) || sand[to]) continue
          if (y < ROWS / 2 !== ny < ROWS / 2) {
            if (s.flow < 1) continue // the neck lets through only so many
            s.flow--
          }
          sand[to] = sand[at]
          sand[at] = 0
          break
        }
      }
    }
  }

  const draw = ({ ctx, dt, pointer, reduced }: Frame, out: number) => {
    const { sand } = s
    const pour = clamp(fill, 0.1, 0.95)
    if (s.fill !== pour) {
      // start with the sand up top, and a little already through
      s.fill = pour
      sand.fill(0)
      const room: number[] = []
      for (let i = 0; i < COLS * ROWS; i++) if (inside(i % COLS, (i / COLS) | 0)) room.push(i)
      const half = room.length / 2
      s.count = round(half * pour)
      const low = round(s.count * 0.22)
      for (let i = 0; i < s.count; i++) {
        sand[i < low ? room[room.length - 1 - i] : room[half - 1 - i + low]] = 1 + (((i / s.count) * 2.99) | 0)
      }
    }

    /* turn */
    if (s.held) {
      const a = Math.atan2(pointer.y - cy, pointer.x - cx)
      let d = a - s.grip
      d -= round(d / TAU) * TAU
      s.grip = a
      s.moved += abs(d)
      if (!pointer.down) {
        s.held = false
        if (s.moved < 0.12) flip(1)
        else s.goal = round((s.angle + s.spin * 0.3) / PI) * PI
      } else if (dt) {
        d *= min(1, hypot(pointer.x - cx, pointer.y - cy) / 25)
        s.angle += d
        s.spin += (clamp(d / dt, -26, 26) - s.spin) * 0.4
      }
    } else {
      const loose = abs(s.spin) > 9
      if (loose) s.goal = round((s.angle + s.spin * 0.25) / PI) * PI
      for (let k = 0; k < 4; k++) {
        s.spin += ((loose ? 0 : (s.goal - s.angle) * 60) - s.spin * (loose ? 1.4 : 10)) * (dt / 4)
        s.angle += s.spin * (dt / 4)
      }
    }
    if (reduced && !s.held) s.angle = s.goal

    /* sand */
    if (!done) {
      let gx = sin(s.angle)
      const gy = cos(s.angle)
      if (abs(gx) < 0.06) gx = 0
      s.acc = reduced ? 260 : min(s.acc + dt * 95, 6)
      s.flow = reduced ? 1e4 : min(s.flow + (dt * s.count) / max(1, seconds), 3)
      while (s.acc >= 1) {
        s.acc--
        fall(gx, gy)
      }
      let up = 0
      for (let i = 0; i < COLS * ROWS; i++) if (sand[i] && i < (COLS * ROWS) / 2 === gy > 0) up++
      s.empty = up ? 0 : s.empty + dt
      if (s.empty > 0.7 && !s.held && !reduced) {
        s.empty = 0
        flip(1)
      }
    }

    /* paint */
    ctx.save()
    ctx.translate(cx, cy)
    ctx.rotate(s.angle)
    const glass = () => {
      ctx.beginPath()
      for (let i = 0; i <= 80; i++) {
        const u = i < 41 ? i / 20 - 1 : 1 - (i - 41) / 19.5
        const x = (bulb(u) * wide * 0.5 + cell * 1.1) * (i < 41 ? 1 : -1)
        ctx.lineTo(x, (u * ROWS * cell) / 2 + sign(u) * cell * 0.6)
      }
      ctx.closePath()
    }
    const tall = (ROWS * cell) / 2
    ctx.globalAlpha = max(0, 1 - out * 5)
    /* posts behind the glass */
    const post = size * 0.032
    ctx.fillStyle = frameColor
    ctx.beginPath()
    for (const k of [-1, 1]) ctx.roundRect(k * (wide / 2 + size * 0.045) - post / 2, -tall, post, tall * 2, post / 2)
    ctx.fill()
    ctx.fillStyle = 'rgba(0,0,0,.28)'
    ctx.fill()
    glass()
    ctx.fillStyle = 'rgba(150,190,235,.16)'
    ctx.fill()

    for (let c = 1; c < 4; c++) {
      ctx.fillStyle = sandColors[(c - 1) % sandColors.length] || COLORS[0]
      for (let i = 0; i < COLS * ROWS; i++) {
        if (sand[i] !== c) continue
        let x = ((i % COLS) - COLS / 2) * cell
        let y = (((i / COLS) | 0) - ROWS / 2) * cell
        if (done) {
          // every grain flies off on its own path, worked out from its number
          const a = i * 2.399
          const v = 60 + ((i * 7919) % 97) * 3.2
          const ux = x * cos(s.angle) - y * sin(s.angle) + cos(a) * v * out
          const uy = x * sin(s.angle) + y * cos(s.angle) + (sin(a) * v - 130) * out + 520 * out * out
          x = ux * cos(s.angle) + uy * sin(s.angle)
          y = uy * cos(s.angle) - ux * sin(s.angle)
          ctx.globalAlpha = clamp(2 - out * 2.4, 0, 1)
        }
        ctx.fillRect(x, y, cell + 0.35, cell + 0.35)
      }
    }
    ctx.globalAlpha = max(0, 1 - out * 5)

    /* glass in front of the sand: outline, a streak of light and the wooden ends */
    glass()
    ctx.strokeStyle = 'rgba(205,225,250,.75)'
    ctx.lineWidth = size * 0.014
    ctx.stroke()
    ctx.strokeStyle = 'rgba(255,255,255,.55)'
    ctx.lineWidth = size * 0.022
    ctx.lineCap = 'round'
    for (const k of [-1, 1]) {
      ctx.beginPath()
      for (let i = 0; i < 8; i++) ctx.lineTo(-bulb(k * (0.4 + i * 0.055)) * wide * 0.36, k * (0.4 + i * 0.055) * tall)
      ctx.stroke()
    }
    const cap = size * 0.075
    for (const k of [-1, 1]) {
      const y = k * (tall + cap * 0.55) - cap / 2
      const half = wide / 2 + size * 0.085
      ctx.beginPath()
      ctx.roundRect(-half, y, half * 2, cap, cap * 0.35)
      ctx.fillStyle = frameColor
      ctx.fill()
      const g = ctx.createLinearGradient(-half, 0, half, 0)
      g.addColorStop(0, 'rgba(0,0,0,.35)')
      g.addColorStop(0.3, 'rgba(255,255,255,.35)')
      g.addColorStop(0.55, 'rgba(255,255,255,0)')
      g.addColorStop(1, 'rgba(0,0,0,.4)')
      ctx.fillStyle = g
      ctx.fill()
      ctx.fillStyle = 'rgba(40,18,0,.25)'
      ctx.fillRect(-half + 2, y + cap * 0.44, half * 2 - 4, cap * 0.12)
    }
    ctx.restore()
    return !reduced
  }

  const press = (x: number, y: number) => {
    const c = cos(s.angle)
    const n = sin(s.angle)
    const lx = (x - cx) * c + (y - cy) * n
    const ly = (y - cy) * c - (x - cx) * n
    if (abs(lx) > W / 2 + 6 || abs(ly) > size / 2 + 8) return false
    s.held = true
    s.moved = 0
    s.grip = Math.atan2(y - cy, x - cx)
    return true
  }

  return (
    <Loader
      draw={draw}
      press={press}
      poke={(dir) => flip(dir || 1)}
      done={done}
      tail={0.85}
      play={enabled}
      w={W}
      h={size}
      bleed={[bleed, sides, bleed, sides]}
      label={label}
      className={className}
      style={style}
    >
      {children}
    </Loader>
  )
}
