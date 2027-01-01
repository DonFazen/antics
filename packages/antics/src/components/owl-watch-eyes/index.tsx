import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface OwlWatchEyesProps extends AnticProps {
  /** The card or bar the owl perches on. */
  children: ReactNode
  /** Height of the owl in px. Default 118. */
  size?: number
  /** Which top corner it starts on. Default `"right"`. */
  side?: 'left' | 'right'
  /** Feather colour. Default `"#8a6a4f"`. */
  color?: string
  /** Colour of the face and belly. Default `"#f2e2c6"`. */
  bellyColor?: string
  /** Eye colour. Default `"#ffc83d"`. */
  eyeColor?: string
  /** Turns of the head before it lets go, 1 to 4. Default 2. */
  turns?: number
  /** Called when the wound-up head whips back. */
  onUnwind?: () => void
  className?: string
  style?: CSSProperties
}

interface Feather { x: number; y: number; vx: number; vy: number; a: number; age: number }

const { abs, atan2, cos, exp, hypot, max, min, sign, sin, PI } = Math
const TOP = 240
const SIDE = 60
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * An owl on the corner of a card that never takes its eyes off the cursor.
 * Circle it and its head turns with you, round and round, until it can go no
 * further and whips back in a cloud of feathers. Tap it and it flies to the
 * other corner.
 */
