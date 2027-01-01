import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface DarumaEyeGoalProps extends AnticProps {
  /** The goal or task card the doll stands on. */
  children?: ReactNode
  /** Eyes painted in: 0 none, 1 goal set, 2 goal reached. Default 0. */
  eyes?: number
  /** Colour of the doll. Default `"#d92b2b"`. */
  color?: string
  /** Colour of the brushwork and confetti. Default `"#ffcf4a"`. */
  gold?: string
  /** Word painted on the belly. Default `"GOAL"`. */
  text?: string
  /** Width of the doll in px. Default 104. */
  size?: number
  /** Where it stands along the top edge, 0 to 1. Default 0.78. */
  position?: number
  /** Called when the user paints an eye, or wipes both to start again. */
  onEyes?: (eyes: 0 | 1 | 2) => void
  className?: string
  style?: CSSProperties
}

const TOP = 176
const SIDE = 26
const BELOW = 30
const { sin, cos, abs, min, max, hypot, sign, PI } = Math

/**
 * A round daruma doll with blank eyes. Tap one eye to paint it when you set a
 * goal and the other when you get there. Shove it or throw it: it always rights itself.
 */
export function DarumaEyeGoal({
  children,
  eyes = 0,
  color = '#d92b2b',
  gold = '#ffcf4a',
  text = 'GOAL',
  size = 104,
  position = 0.78,
  onEyes,
  className,
  style,
  ...schedule
}: DarumaEyeGoalProps) {
  const enabled = useEnabled(schedule)
  const R = size / 2
  const s = useRef({
    x: 0, y: 0, vx: 0, vy: 0, // where it touches the ground
    a: 0, va: 0, // lean
    squash: 0, sv: 0,
    held: false,
    drag: false,
    sx: 0, sy: 0, gx: 0, gy: 0,
    ink: [0, 0], // how much of each eye is painted
    eyes: 0,
    joy: 0,
    key: '',
    bits: [] as { x: number; y: number; vx: number; vy: number; a: number; r: number; life: number; c: number }[],
  }).current

  /** Pointer to doll coordinates: units of R, origin at the middle of the doll. */
  const local = (x: number, y: number) => {
    const dx = x - s.x
    const dy = y - (s.y - R)
    return [(dx * cos(s.a) + dy * sin(s.a)) / R, (dy * cos(s.a) - dx * sin(s.a)) / R]
  }
  const hit = (x: number, y: number) => hypot(...(local(x, y) as [number, number])) < 1.08
  const grab = (x: number, y: number) => {
    if (!hit(x, y)) return false
    s.held = true
    s.drag = false
    s.sx = x
    s.sy = y
    s.gx = s.x - x
    s.gy = s.y - y
    s.sv += 3
    return true
  }
  /** Paint the eye nearest to `side`, or wipe both when the doll is finished. */
  const paint = (side: number) => {
    if (s.eyes > 1) s.eyes = 0
    else {
      s.eyes++
      if (s.eyes === 1) s.ink = side < 0 ? [0.01, 0] : [0, 0.01]
      if (s.eyes === 2) party()
    }
    onEyes?.(s.eyes as 0 | 1 | 2)
    wake()
  }
  const party = () => {
    s.joy = 1
    s.vy = -Math.sqrt(3800 * max(10, TOP - size - 10))
    s.va = 0
    s.y -= 1
    for (let i = 0; i < 60; i++) {
      const v = rand(120, 430)
      const a = rand(-PI, 0)
      s.bits.push({ x: s.x, y: s.y - R, vx: cos(a) * v, vy: sin(a) * v - 80, a: rand(0, TAU), r: rand(3, 6), life: rand(1, 2.2), c: i % 3 })
    }
    s.bits.splice(0, s.bits.length - 120)
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const lo = SIDE + R
    const hi = w - SIDE - R
    const key = `${w} ${size} ${position}`
    if (s.key !== key) {
      s.key = key
      s.x = clamp(SIDE + (w - SIDE * 2) * position, lo, hi)
      s.y = TOP
      s.va = 1.6
    }
    if (s.held && !s.drag && hypot(pointer.x - s.sx, pointer.y - s.sy) > 6) s.drag = true
    if (s.held && !pointer.down) {
      s.held = false
      if (!s.drag) {
        const [lx, ly] = local(s.sx, s.sy)
        if (abs(ly + 0.2) < 0.36 && abs(lx) < 0.78) paint(lx)
        else if (!reduced) s.va += (lx || 1) * -4.5 // a poke tips it over
      }
      s.drag = false
    }
    let busy = s.held
    if (s.held && s.drag) {
      const tx = clamp(pointer.x + s.gx, lo - 20, hi + 20)
      const ty = clamp(pointer.y + s.gy, R * 2 + 6, TOP)
      const k = reduced ? 1 : min(1, dt * 26)
      if (dt && !reduced) {
        s.vx = ((tx - s.x) * k) / dt
        s.vy = ((ty - s.y) * k) / dt
      }
      s.x += (tx - s.x) * k
      s.y += (ty - s.y) * k
      if (!reduced) s.va += (clamp(s.vx * 0.0016, -0.9, 0.9) - s.a) * 90 * dt - s.va * 9 * dt
    } else if (!reduced) {
      const air = s.y < TOP
      s.vy += 1900 * dt
      s.y += s.vy * dt
      if (s.y >= TOP) {
        s.y = TOP
        if (s.vy > 90) {
          s.sv += s.vy * 0.009
          s.vy *= -0.34
          s.va += clamp(s.vx * 0.006, -4, 4)
          s.vx *= 0.7
        } else s.vy = 0
      }
      if (!air) {
        // heavy at the bottom: leaning rolls it along, and the weight brings it back
        s.vx += (s.va * R * 0.75 - s.vx) * min(1, dt * 9)
        s.va -= sin(s.a) * 92 * dt
        s.va *= Math.exp(-dt * (abs(s.a) + abs(s.va) < 0.25 ? 4 : 1.9))
      } else s.va -= sin(s.a) * 8 * dt
      s.x += s.vx * dt
      if (s.x < lo || s.x > hi) {
        s.x = clamp(s.x, lo, hi)
        s.va -= sign(s.vx) * min(3, abs(s.vx) * 0.006)
        s.vx *= -0.5
      }
    }
    if (reduced) {
      s.a = 0
      if (!s.held) s.y = TOP
    } else {
      s.va = clamp(s.va, -16, 16)
      s.a += s.va * dt
      if (abs(s.a) > PI) s.a -= sign(s.a) * TAU
      s.sv += (-s.squash * 520 - s.sv * 15) * dt
      s.squash = clamp(s.squash + s.sv * dt, -0.2, 0.25)
    }
    busy ||= s.y < TOP || abs(s.va) + abs(s.a) > 0.012 || abs(s.sv) > 0.02
    for (let i = 0; i < 2; i++) {
      const goal = s.eyes > 1 || (s.eyes && s.ink[i]) ? 1 : 0
      if (s.ink[i] !== goal) {
        s.ink[i] = reduced ? goal : goal ? min(1, s.ink[i] + dt * 3) : max(0, s.ink[i] - dt * 4)
        busy = true
      }
    }
    if (s.joy) {
      s.joy = max(0, s.joy - (reduced ? 1 : dt * 0.45))
      busy = true
    }

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    ctx.clearRect(0, 0, w, h)
    const up = clamp((TOP - s.y) / 120, 0, 1)
    ctx.fillStyle = `rgba(0,0,0,${0.4 - up * 0.3})`
    ctx.beginPath()
    ctx.ellipse(s.x + sin(s.a) * R * 0.3, TOP, R * (0.72 - up * 0.3), 4, 0, 0, TAU)
    ctx.fill()
    ctx.save()
    ctx.translate(s.x, s.y)
    ctx.scale(1 + s.squash, 1 - s.squash)
    ctx.translate(0, -R)
    ctx.rotate(s.a)
    ctx.scale(R, R)
    doll(ctx)
    ctx.restore()

    for (const b of s.bits) {
      b.life -= dt
      b.vx *= 1 - 1.6 * dt
      b.vy = min(b.vy + 620 * dt, 130)
      b.x += (b.vx + sin(t * 6 + b.a) * 22) * dt
      b.y += b.vy * dt
      ctx.save()
      ctx.globalAlpha = clamp(b.life * 2, 0, 1) * clamp(min(b.y, h - b.y) / 16, 0, 1)
      ctx.translate(b.x, b.y)
      ctx.rotate(b.a + t * 4)
      ctx.scale(1, cos(t * 9 + b.a))
      ctx.fillStyle = [gold, color, '#fff'][b.c]
      ctx.fillRect(-b.r, -b.r * 0.6, b.r * 2, b.r * 1.2)
      ctx.restore()
    }
    s.bits = reduced ? [] : s.bits.filter((b) => b.life > 0)
    return !reduced && (busy || !!s.bits.length)
  }

  const doll = (ctx: CanvasRenderingContext2D) => {
    const el = (x: number, y: number, rx: number, ry = rx, a = 0) => {
      ctx.beginPath()
      ctx.ellipse(x, y, rx, ry, a, 0, TAU)
    }
    const body = () => {
      ctx.beginPath()
      ctx.moveTo(0, -1)
      ctx.bezierCurveTo(0.55, -1, 0.82, -0.62, 0.9, -0.12)
      ctx.bezierCurveTo(1.08, 0.5, 0.62, 1, 0, 1)
      ctx.bezierCurveTo(-0.62, 1, -1.08, 0.5, -0.9, -0.12)
      ctx.bezierCurveTo(-0.82, -0.62, -0.55, -1, 0, -1)
    }
    body()
    ctx.fillStyle = color
    ctx.fill()
    ctx.save()
    ctx.clip()
    const g = ctx.createRadialGradient(-0.35, -0.55, 0.05, 0, 0, 1.25)
    g.addColorStop(0, 'rgba(255,255,255,.42)')
    g.addColorStop(0.4, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(50,0,20,.6)')
    ctx.fillStyle = g
    ctx.fillRect(-1.1, -1.1, 2.2, 2.2)
    // gold brushwork down the robe
    ctx.strokeStyle = gold
    ctx.lineCap = ctx.lineJoin = 'round'
    for (const d of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        ctx.lineWidth = 0.05 - i * 0.008
        ctx.beginPath()
        ctx.moveTo(d * (0.94 - i * 0.12), 0.16 + i * 0.12)
        ctx.quadraticCurveTo(d * (0.72 - i * 0.12), 0.52 + i * 0.06, d * (0.6 - i * 0.05), 0.98)
        ctx.stroke()
      }
    }
    ctx.restore()
    // face
    const face = () => {
      ctx.beginPath()
      ctx.moveTo(0, -0.62)
      ctx.bezierCurveTo(0.2, -0.78, 0.74, -0.7, 0.72, -0.2)
      ctx.bezierCurveTo(0.72, 0.2, 0.4, 0.38, 0, 0.36)
      ctx.bezierCurveTo(-0.4, 0.38, -0.72, 0.2, -0.72, -0.2)
      ctx.bezierCurveTo(-0.74, -0.7, -0.2, -0.78, 0, -0.62)
    }
    face()
    ctx.fillStyle = '#ffe6cf'
    ctx.fill()
    ctx.strokeStyle = gold
    ctx.lineWidth = 0.045
    ctx.stroke()
    ctx.save()
    face()
    ctx.clip()
    ctx.fillStyle = `rgba(255,90,90,${0.22 + s.joy * 0.4})`
    el(-0.5, 0.1, 0.17, 0.12)
    ctx.fill()
    el(0.5, 0.1, 0.17, 0.12)
    ctx.fill()
    ctx.restore()
    ctx.strokeStyle = '#1c1416'
    ctx.fillStyle = '#1c1416'
    const lift = s.joy > 0 ? 0.05 : 0
    for (const d of [-1, 1]) {
      // brow, moustache, eye
      ctx.beginPath()
      ctx.moveTo(d * 0.08, -0.45 - lift)
      ctx.quadraticCurveTo(d * 0.36, -0.72 - lift, d * 0.66, -0.4 - lift)
      ctx.quadraticCurveTo(d * 0.38, -0.56 - lift, d * 0.08, -0.45 - lift)
      ctx.fill()
      ctx.lineWidth = 0.035
      for (let i = 0; i < 3; i++) {
        ctx.beginPath()
        ctx.moveTo(d * 0.12, 0.14 + i * 0.03)
        ctx.quadraticCurveTo(d * (0.36 - i * 0.03), 0.1 + i * 0.08, d * (0.56 - i * 0.1), 0.2 + i * 0.05)
        ctx.stroke()
      }
      el(d * 0.31, -0.2, 0.215)
      ctx.fillStyle = '#fff'
      ctx.fill()
      ctx.lineWidth = 0.045
      ctx.stroke()
      ctx.fillStyle = '#1c1416'
      const k = s.ink[d < 0 ? 0 : 1]
      if (k > 0) {
        // the brush goes round, filling the pupil
        ctx.beginPath()
        ctx.lineWidth = 0.13
        if (k < 1) ctx.arc(d * 0.31, -0.2, 0.068, -PI / 2, -PI / 2 + k * TAU)
        ctx.stroke()
        el(d * 0.31, -0.2, 0.13 * (k < 1 ? k * k : 1))
        ctx.fill()
        ctx.fillStyle = '#fff'
        el(d * 0.31 + 0.045, -0.25, 0.035 * k)
        ctx.fill()
        ctx.fillStyle = '#1c1416'
      }
    }
    ctx.lineWidth = 0.04
    ctx.beginPath()
    ctx.arc(0, -0.04, 0.075, 0.2, PI - 0.2)
    ctx.stroke()
    ctx.beginPath()
    if (s.joy > 0) {
      ctx.fillStyle = '#b3202c'
      ctx.arc(0, 0.13, 0.13, 0, PI)
      ctx.closePath()
      ctx.fill()
    } else ctx.arc(0, 0.27, 0.12, PI + 0.5, -0.5)
    ctx.stroke()
    // belly
    ctx.fillStyle = gold
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.save()
    ctx.scale(0.01, 0.01)
    ctx.font = '900 30px Georgia,serif'
    ctx.fillText(text, 0, 66, 92)
    ctx.restore()
    ctx.fillStyle = 'rgba(255,255,255,.55)'
    el(-0.42, -0.78, 0.17, 0.07, -0.6)
    ctx.fill()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    const n = clamp(Math.round(eyes), 0, 2)
    if (n > s.eyes && n === 2) party()
    s.eyes = n
    if (n === 1 && !s.ink[0] && !s.ink[1]) s.ink[0] = 0.01
    wake()
  }, [eyes])

  // a press only belongs to the toy when it lands on it; everything else passes through
  const press = useRef(grab)
  press.current = grab
  useEffect(() => {
    const c = ref.current
    if (!c || !enabled) return
    const start = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'changedTouches' in e ? e.changedTouches[0] : e
      const r = c.getBoundingClientRect()
      if (('button' in e && e.button) || !press.current(p.clientX - r.left, p.clientY - r.top)) return
      e.preventDefault()
      wake()
    }
    window.addEventListener('mousedown', start)
    window.addEventListener('touchstart', start, { passive: false })
    return () => {
      window.removeEventListener('mousedown', start)
      window.removeEventListener('touchstart', start)
      c.style.pointerEvents = 'none'
    }
  }, [enabled])

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {enabled && (
        // the same thing for the keyboard
        <button
          type="button"
          aria-label="Paint one eye of the daruma doll"
          onClick={() => paint(s.ink[0] ? 1 : -1)}
          style={{ position: 'absolute', left: `clamp(0px, calc(${position * 100}% - ${R}px), calc(100% - ${size}px))`, top: -size, width: size, height: size, borderRadius: R, border: 0, padding: 0, background: 'none', pointerEvents: 'none' }}
        />
      )}
      {children}
    </AnticHost>
  )
}
