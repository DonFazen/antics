import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface PullCordLampProps extends AnticProps {
  /** The navbar or card the lamp hangs from. */
  children: ReactNode
  /** Is the lamp lit? Leave it out to let the lamp keep its own state. */
  on?: boolean
  /** Called with the new state each time the cord is tugged. Switch your theme here. */
  onToggle?: (on: boolean) => void
  /** Where it hangs, 0 left to 1 right. Default 0.7. */
  at?: number
  /** Length of the flex in px. Default 70. */
  length?: number
  /** Width of the shade in px. Default 104. */
  size?: number
  /** Shade colour. Default `"#e2574c"`. */
  color?: string
  /** Colour of the light. Default `"#ffdf8f"`. */
  lightColor?: string
  /** Strength of the light, 0 to 1. Default 0.6. */
  glow?: number
  className?: string
  style?: CSSProperties
}

const { abs, atan2, cos, exp, hypot, max, min, sin } = Math
const N = 7 // beads of the pull cord that are simulated
const SIDE = 70
const BELOW = 290
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A lamp hangs from a navbar on its flex, with a pull cord. Tug the cord: it
 * clicks, the light comes on or goes off, and the lamp bounces and sways and
 * throws its light about. Take hold of the shade and it swings like a real one.
 */
export function PullCordLamp({
  children,
  on,
  onToggle,
  at = 0.7,
  length = 70,
  size = 104,
  color = '#e2574c',
  lightColor = '#ffdf8f',
  glow = 0.6,
  className,
  style,
  ...schedule
}: PullCordLampProps) {
  const enabled = useEnabled(schedule)
  const [own, setOwn] = useState(true)
  const lit = on ?? own
  const host = useRef<HTMLDivElement | null>(null)
  const knob = useRef<HTMLButtonElement | null>(null)
  const s = useRef({
    a: 0.12, // swing of the lamp
    va: 0,
    dip: 0, // how far the flex is stretched
    vdip: 0,
    bx: new Float64Array(N),
    by: new Float64Array(N),
    ox: new Float64Array(N),
    oy: new Float64Array(N),
    set: '',
    grab: '' as '' | 'cord' | 'shade',
    gx: 0,
    fired: false,
    light: +lit,
    flick: 0,
    last: lit,
    was: false,
    sx: 0,
    sy: 0,
    cursor: '',
  }).current

  const toggle = () => {
    setOwn(!lit)
    onToggle?.(!lit)
  }
  /** A tug from the keyboard. */
  const tug = () => {
    s.vdip += 260
    s.va += 1.4
    toggle()
    wake()
  }
  const hit = (x: number, y: number) =>
    hypot(x - s.bx[N - 1], y - s.by[N - 1]) < 21 ? 'cord' : hypot((x - s.sx) * 0.9, y - s.sy) < size * 0.46 ? 'shade' : ''

  const draw = ({ ctx, w, h, dt, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    const top = (host.current?.offsetHeight ?? 0) - 1
    const ax = lerp(SIDE + size * 0.5, w - SIDE - size * 0.5, clamp(at, 0, 1))
    const shade = size * 0.5 // height of the shade
    const cord = size * 0.42 + 14
    const seg = cord / (N - 1)
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)

    if (s.last !== lit) {
      s.last = lit
      s.flick = lit && !reduced ? 0.42 : 0
    }

    if (pressed && over) {
      s.grab = over
      s.fired = false
      s.gx = px - s.sx
    }
    /* the pull cord is let go, or the shade is */
    if (!pointer.down && s.grab) {
      if (s.grab === 'cord' && !s.fired) {
        // a tap is a small tug
        s.vdip += 220
        s.va += 0.9
        toggle()
      } else if (s.grab === 'cord') s.vdip -= 260
      s.grab = ''
    }

    /* the lamp: a pendulum on a slightly springy flex */
    const L = length + shade * 0.7
    if (s.grab === 'shade' && !reduced) {
      const want = clamp(atan2(px - s.gx - ax, max(20, py - top)), -1.25, 1.25)
      const from = s.a
      s.a = lerp(s.a, want, min(1, dt * 22))
      s.va = clamp((s.a - from) / (dt || 1), -9, 9)
    } else if (!reduced) {
      // brushing past sets it going a little
      if (over === 'shade') s.va += clamp(pointer.vx, -900, 900) * dt * 0.007
      s.va += (-1500 / L) * sin(s.a) * dt
      s.va *= exp(-(abs(s.a) < 0.08 ? 2.6 : 0.85) * dt)
      s.a = clamp(s.a + s.va * dt, -1.3, 1.3)
    }
    const ex = s.bx[N - 1]
    const ey = s.by[N - 1]

    const reach = length + s.dip
    const nx = sin(s.a)
    const ny = cos(s.a)
    const jx = ax + nx * reach // where the flex meets the shade
    const jy = top + ny * reach
    s.sx = jx + nx * shade * 0.55
    s.sy = jy + ny * shade * 0.55
    // the cord hangs from just inside the rim
    const rx = jx + nx * shade * 0.86 + ny * size * 0.17
    const ry = jy + ny * shade * 0.86 - nx * size * 0.17

    const key = `${w} ${size} ${length} ${at} ${top}`
    if (s.set !== key || reduced) {
      s.set = key
      if (reduced) s.a = s.dip = 0
      for (let i = 0; i < N; i++) {
        s.bx[i] = s.ox[i] = rx
        s.by[i] = s.oy[i] = ry + i * seg
      }
    }
    let stir = 0
    if (!reduced) {
      const keep = exp(-1.7 * dt)
      for (let i = 1; i < N; i++) {
        const vx = clamp((s.bx[i] - s.ox[i]) * keep, -30, 30)
        const vy = clamp((s.by[i] - s.oy[i]) * keep, -30, 30)
        s.ox[i] = s.bx[i]
        s.oy[i] = s.by[i]
        s.bx[i] += vx
        s.by[i] += vy + 1700 * dt * dt
      }
    }
    if (s.grab === 'cord') {
      /* pulled tight, the whole lamp comes down after the hand */
      const far = hypot(px - rx, py - ry)
      const over2 = clamp(far - cord, 0, 60)
      s.vdip = 0
      s.dip = lerp(s.dip, over2 * 0.5, min(1, dt * 24))
      if (far > cord) s.va += clamp((px - rx) / 60, -1, 1) * dt * 9
      if (over2 > 13 && !s.fired) {
        s.fired = true
        toggle()
      }
    } else {
      s.vdip += (-s.dip * 260 - s.vdip * 7) * dt
      s.dip = reduced ? 0 : clamp(s.dip + s.vdip * dt, -length * 0.4, 40)
    }
    if (!reduced) {
      for (let it = 0; it < 10; it++) {
        s.bx[0] = rx
        s.by[0] = ry
        if (s.grab === 'cord') {
          const d = hypot(px - rx, py - ry) || 1
          const m = min(1, (cord + 16) / d) // the knob stays on the cord however far you pull
          s.bx[N - 1] = rx + (px - rx) * m
          s.by[N - 1] = ry + (py - ry) * m
        }
        for (let i = 1; i < N; i++) {
          const dx = s.bx[i] - s.bx[i - 1]
          const dy = s.by[i] - s.by[i - 1]
          const d = hypot(dx, dy) || 1
          if (d < seg) continue
          const e = (d - seg) / d
          const f = i === 1 ? 0 : 0.5
          s.bx[i - 1] += dx * e * f
          s.by[i - 1] += dy * e * f
          s.bx[i] -= dx * e * (1 - f)
          s.by[i] -= dy * e * (1 - f)
        }
      }
      for (let i = 1; i < N; i++) stir = max(stir, abs(s.bx[i] - s.ox[i]) + abs(s.by[i] - s.oy[i]))
      stir = max(stir, hypot(s.bx[N - 1] - ex, s.by[N - 1] - ey))
    }

    /* ---------------- drawing ---------------- */
    s.flick = max(0, s.flick - dt)
    const steady = lit ? (s.flick > 0 && sin(s.flick * 60) > 0.1 ? 0.25 : 1) : 0
    s.light = reduced ? +lit : lerp(s.light, steady, min(1, dt * (lit ? 30 : 11)))
    const light = s.light
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    ctx.strokeStyle = '#59607a'
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.moveTo(ax, top)
    ctx.lineTo(jx, jy)
    ctx.stroke()
    ctx.fillStyle = '#59607a'
    ctx.beginPath()
    ctx.roundRect(ax - 13, top - 1, 26, 8, [0, 0, 5, 5])
    ctx.fill()

    ctx.save()
    ctx.translate(jx, jy)
    ctx.rotate(-s.a)
    /* the light it throws, fading before it reaches the edge of the canvas */
    const k = size / 2
    const mouth = shade
    if (light > 0.01) {
      const room = max(60, h - jy - mouth - 6)
      const power = clamp(glow, 0, 1) * light
      const g = ctx.createRadialGradient(0, mouth * 0.6, 4, 0, mouth * 0.6, room)
      g.addColorStop(0, mix(lightColor, 'transparent', 100 - power * 85))
      g.addColorStop(0.4, mix(lightColor, 'transparent', 100 - power * 34))
      g.addColorStop(1, mix(lightColor, 'transparent', 99.9))
      ctx.fillStyle = g
      ctx.beginPath()
      ctx.moveTo(-k * 0.94, mouth)
      ctx.lineTo(-k * 0.94 - room * 0.62, mouth + room)
      ctx.lineTo(k * 0.94 + room * 0.62, mouth + room)
      ctx.lineTo(k * 0.94, mouth)
      ctx.fill()
    }
    /* bulb, then the shade in front of it */
    ctx.fillStyle = light > 0.02 ? mix('#8d93a6', mix(lightColor, '#fff', 65), light * 100) : '#8d93a6'
    ctx.beginPath()
    ctx.arc(0, mouth * 0.93, k * 0.3, 0, TAU)
    ctx.fill()
    ctx.fillStyle = mix(color, '#12060a', 62 - light * 40)
    ctx.beginPath()
    ctx.ellipse(0, mouth, k, k * 0.13, 0, Math.PI, TAU)
    ctx.fill()
    const g = ctx.createLinearGradient(-k, 0, k, 0)
    g.addColorStop(0, mix(color, '#1a0510', 34))
    g.addColorStop(0.32, mix(color, '#fff', 34 + light * 12))
    g.addColorStop(0.6, color)
    g.addColorStop(1, mix(color, '#1a0510', 44))
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(-k * 0.2, 4)
    ctx.bezierCurveTo(-k * 0.34, mouth * 0.5, -k * 0.94, mouth * 0.45, -k, mouth)
    ctx.quadraticCurveTo(0, mouth * 1.13 - k * 0.24, k, mouth)
    ctx.bezierCurveTo(k * 0.94, mouth * 0.45, k * 0.34, mouth * 0.5, k * 0.2, 4)
    ctx.fill()
    ctx.strokeStyle = mix(color, '#fff', 45)
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.moveTo(-k, mouth)
    ctx.quadraticCurveTo(0, mouth * 1.13 - k * 0.24, k, mouth)
    ctx.stroke()
    ctx.fillStyle = '#c9a35a'
    ctx.beginPath()
    ctx.roundRect(-k * 0.23, -5, k * 0.46, 12, 4)
    ctx.fill()
    ctx.restore()

    /* bead chain and knob */
    ctx.fillStyle = '#d9b46a'
    for (let i = 0; i < N - 1; i++) {
      for (const f of [0, 0.5]) {
        ctx.beginPath()
        ctx.arc(lerp(s.bx[i], s.bx[i + 1], f), lerp(s.by[i], s.by[i + 1], f), 1.9, 0, TAU)
        ctx.fill()
      }
    }
    const kx = s.bx[N - 1]
    const ky = s.by[N - 1]
    const b = ctx.createRadialGradient(kx - 3, ky - 3, 1, kx, ky, 10)
    b.addColorStop(0, '#fff')
    b.addColorStop(0.35, mix(color, '#fff', over === 'cord' || s.grab === 'cord' ? 50 : 25))
    b.addColorStop(1, mix(color, '#1a0510', 30))
    ctx.fillStyle = b
    ctx.beginPath()
    ctx.arc(kx, ky, over === 'cord' || s.grab === 'cord' ? 10 : 8.5, 0, TAU)
    ctx.fill()

    if (knob.current) knob.current.style.transform = `translate(${kx - SIDE - 16}px,${ky - 16}px)`
    const want = s.grab ? 'grabbing' : over ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    if (reduced || (!s.grab && stir < 0.04 && abs(s.a) + abs(s.va) < 0.004 && abs(s.dip) + abs(s.vdip) < 0.1 && abs(light - (lit ? 1 : 0)) < 0.01 && !s.flick)) return false
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      if (hit(p.clientX - r.left, p.clientY - r.top)) e.preventDefault()
    }
    window.addEventListener('mousedown', guard)
    window.addEventListener('touchstart', guard, { passive: false })
    return () => {
      window.removeEventListener('mousedown', guard)
      window.removeEventListener('touchstart', guard)
      if (s.cursor) document.documentElement.style.cursor = s.cursor = ''
    }
  }, [enabled, size])

  return (
    <AnticHost canvasRef={ref} hostRef={host} bleed={[0, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
      {enabled && (
        <button
          ref={knob}
          type="button"
          role="switch"
          aria-checked={lit}
          aria-label="Lamp"
          onClick={tug}
          style={{ position: 'absolute', top: 0, left: 0, width: 32, height: 32, padding: 0, border: 0, borderRadius: 16, background: 'none', pointerEvents: 'none' }}
        />
      )}
    </AnticHost>
  )
}