export function OwlWatchEyes({
  children,
  size = 118,
  side = 'right',
  color = '#8a6a4f',
  bellyColor = '#f2e2c6',
  eyeColor = '#ffc83d',
  turns = 2,
  onUnwind,
  className,
  style,
  ...schedule
}: OwlWatchEyesProps) {
  const enabled = useEnabled(schedule)
  const S = size
  const s = useRef({
    set: '',
    right: true,
    x: 0,
    y: 0,
    k: 1, // flight, 1 when perched
    x0: 0,
    wound: 0, // how far the cursor has gone round it, in radians
    last: NaN,
    rest: 0,
    roll: 0,
    vroll: 0,
    free: false, // the head is spinning back
    dizzy: 0,
    fluff: 0,
    hop: 0,
    lean: 0,
    was: false,
    quiet: 0,
    lid: 0,
    feathers: [] as Feather[],
    cursor: '',
  }).current
  const hit = (x: number, y: number) => s.k >= 1 && hypot((x - s.x) * 1.35, y - TOP + S * 0.5) < S * 0.56

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    const inset = SIDE + S * 0.42
    if (s.set !== side) {
      s.set = side
      s.right = side !== 'left'
      s.k = 1
    }
    const home = s.right ? w - inset : inset
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    const moult = (n: number, power: number) => {
      while (n-- > 0 && s.feathers.length < 40) {
        const a = rand(0, TAU)
        s.feathers.push({ x: s.x + cos(a) * S * 0.25, y: TOP + s.y - S * 0.6 + sin(a) * S * 0.2, vx: cos(a) * power * rand(0.4, 1), vy: sin(a) * power - 60, a, age: rand(0, 0.5) })
      }
    }

    if (pressed && over) {
      s.x0 = s.x
      s.right = !s.right
      s.k = reduced ? 1 : 0
      s.fluff = 1
      s.wound = 0
      moult(reduced ? 0 : 5, 120)
    }

    /* perched, or off to the other corner */
    if (s.k < 1) {
      s.k = min(1, s.k + dt / 1.15)
      const e = s.k * s.k * (3 - 2 * s.k)
      s.x = lerp(s.x0, home, e)
      s.y = -sin(s.k * PI) * (TOP - S * 1.25)
      s.lean = lerp(s.lean, sign(home - s.x0) * 0.3 * sin(s.k * PI), min(1, dt * 12))
      if (s.k === 1) s.hop = 1
    } else {
      s.x = home
      s.y = 0
      s.lean *= exp(-12 * dt)
    }
    s.hop = max(0, s.hop - dt * 4)

    /* add up how far the cursor has travelled round the head */
    const cx = s.x
    const cy = TOP + s.y - S * 0.66
    const dx = px - cx
    const dy = py - cy
    const far = hypot(dx, dy)
    const th = atan2(dy, dx)
    const limit = clamp(turns, 1, 4) * TAU
    if (pointer.inside && far > S * 0.2 && s.k >= 1 && !s.free && !reduced) {
      if (s.last === s.last) {
        const d = atan2(sin(th - s.last), cos(th - s.last))
        if (abs(d) > 0.004) {
          s.wound += d
          s.rest = 0
        }
      }
      s.last = th
    } else s.last = NaN
    s.rest += dt
    if (s.rest > 0.7) s.wound *= exp(-2.4 * dt)
    // the first half turn is only a glance; after that the head goes round with you
    const want = sign(s.wound) * max(0, abs(s.wound) - PI * 0.8)
    if (s.free) {
      s.vroll += (-s.roll * 95 - s.vroll * 5.5) * dt
      s.roll += s.vroll * dt
      if (abs(s.roll) < 0.05 && abs(s.vroll) < 0.4) s.free = false
    } else {
      const from = s.roll
      s.roll = lerp(s.roll, want + clamp(dx / 900, -0.22, 0.22), reduced ? 1 : min(1, dt * 16))
      s.vroll = (s.roll - from) / (dt || 1)
      if (abs(want) > limit) {
        // that is as far as a neck goes
        s.free = true
        s.wound = 0
        s.dizzy = 2.6
        s.fluff = 1.4
        moult(18, 260)
        onUnwind?.()
      }
    }
    const strain = clamp(abs(s.roll) / limit, 0, 1) * (s.free ? 0 : 1)
    s.dizzy = max(0, s.dizzy - dt)
    s.fluff = max(0, lerp(s.fluff, over ? 0.55 : 0, min(1, dt * 4)))
    s.quiet = pointer.inside && (over || hypot(pointer.vx, pointer.vy) > 6) ? 0 : s.quiet + dt
    // eyes: a slow, contented blink when you hover, a quick one now and then
    const slow = over && s.k >= 1 ? 0.5 - 0.5 * cos(t * 2.2) : 0
    const quick = (t * 0.19) % 1 > 0.97 ? 1 : 0
    s.lid = reduced ? 0 : lerp(s.lid, max(slow, quick, s.quiet > 12 ? 1 : 0), min(1, dt * 14))

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const dark = mix(color, '#1a0f14', 38)
    const pale = mix(color, bellyColor, 45)
    const air = s.k < 1
    const flap = air ? sin(t * 22) : 0
    const f = 1 + s.fluff * 0.07 + (reduced ? 0 : sin(t * 1.7) * 0.008)
    ctx.save()
    ctx.translate(s.x, TOP + s.y)
    ctx.rotate(s.lean)
    ctx.scale(S * f * (1 + s.hop * 0.08), S * (f - s.hop * 0.1))
    /* tail and open wings go behind */
    ctx.fillStyle = dark
    ctx.beginPath()
    ctx.moveTo(-0.13, -0.2)
    ctx.lineTo(-0.1, 0.12)
    ctx.quadraticCurveTo(0, 0.17, 0.1, 0.12)
    ctx.lineTo(0.13, -0.2)
    ctx.fill()
    if (air) {
      for (const k of [-1, 1]) {
        ctx.save()
        ctx.translate(k * 0.24, -0.46)
        ctx.scale(k, 1)
        ctx.rotate(-flap * 0.75 - 0.1)
        for (let i = 0; i < 5; i++) {
          ctx.fillStyle = i % 2 ? color : dark
          ell(ctx, 0.32 - i * 0.035, 0.03 + i * 0.045, 0.36 - i * 0.035, 0.075, 0.12 + i * 0.16)
        }
        ctx.restore()
      }
    }
    /* body */
    const g = ctx.createLinearGradient(-0.3, 0, 0.3, 0)
    g.addColorStop(0, dark)
    g.addColorStop(0.4, color)
    g.addColorStop(1, dark)
    ctx.fillStyle = g
    ctx.beginPath()
    ctx.moveTo(-0.28, -0.5)
    ctx.bezierCurveTo(-0.38, -0.2, -0.26, -0.01, 0, -0.01)
    ctx.bezierCurveTo(0.26, -0.01, 0.38, -0.2, 0.28, -0.5)
    ctx.quadraticCurveTo(0, -0.75, -0.28, -0.5)
    ctx.fill()
    ctx.fillStyle = bellyColor
    ell(ctx, 0, -0.25, 0.215, 0.225)
    ctx.strokeStyle = pale
    ctx.lineWidth = 0.022
    ctx.beginPath()
    for (let r = 0; r < 4; r++) {
      for (let i = 0; i < 4 - (r % 2); i++) {
        const x = (i - (3 - (r % 2)) / 2) * 0.1
        const y = -0.36 + r * 0.08 - s.fluff * 0.01 * r
        ctx.moveTo(x - 0.035, y)
        ctx.quadraticCurveTo(x, y + 0.05 + s.fluff * 0.015, x + 0.035, y)
      }
    }
    ctx.stroke()
    if (!air) {
      for (const k of [-1, 1]) {
        const lift = s.fluff * 0.14
        for (let i = 0; i < 3; i++) {
          ctx.fillStyle = i % 2 ? color : dark
          ell(ctx, k * (0.275 - i * 0.012 + lift * 0.3), -0.29 + i * 0.045, 0.085 - i * 0.012, 0.21 - i * 0.03, -k * (0.12 + lift))
        }
      }
    }
    /* feet */
    ctx.strokeStyle = '#e59a3a'
    ctx.lineWidth = 0.04
    ctx.beginPath()
    for (const k of [-1, 1]) {
      for (const j of [-0.045, 0, 0.045]) {
        ctx.moveTo(k * 0.11, -0.03 + (air ? 0.04 : 0))
        ctx.lineTo(k * 0.11 + j, air ? 0.08 : 0.012)
      }
    }
    ctx.stroke()

    /* the head, on a neck that will turn quite a long way */
    ctx.translate(0, -0.66)
    if (strain > 0.05) {
      // twisted feathers at the neck
      ctx.strokeStyle = dark
      ctx.lineWidth = 0.025
      ctx.beginPath()
      for (let i = -3; i <= 3; i++) {
        ctx.moveTo(i * 0.07, 0.27)
        ctx.quadraticCurveTo(i * 0.07 + sign(s.roll) * strain * 0.12, 0.22, i * 0.06 + sign(s.roll) * strain * 0.18, 0.15)
      }
      ctx.stroke()
      ctx.translate(sin(t * 50) * 0.012 * strain, 0)
    }
    ctx.rotate(s.roll)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-0.33, -0.34)
    ctx.quadraticCurveTo(-0.16, -0.27, 0, -0.27)
    ctx.quadraticCurveTo(0.16, -0.27, 0.33, -0.34)
    ctx.bezierCurveTo(0.34, -0.2, 0.36, -0.1, 0.33, 0.02)
    ctx.bezierCurveTo(0.26, 0.3, -0.26, 0.3, -0.33, 0.02)
    ctx.bezierCurveTo(-0.36, -0.1, -0.34, -0.2, -0.33, -0.34)
    ctx.fill()
    ctx.fillStyle = bellyColor
    for (const k of [-1, 1]) ell(ctx, k * 0.145, 0, 0.178, 0.19, k * 0.25)
    ctx.fillStyle = color
    ctx.beginPath()
    ctx.moveTo(-0.09, -0.24)
    ctx.quadraticCurveTo(0, -0.05, 0, 0.02)
    ctx.quadraticCurveTo(0, -0.05, 0.09, -0.24)
    ctx.fill()
    // the pupils stay on the cursor whichever way up the head is
    const e = 0.045 / max(S * 0.5, far)
    const c = cos(-s.roll)
    const n = sin(-s.roll)
    const ex = (dx * c - dy * n) * e
    const ey = (dx * n + dy * c) * e
    const wide = clamp(1 - far / 500, 0, 1) * 0.02 + strain * 0.03
    for (const k of [-1, 1]) {
      const x = k * 0.145
      ctx.fillStyle = dark
      ell(ctx, x, -0.01, 0.137, 0.137)
      ctx.fillStyle = eyeColor
      ell(ctx, x, -0.01, 0.12, 0.12)
      ctx.fillStyle = '#17111a'
      if (s.dizzy > 0) {
        ctx.strokeStyle = '#17111a'
        ctx.lineWidth = 0.02
        ctx.beginPath()
        for (let a = 0; a < 15; a += 0.5) ctx.lineTo(x + cos(a + t * 9 * k) * a * 0.0068, -0.01 + sin(a + t * 9 * k) * a * 0.0068)
        ctx.stroke()
      } else {
        ell(ctx, x + ex, -0.01 + ey, 0.068 + wide, 0.068 + wide)
        ctx.fillStyle = '#fff'
        ell(ctx, x + ex + 0.03, -0.04 + ey, 0.022, 0.022)
      }
      if (s.lid > 0.03) {
        ctx.save()
        ctx.beginPath()
        ctx.arc(x, -0.01, 0.124, 0, TAU)
        ctx.clip()
        ctx.fillStyle = pale
        ctx.fillRect(x - 0.13, -0.15, 0.26, 0.27 * s.lid)
        ctx.fillStyle = dark
        ctx.fillRect(x - 0.13, -0.15 + 0.27 * s.lid, 0.26, 0.018)
        ctx.restore()
      }
    }
    ctx.fillStyle = '#e59a3a'
    ctx.beginPath()
    ctx.moveTo(-0.045, 0.05)
    ctx.quadraticCurveTo(0, 0.02, 0.045, 0.05)
    ctx.quadraticCurveTo(0.03, 0.12, 0, 0.16)
    ctx.quadraticCurveTo(-0.03, 0.12, -0.045, 0.05)
    ctx.fill()
    ctx.restore()

    s.feathers = s.feathers.filter((q) => {
      q.age += dt
      q.vx *= exp(-2.4 * dt)
      q.vy = lerp(q.vy, 46, min(1, dt * 2.4))
      q.x += (q.vx + sin(q.age * 4 + q.a) * 34) * dt
      q.y += q.vy * dt
      ctx.save()
      ctx.translate(q.x, q.y)
      ctx.rotate(q.a + sin(q.age * 4 + q.a) * 0.6)
      ctx.globalAlpha = clamp(min(2.6 - q.age, (h - q.y) / 30), 0, 1)
      ctx.fillStyle = q.a > PI ? color : bellyColor
      ell(ctx, 0, 0, S * 0.065, S * 0.022)
      ctx.strokeStyle = dark
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(-S * 0.085, 0)
      ctx.lineTo(S * 0.05, 0)
      ctx.stroke()
      ctx.restore()
      return q.age < 2.6
    })

    const cur = over ? 'pointer' : ''
    if (cur !== s.cursor) document.documentElement.style.cursor = s.cursor = cur
    // eyes shut and nobody about: asleep, and nothing is drawn
    if (reduced || (s.quiet > 14 && !s.free && !s.feathers.length && s.k >= 1 && abs(s.wound) < 0.05)) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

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
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 40, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, rot = 0) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, rot, 0, TAU)
  ctx.fill()
}
