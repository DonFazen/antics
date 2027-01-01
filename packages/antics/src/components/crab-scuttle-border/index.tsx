import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, lerp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface CrabScuttleBorderProps extends AnticProps {
  /** The card or bar whose top edge the crab lives on. */
  children: ReactNode
  /** Width of the crab in px. Default 64. */
  size?: number
  /** Crab colour. Default `"#f0563f"`. */
  color?: string
  /** One shell is laid out per colour, up to 4. */
  shellColors?: string[]
  /** Walking speed, 1 is normal. Default 1. */
  speed?: number
  /** How close the cursor gets, in px, before the claws go up. Default 130. */
  nerve?: number
  /** Called when the crab puts on a shell, with its number. */
  onShell?: (index: number) => void
  className?: string
  style?: CSSProperties
}

interface Shell { x: number; y: number; vy: number; a: number; on: boolean }

const { abs, atan2, cos, exp, hypot, max, min, sign, sin, PI } = Math
const TOP = 170
const SIDE = 46
const mix = (c: string, to: string, pct: number) => `color-mix(in srgb, ${c}, ${to} ${pct}%)`

/**
 * A crab scuttles along the top of a card and puts its claws up at the cursor.
 * Press it and it pinches on: it dangles from the cursor, legs going, until
 * you let go. Drop it on its back and it has to right itself. Give it a shell
 * and it wears it, and ducks inside when you rush at it.
 */
