import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface HedgehogCurlRollProps extends AnticProps {
  /** The footer or card whose top edge the hedgehog walks on. */
  children: ReactNode
  /** Length of the hedgehog in px. Default 84. */
  size?: number
  /** Spine colour. Default `"#8a5f42"`. */
  color?: string
  /** Face and belly colour. Default `"#f6d9b4"`. */
  faceColor?: string
  /** Colours of the leaves lying about. */
  leafColors?: string[]
  /** How many leaves lie about, at most 24. Default 10. */
  leaves?: number
  /** Bounciness of the ball, 0 to 0.9. Default 0.6. */
  bounce?: number
  /** Called when it shakes the leaves off, with how many there were. */
  onShake?: (leaves: number) => void
  className?: string
  style?: CSSProperties
}

interface Leaf { x: number; y: number; vx: number; vy: number; a: number; va: number; /** Angle on the ball when stuck, else NaN. */ on: number }

const { abs, cos, exp, hypot, max, min, sign, sin, PI } = Math
const TOP = 190
const SIDE = 30
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A hedgehog trundles along the edge and curls into a ball when the cursor
 * comes close. Swipe the ball or throw it: it bounces and rolls, picking up
 * leaves on its spines. Tap it and it shakes them all off.
 */
export function HedgehogCurlRoll({
  children,
  size = 84,
  color = '#8a5f42',
  faceColor = '#f6d9b4',
  leafColors = ['#e8883a', '#d8543a', '#f0bd4a', '#a9b04a'],
  leaves = 10,
  bounce = 0.6,
  onShake,
  className,
  style,
  ...schedule
}: HedgehogCurlRollProps) {
  const enabled = useEnabled(schedule)
  const R = size * 0.4
  const s = useRef({
    w: 0,
    x: -1,
    y: 0, // bottom of the ball, 0 on the edge, negative in the air
    vx: 0,
    vy: 0,
    spin: 0,
    dir: 1,
    face: 1,
    ball: 0, // 0 walking, 1 a ball
    curl: 0, // seconds it stays curled
    step: 0,
    pause: 1,
    shake: 0,
    held: false,
    moved: 0,
    px: 0,
    py: 0,
    lx: 0,
    ly: 0,
    was: false,
    leaves: [] as Leaf[],
    quiet: 0,
    cursor: '',
  }).current
  const hit = (x: number, y: number) => hypot(x - s.x, y - (TOP + s.y - R)) < R * 1.25

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    if (s.w !== w) {
      // a new width: spread everything out in proportion
      const k = s.w ? (w - SIDE * 2) / (s.w - SIDE * 2) : 1
      for (const o of [s, ...s.leaves]) if (o.x >= 0) o.x = SIDE + (o.x - SIDE) * k
      s.w = w
    }
    const lo = SIDE + R
    const hi = w - SIDE - R
    if (s.x < 0) s.x = lerp(lo, hi, 0.3)
    const n = clamp(Math.round(leaves), 0, 24)
    s.leaves.length = min(s.leaves.length, n)
    while (s.leaves.length < n) {
      const u = (s.leaves.length * 0.618 + 0.55) % 1
      s.leaves.push({ x: lerp(SIDE + 8, w - SIDE - 8, u), y: 0, vx: 0, vy: 0, a: rand(-0.5, 0.5), va: 0, on: NaN })
    }
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const over = hit(px, py)
    const cy = TOP + s.y - R
    const near = pointer.inside && hypot(px - s.x, py - cy) < R * 2.6
    const stuck = s.leaves.filter((l) => l.on === l.on)

    if (pressed && over) {
      s.held = true
      s.moved = 0
      s.lx = px - s.x
      s.ly = py - s.y
      if (reduced) s.ball = 1
    }
    if (near || s.held) s.curl = 1.5
    // the first glance of the cursor makes it jump
    if (near && s.ball < 0.05 && !s.y && !reduced) s.vy = -170

    if (s.held) {
      const ox = s.x
      s.moved = max(s.moved, hypot(px - s.lx - s.x, py - s.ly - s.y))
      s.x = clamp(px - s.lx, lo, hi)
      s.y = clamp(py - s.ly, R * 2 - TOP + 6, 0)
      s.spin += (s.x - ox) / R
      s.vx = s.vy = 0
      if (!pointer.down) {
        s.held = false
        if (s.moved < 6) {
          // a tap: shake everything off
          s.shake = 0.6
          s.vy = reduced ? 0 : -330
          if (stuck.length) onShake?.(stuck.length)
          for (const l of stuck) {
            const a = l.on + s.spin
            l.x = clamp(s.x + cos(a) * R + (reduced ? rand(-90, 90) : 0), SIDE + 6, w - SIDE - 6)
            l.y = reduced ? 0 : s.y - R + sin(a) * R
            l.vx = cos(a) * rand(120, 330)
            l.vy = -rand(180, 430)
            l.va = rand(-9, 9)
            l.on = NaN
          }
        } else {
          s.vx = clamp(pointer.vx, -1300, 1300)
          s.vy = clamp(pointer.vy, -900, 500)
        }
      }
    } else {
      /* a swipe through the ball knocks it along; test the whole move, not just where it ended */
      const sx = px - s.px
      const sy = py - s.py
      const d2 = sx * sx + sy * sy
      if (pointer.inside && s.px > -1e3 && d2 > 9 && s.ball > 0.5 && abs(pointer.vx) > 260 && !reduced) {
        const u = clamp(((s.x - s.px) * sx + (cy - s.py) * sy) / d2, 0, 1)
        if (hypot(s.px + sx * u - s.x, s.py + sy * u - cy) < R * 1.1 && abs(s.vx) < abs(pointer.vx) * 0.5) {
          s.vx = clamp(pointer.vx * 0.75, -1000, 1000)
          s.vy = min(s.vy, -90 - min(260, abs(pointer.vx) * 0.12))
        }
      }
      if (s.y < 0 || s.vy) {
        s.vy += 1500 * dt
        s.y += s.vy * dt
        if (s.y >= 0) {
          s.y = 0
          s.vy = s.vy > 110 && s.ball > 0.5 ? -s.vy * bounce : 0
        }
      }
      if (abs(s.vx) > 4) {
        s.x += s.vx * dt
        s.spin += (s.vx * dt) / R
        s.vx *= exp(-(s.y ? 0.25 : 1.15) * dt)
        if (s.y >= 0) s.vx -= sign(s.vx) * min(abs(s.vx), 60 * dt)
        s.curl = max(s.curl, 0.8)
        if (s.x < lo || s.x > hi) {
          s.x = clamp(s.x, lo, hi)
          s.vx *= -0.65
        }
      } else s.vx = 0
    }
    s.px = pointer.inside ? px : -1e4
    s.py = py
    s.x = clamp(s.x, lo, hi)

    /* leaves: stick when rolled over, flutter down when shaken off */
    const rolling = s.ball > 0.6 && (s.held || abs(s.vx) > 20)
    for (const l of s.leaves) {
      if (l.on === l.on) continue
      if (l.y < 0 || l.vy) {
        l.vy = min(l.vy + 700 * dt, 130)
        l.vx *= exp(-1.6 * dt)
        l.x = clamp(l.x + (l.vx + sin(t * 5 + l.a) * 30) * dt, SIDE + 6, w - SIDE - 6)
        l.y += l.vy * dt
        l.a += l.va * dt
        if (l.y >= 0 || reduced) {
          l.y = l.vy = 0
          l.a = sin(l.a) * 0.5
        }
      } else if (rolling && s.y > -8 && abs(l.x - s.x) < max(R * 0.4, abs(s.vx) * dt)) l.on = PI / 2 - s.spin + rand(-0.4, 0.4)
      l.x = clamp(l.x, SIDE + 6, w - SIDE - 6)
    }

    /* uncurled: a wander along the edge */
    s.curl -= dt
    s.shake = max(0, s.shake - dt)
    const balled = s.curl > 0 || s.y < -1
    s.ball = reduced ? (s.held ? 1 : 0) : clamp(s.ball + (balled ? 9 : -2.6) * dt, 0, 1)
    let walk = 0
    if (s.ball <= 0 && !reduced) {
      s.pause -= dt
      if (s.pause < -3.2) {
        s.pause = rand(0.8, 2)
        if (Math.random() < 0.4) s.dir *= -1
      }
      if (s.pause < 0) {
        if (s.x < lo + 6) s.dir = 1
        if (s.x > hi - 6) s.dir = -1
        walk = s.dir * size * 0.45
        s.x += walk * dt
        s.step += dt * 11
      }
    }
    if (!balled) {
      s.spin -= Math.round(s.spin / TAU) * TAU
      s.spin *= exp(-9 * dt)
    }
    s.face = reduced ? s.dir : clamp(s.face + sign(s.dir - s.face) * dt * 7, min(s.face, s.dir), max(s.face, s.dir))
    s.quiet = near || balled ? 0 : s.quiet + dt

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    s.leaves.forEach((l, i) => l.on !== l.on && leaf(ctx, l.x, TOP + l.y - 2, l.a, size / 72, leafColors[i % leafColors.length]))
    ctx.fillStyle = `rgba(0,0,0,${0.3 * clamp(1 + s.y / 110, 0, 1)})`
    ell(ctx, s.x, TOP, R * 1.05, 3)

    const b = s.ball * s.ball * (3 - 2 * s.ball)
    const wob = s.shake > 0 ? sin(t * 70) * 3 : 0
    ctx.save()
    ctx.translate(s.x + wob, TOP + s.y)
    if (b < 1) {
      /* legs, face and snout slide out from under the spines */
      ctx.save()
      ctx.scale((abs(s.face) < 0.2 ? 0.2 : s.face) * size, size)
      ctx.fillStyle = mix(faceColor, '#7a4a2a', 30)
      for (let i = 0; i < 4; i++) {
        const a = s.step + (i % 2) * PI + (i > 1 ? 0.5 : 0)
        ell(ctx, -0.22 + i * 0.14 + (walk ? cos(a) * 0.04 : 0), lerp(-0.035 - (walk ? max(0, sin(a)) * 0.05 : 0), -0.2, b), 0.07, 0.045)
      }
      const bob = walk ? sin(s.step) * 0.012 : sin(t * 2) * 0.008
      ctx.translate(lerp(0, -0.24, b), bob)
      ctx.fillStyle = faceColor
      ell(ctx, -0.03, -0.18, 0.37, 0.15)
      ctx.beginPath()
      ctx.moveTo(0.05, -0.05)
      ctx.bezierCurveTo(0.4, -0.02, 0.52, -0.1, 0.62, -0.17)
      ctx.quadraticCurveTo(0.64, -0.23, 0.57, -0.23)
      ctx.bezierCurveTo(0.46, -0.25, 0.44, -0.44, 0.2, -0.46)
      ctx.fill()
      ctx.fillStyle = mix(faceColor, '#b06a4a', 40)
      ell(ctx, 0.24, -0.41, 0.075, 0.09)
      ctx.fillStyle = 'rgba(255,110,90,.35)'
      ell(ctx, 0.36, -0.16, 0.05, 0.035)
      ctx.fillStyle = '#2a1712'
      ell(ctx, 0.6, -0.2, 0.05, 0.042)
      if ((t * 0.23) % 1 > 0.96 || s.shake > 0) ctx.fillRect(0.34, -0.27, 0.08, 0.02)
      else {
        const dy = clamp((py - TOP + size * 0.25) / 300, -1, 1)
        ell(ctx, 0.385, -0.265, 0.042, 0.05)
        ctx.fillStyle = '#fff'
        ell(ctx, 0.4, -0.285 + dy * 0.012, 0.016, 0.016)
      }
      ctx.strokeStyle = '#2a1712'
      ctx.lineWidth = 0.02
      ctx.beginPath()
      ctx.arc(0.47, -0.15, 0.06, 0.4, 1.9)
      ctx.stroke()
      ctx.restore()
    }
    /* spines: a dome that closes up into a ball */
    ctx.save()
    ctx.translate(0, -R * lerp(0.86, 1, b))
    const squash = s.y < 0 || s.held ? 1 : 1 - min(0.12, abs(s.vy) * 0.0004)
    ctx.scale(1, squash)
    // walking, the coat tips back off its forehead
    if (b < 1) ctx.scale(lerp(s.face, 1, b), 1)
    ctx.rotate(s.spin - 0.3 * (1 - b))
    const span = lerp(PI * 1.1, TAU, b)
    const from = lerp(PI * 0.94, PI / 2, b)
    for (let ring = 0; ring < 4; ring++) {
      const r = R * (1.12 - ring * 0.23) * lerp(1.08, 1, b)
      const k = 24 - ring * 5
      ctx.fillStyle = ring % 2 ? color : mix(color, ring ? '#fff' : '#1a0c08', ring ? 18 : 30)
      ctx.beginPath()
      for (let i = 0; i <= k * 2; i++) {
        const a = from + (i / (k * 2)) * span + ring * 0.05
        const q = i % 2 ? r : r * 0.78
        // when it walks, the spines sweep back
        const lean = (i % 2 ? -0.1 : 0) * (1 - b)
        ctx.lineTo(cos(a + lean) * q * lerp(1.12, 1, b), sin(a + lean) * q)
      }
      ctx.closePath()
      ctx.fill()
    }
    if (b > 0.7) {
      // two feet and a nose tucked in, so you can see it roll
      ctx.globalAlpha = (b - 0.7) / 0.3
      ctx.fillStyle = faceColor
      ell(ctx, R * 0.12, R * 0.12, R * 0.4, R * 0.34)
      ctx.fillStyle = '#2a1712'
      ell(ctx, R * 0.36, R * 0.05, R * 0.1, R * 0.09)
      ctx.strokeStyle = '#2a1712'
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.arc(R * 0.05, R * 0.03, R * 0.1, 0.3, PI - 0.3)
      ctx.stroke()
      ctx.globalAlpha = 1
    }
    s.leaves.forEach((l, i) => {
      if (l.on !== l.on) return
      // as the coat opens, the leaves move with the spines they are on
      const u = (l.on - PI / 2) / TAU
      const a = from + (u - Math.floor(u)) * span
      leaf(ctx, cos(a) * R, sin(a) * R, a + PI / 2 + l.a, size / 72, leafColors[i % leafColors.length])
    })
    ctx.restore()
    ctx.restore()

    const want = s.held ? 'grabbing' : over ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    // left alone for a while it stops for a rest, and so does the drawing
    if (reduced || (s.quiet > 20 && !walk && s.leaves.every((l) => l.on === l.on || !l.y))) return false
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
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, 0, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function ell(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number) {
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, TAU)
  ctx.fill()
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, a: number, k: number, color: string) {
  ctx.save()
  ctx.translate(x, y)
  ctx.rotate(a)
  ctx.scale(k, k)
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.moveTo(-10, 0)
  ctx.quadraticCurveTo(-1, -9, 10, 0)
  ctx.quadraticCurveTo(-1, 8, -10, 0)
  ctx.fill()
  ctx.strokeStyle = 'rgba(60,20,0,.45)'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(-14, 1)
  ctx.lineTo(6, 0)
  ctx.stroke()
  ctx.restore()
}