export function CrabScuttleBorder({
  children,
  size = 64,
  color = '#f0563f',
  shellColors = ['#f3c98b', '#8fc7e8'],
  speed = 1,
  nerve = 130,
  onShell,
  className,
  style,
  ...schedule
}: CrabScuttleBorderProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    w: 0,
    x: -1,
    y: 0, // height above the edge, negative is up
    vx: 0,
    vy: 0,
    a: 0, // lean; near PI is on its back
    va: 0,
    to: 0,
    wait: 0,
    step: 0,
    up: 0, // claws raised, 0..1
    duck: 0,
    hide: 0,
    back: 0, // seconds left on its back
    held: false,
    grip: 1, // which claw holds on
    was: false,
    px: 0,
    pvx: 0,
    shells: [] as Shell[],
    drag: null as Shell | null,
    quiet: 0,
    cursor: '',
  }).current
  const S = size
  const hitShell = (x: number, y: number) =>
    s.shells.find((o) => (o.on ? s.back <= 0 && !s.held && hypot(x - s.x, y - (TOP + s.y - S * 1.05)) < S * 0.3 : hypot(x - o.x, y - (TOP + o.y - S * 0.3)) < S * 0.44))
  const hitCrab = (x: number, y: number) => abs(x - s.x) < S * 0.8 && y > TOP + s.y - S * 1.15 && y < TOP + s.y + 3

  const draw = ({ ctx, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 140) return false // no room, or not laid out yet
    if (s.w !== w) {
      // a new width: spread everything out in proportion
      const k = s.w ? (w - SIDE * 2) / (s.w - SIDE * 2) : 1
      for (const o of [s, ...s.shells]) if (o.x >= 0) o.x = SIDE + (o.x - SIDE) * k
      s.w = w
    }
    const lo = SIDE + S * 0.5
    const hi = w - SIDE - S * 0.5
    if (s.x < 0) s.x = s.to = lerp(lo, hi, 0.42)
    const n = min(4, shellColors.length)
    s.shells.length = min(s.shells.length, n)
    while (s.shells.length < n) {
      const i = s.shells.length
      s.shells.push({ x: lerp(lo, hi, [0.86, 0.08, 0.66, 0.24][i]), y: 0, vy: 0, a: [0.05, -0.05, 0.04, -0.04][i], on: false })
    }
    const worn = s.shells.find((o) => o.on)
    const { x: px, y: py } = pointer
    const pressed = pointer.down && !s.was
    s.was = pointer.down
    const shell = hitShell(px, py)
    const crab = hitCrab(px, py)

    if (pressed) {
      if (shell) {
        s.drag = shell
        shell.on = false
      } else if (crab) {
        // it pinches on with the nearer claw
        s.held = true
        s.grip = px < s.x ? -1 : 1
        s.va = 0
        s.back = 0
        s.pvx = 0
        s.px = px
      }
    }
    if (s.drag) {
      const o = s.drag
      o.x = clamp(px, SIDE * 0.5, w - SIDE * 0.5)
      o.y = clamp(py - TOP + S * 0.3, -TOP + S * 0.7, 0)
      o.vy = 0
      if (!pointer.down) {
        s.drag = null
        if (hypot(o.x - s.x, o.y - s.y + S * 0.5) < S * 0.95) {
          for (const q of s.shells) {
            if (q.on) {
              q.on = false
              q.x = clamp(s.x + S, lo, hi)
              q.y = -S * 0.5
            }
          }
          o.on = true
          s.hide = 0.5
          onShell?.(s.shells.indexOf(o))
        }
      }
    }
    for (const o of s.shells) {
      if (o.on || o === s.drag) continue
      o.x = clamp(o.x, lo, hi)
      if (o.y < 0 || o.vy) {
        o.vy += 1600 * dt
        o.y += o.vy * dt
        if (o.y > 0 || reduced) {
          o.y = 0
          o.vy = o.vy > 160 && !reduced ? -o.vy * 0.3 : 0
        }
      }
    }

    const near = pointer.inside ? hypot(px - s.x, (py - TOP + S * 0.5) * 0.8) : 1e4
    const pace = hypot(pointer.vx, pointer.vy)
    s.quiet = near < 260 && pace > 5 ? 0 : s.quiet + dt
    s.hide = max(0, s.hide - dt)
    let going = 0

    if (s.held) {
      /* hanging by one claw: a pendulum under the cursor */
      const vx = clamp((px - s.px) / (dt || 1), -1800, 1800)
      s.px = px
      const pull = vx - s.pvx
      s.pvx = lerp(s.pvx, vx, 0.4)
      const rest = s.grip * -0.87
      if (!reduced) {
        s.va += (-26 * sin(s.a - rest) - clamp(pull, -700, 700) * 0.055) * dt * 3
        s.va *= exp(-2.4 * dt)
        s.a += s.va * dt
      }
      const cx = s.grip * S * 0.8
      const cy = -S * 1.02
      s.x = clamp(px, SIDE, w - SIDE) - (cx * cos(s.a) - cy * sin(s.a))
      s.y = min(clamp(py, 14, h) - TOP - (cx * sin(s.a) + cy * cos(s.a)), 20)
      s.step += dt * 24
      s.quiet = 0
      if (!pointer.down) {
        s.held = false
        s.vx = clamp(pointer.vx * 0.5, -420, 420)
        s.vy = clamp(pointer.vy * 0.5, -420, 300)
        s.y = min(s.y, -1)
      }
    } else if (s.y < 0 || s.vy) {
      /* falling, turning as it goes */
      s.vy += 1500 * dt
      s.y += s.vy * dt
      s.x += s.vx * dt
      if (s.x < lo || s.x > hi) s.x = lerp(s.x, clamp(s.x, lo, hi), min(1, dt * 14))
      s.a += s.va * dt
      s.step += dt * 24
      if (s.y >= 0 || reduced) {
        const over = abs(atan2(sin(s.a), cos(s.a))) > 1.1 && !reduced
        s.y = s.vy = s.va = 0
        s.a = over ? PI : 0
        s.back = over ? 1.7 : 0
        s.vx *= 0.2
        s.to = s.x
        s.wait = 0.4
      }
    } else if (s.back > 0) {
      // on its back, legs in the air, until it flips over
      s.back -= dt
      s.step += dt * 30
      s.a = PI + sin(t * 13) * 0.16
      if (s.back <= 0) {
        s.vy = -330
        s.y = -1
        s.va = 9.2 // about half a turn before it lands
        s.a = PI
      }
    } else if (!reduced) {
      s.a = lerp(s.a, 0, min(1, dt * 14))
      /* claws up, sidle away; a rush sends it running, or into its shell */
      if (near < nerve + 40 && pace > 650) {
        if (worn) s.hide = 1.1
        else s.to = clamp(s.x + (sign(s.x - px) || 1) * S * 3.2, lo, hi)
        s.wait = 1.2
      }
      s.wait -= dt
      if (s.wait <= 0) {
        s.wait = rand(1.2, 3.2)
        s.to = near < nerve ? clamp(s.x + (s.x < px ? -S : S) * 0.8, lo, hi) : rand(lo, hi)
        // a bare crab goes and looks at the nearest shell
        const o = !worn && s.shells.find((q) => q !== s.drag && !q.y)
        if (o && near > nerve && Math.random() < 0.5) s.to = clamp(o.x + (s.x < o.x ? -S : S) * 0.75, lo, hi)
      }
      const gap = s.to - s.x
      if (s.hide <= 0 && abs(gap) > 2) {
        going = clamp(gap * 6, -1, 1) * (pace > 650 && near < nerve * 2.5 ? 330 : 120) * speed
        s.x += clamp(going * dt, -abs(gap), abs(gap))
        s.step += going * dt * (13 / S) * 2
      }
    }
    s.x = clamp(s.x, SIDE - S, w - SIDE + S)
    const angry = s.held || (near < nerve && s.hide <= 0 && s.back <= 0)
    s.up = reduced ? +angry : lerp(s.up, angry || (s.y < 0 && cos(s.a) > 0) ? 1 : 0, min(1, dt * 11))
    s.duck = lerp(s.duck, s.hide > 0 && worn ? 1 : 0, min(1, dt * 18))

    /* ---------------- drawing ---------------- */
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const place = (o: Shell, a: number) => {
      ctx.save()
      ctx.translate(o.x, TOP + o.y - 1)
      ctx.rotate(a)
      ctx.scale(S * 1.3, S * 1.3)
      shellShape(ctx, shellColors[s.shells.indexOf(o)])
      ctx.restore()
    }
    for (const o of s.shells) if (!o.on && o !== s.drag) place(o, o.a)

    ctx.fillStyle = `rgba(0,0,0,${0.28 * clamp(1 + s.y / 70, 0, 1)})`
    ell(ctx, s.x, TOP, S * 0.62, 2.5)
    ctx.save()
    ctx.translate(s.x, TOP + s.y)
    // it turns about its middle, except when it hangs from a claw
    const pivot = s.held ? 0 : S * 0.42
    ctx.translate(0, -pivot)
    ctx.rotate(s.a)
    ctx.translate(0, pivot)
    if (pivot) ctx.translate(0, S * 0.13 * (1 - cos(s.a))) // room for the eyes when it is upside down
    ctx.translate(0, -abs(sin(s.step)) * (going ? S * 0.045 : 0) + s.duck * S * 0.1)
    ctx.scale(S, S)

    const dark = mix(color, '#3a0010', 28)
    const out = 1 - s.duck
    /* legs */
    ctx.strokeStyle = dark
    ctx.lineWidth = 0.075
    const loose = s.held || s.back > 0 || s.y < 0
    for (const k of [-1, 1]) {
      for (let i = 0; i < 3; i++) {
        const swing = sin(s.step + i * 2.1 + (k > 0 ? 1 : 0))
        const lift = loose ? swing * 0.12 : max(0, going ? swing : 0) * 0.1
        const reach = 0.5 + i * 0.14 + (going || loose ? cos(s.step + i * 2.1 + (k > 0 ? 1 : 0)) * 0.07 : 0)
        ctx.beginPath()
        ctx.moveTo(k * 0.28, -0.3)
        ctx.lineTo(k * lerp(0.28, 0.5 + i * 0.09, out), lerp(-0.2, -0.36 + i * 0.05 - lift, out))
        ctx.lineTo(k * lerp(0.28, reach, out), lerp(-0.06, -0.02 - lift, out))
        ctx.stroke()
      }
    }
    /* the shell rides on its back */
    const house = () => {
      if (!worn) return
      ctx.save()
      ctx.translate(0, lerp(-0.52, -0.08, s.duck))
      const k = lerp(1.3, 1.75, s.duck)
      ctx.scale(k, k)
      shellShape(ctx, shellColors[s.shells.indexOf(worn)])
      ctx.restore()
    }
    if (s.duck < 0.5) house()
    /* claws */
    for (const k of [-1, 1]) {
      const up = s.held && k !== s.grip ? 0.4 + sin(t * 11) * 0.3 : s.up
      const x = k * lerp(0.2, lerp(0.76, 0.8, up), out)
      const y = lerp(-0.3, lerp(-0.42, -1, up) + (up > 0.5 && !s.held ? sin(t * 5 + k) * 0.03 : 0), out)
      ctx.strokeStyle = dark
      ctx.lineWidth = 0.1
      ctx.beginPath()
      ctx.moveTo(k * 0.34, -0.42)
      ctx.quadraticCurveTo(k * lerp(0.3, 0.78, out), lerp(-0.3, -0.5, out), x, y + 0.1 * out)
      ctx.stroke()
      const gape = s.held && k === s.grip ? 0.06 : up * (0.32 + sin(t * 9 + k) * 0.24) + 0.1
      ctx.save()
      ctx.translate(x, y)
      ctx.rotate(k * lerp(0.9, 0.05, up))
      ctx.scale(out, out)
      ctx.fillStyle = color
      for (const j of [-1, 1]) {
        ctx.save()
        ctx.rotate(j * gape)
        ctx.beginPath()
        ctx.moveTo(0, 0.14)
        ctx.bezierCurveTo(j * 0.3, 0.1, j * 0.26, -0.22, j * 0.02, -0.3)
        ctx.quadraticCurveTo(j * 0.1, -0.1, 0, 0.14)
        ctx.fill()
        ctx.restore()
      }
      ell(ctx, 0, 0.06, 0.13, 0.11)
      ctx.restore()
    }
    /* eyes on stalks, body, face */
    const lift = lerp(-0.92, -0.2, s.duck)
    ctx.strokeStyle = dark
    ctx.lineWidth = 0.06
    ctx.beginPath()
    for (const k of [-1, 1]) {
      ctx.moveTo(k * 0.14, -0.5)
      ctx.lineTo(k * 0.17, lift)
    }
    ctx.stroke()
    const g = ctx.createLinearGradient(0, -0.72, 0, -0.1)
    g.addColorStop(0, mix(color, '#fff', 28))
    g.addColorStop(0.45, color)
    g.addColorStop(1, dark)
    ctx.fillStyle = g
    if (s.duck < 0.85) {
      ctx.beginPath()
      ctx.moveTo(-0.47, -0.44)
      ctx.bezierCurveTo(-0.42, -0.8, 0.42, -0.8, 0.47, -0.44)
      ctx.bezierCurveTo(0.44, -0.02, -0.44, -0.02, -0.47, -0.44)
      ctx.fill()
      ctx.fillStyle = 'rgba(255,255,255,.3)'
      for (const [x, y, r] of [[-0.24, -0.58, 0.05], [-0.33, -0.48, 0.03], [0.26, -0.57, 0.035]]) ell(ctx, x, y, r, r)
      ctx.strokeStyle = '#4a0f12'
      ctx.lineWidth = 0.035
      ctx.beginPath()
      if (s.held || s.back > 0) ctx.ellipse(0, -0.29, 0.07, 0.06 + abs(sin(t * 12)) * 0.03, 0, 0, TAU)
      else ctx.arc(0, -0.38 + s.up * 0.13, 0.12, s.up > 0.5 ? PI + 0.5 : 0.4, s.up > 0.5 ? TAU - 0.5 : PI - 0.4)
      ctx.stroke()
    }
    if (s.duck >= 0.5) house()
    const dx = px - s.x
    const dy = py - (TOP + s.y - S * 0.9)
    const e = 0.045 / max(40, hypot(dx, dy))
    const turn = s.back > 0 || s.held ? 0 : 1
    const shut = (t * 0.27) % 1 > 0.965
    for (const k of [-1, 1]) {
      const x = k * 0.17
      ctx.fillStyle = shut ? dark : '#fff'
      ell(ctx, x, lift, 0.115, 0.115)
      if (shut) continue
      ctx.fillStyle = '#1c1216'
      ell(ctx, x + dx * e * turn, lift + dy * e * turn, 0.062, 0.062)
      ctx.fillStyle = '#fff'
      ell(ctx, x + dx * e * turn + 0.022, lift + dy * e * turn - 0.025, 0.02, 0.02)
    }
    ctx.restore()
    if (s.drag) place(s.drag, clamp(pointer.vx * 0.0006, -0.5, 0.5))

    const want = s.held || s.drag ? 'grabbing' : shell || crab ? 'grab' : ''
    if (want !== s.cursor) document.documentElement.style.cursor = s.cursor = want
    // left alone it settles down, and nothing is drawn until the cursor is back
    if (reduced || (s.quiet > 20 && !going && !s.y && s.back <= 0 && s.shells.every((o) => !o.y))) return false
  }

  const { ref } = useAnticCanvas(draw, enabled)

  useEffect(() => {
    if (!enabled) return
    const guard = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      const p = 'touches' in e ? e.touches[0] : e
      const r = ref.current!.getBoundingClientRect()
      const x = p.clientX - r.left
      const y = p.clientY - r.top
      if (hitShell(x, y) || hitCrab(x, y)) e.preventDefault()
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

/** A snail shell standing on y = 0, about 0.64 wide. */
function shellShape(ctx: CanvasRenderingContext2D, color: string) {
  const g = ctx.createRadialGradient(-0.1, -0.36, 0.02, 0, -0.24, 0.4)
  g.addColorStop(0, mix(color, '#fff', 55))
  g.addColorStop(0.5, color)
  g.addColorStop(1, mix(color, '#4a2410', 40))
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.moveTo(-0.3, 0)
  ctx.bezierCurveTo(-0.44, -0.36, -0.12, -0.56, 0.06, -0.5)
  ctx.bezierCurveTo(0.34, -0.44, 0.38, -0.14, 0.32, 0)
  ctx.closePath()
  ctx.fill()
  ctx.strokeStyle = mix(color, '#4a2410', 50)
  ctx.lineWidth = 0.03
  ctx.beginPath()
  for (let a = 0; a < 11; a += 0.4) ctx.lineTo(0.02 + cos(a) * a * 0.023, -0.24 + sin(a) * a * 0.021)
  ctx.stroke()
}
