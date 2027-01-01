import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { AnticHost, TAU, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface KumquatTreeDecorateProps extends AnticProps {
  /** The card or bar the tree stands on. */
  children?: ReactNode
  /** Fruit colour. Default `"#ff9a1f"`. */
  fruit?: string
  /** Leaf colour. Default `"#2e8b45"`. */
  leaves?: string
  /** Pot colour. Default `"#c8242c"`. */
  pot?: string
  /** Colour of the lucky envelopes. Default `"#e02a30"`. */
  envelope?: string
  /** How many fruit it bears. Default 16. */
  count?: number
  /** How many envelopes lie beside the pot. Default 3. */
  envelopes?: number
  /** Wishes inside the envelopes, used in turn. */
  wishes?: string[]
  /** Seconds a picked fruit takes to grow back. Default 5. */
  regrow?: number
  className?: string
  style?: CSSProperties
}

interface Fruit {
  hx: number; hy: number // where it grows, relative to the crown
  x: number; y: number; vx: number; vy: number
  on: boolean
  g: number // grown, 0 to 1
  wait: number
  spin: number
}
interface Env { x: number; y: number; vx: number; vy: number; at: null | [number, number]; a: number; va: number; open: number }

const TOP = 186
const SIDE = 30
const BELOW = 60
const { sin, cos, abs, min, max, hypot, sign, PI } = Math

/**
 * A lucky kumquat tree stands on your card. Hang the red envelopes on it, pluck a fruit and
 * let it roll away, or grab the tree and shake them all loose. Tap an envelope to open it.
 */
export function KumquatTreeDecorate({
  children,
  fruit = '#ff9a1f',
  leaves = '#2e8b45',
  pot = '#c8242c',
  envelope = '#e02a30',
  count = 16,
  envelopes = 3,
  wishes = ['Good luck', 'Good health', 'Long life'],
  regrow = 5,
  className,
  style,
  ...schedule
}: KumquatTreeDecorateProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    fruit: [] as Fruit[],
    env: [] as Env[],
    leaf: null as null | number[][],
    lean: 0, vl: 0, // sway of the crown in px
    hold: null as null | Fruit | Env | 'tree',
    held: false,
    sx: 0, sy: 0, moved: false,
    w: 0,
    bits: [] as { x: number; y: number; vx: number; vy: number; a: number; r: number; life: number; c: string }[],
  }).current

  const tx = () => max(SIDE + 92, s.w - SIDE - 92)
  const CY = TOP - 112 // middle of the crown
  /** The crown leans as one: more at the top than at the bottom. */
  const lean = (y: number) => s.lean * clamp((TOP - 46 - y) / 100, 0, 1.4)
  const pin = (at: [number, number]) => [tx() + at[0] + lean(CY + at[1]), CY + at[1]]
  const findEnv = (x: number, y: number) => s.env.find((e) => abs(x - e.x) < 15 && y > e.y - 6 && y < e.y + 40)
  const findFruit = (x: number, y: number) => {
    let best: Fruit | undefined
    let d = 17
    for (const f of s.fruit) {
      const q = hypot(x - f.x, y - f.y)
      if (f.g > 0.6 && q < d) [best, d] = [f, q]
    }
    return best
  }
  const onTree = (x: number, y: number) => ((x - tx() - lean(CY)) / 68) ** 2 + ((y - CY) / 58) ** 2 < 1
  const hit = (x: number, y: number) => !!findEnv(x, y) || !!findFruit(x, y) || onTree(x, y)
  const grab = (x: number, y: number) => {
    const it = findEnv(x, y) ?? findFruit(x, y) ?? (onTree(x, y) ? 'tree' : null)
    if (!it) return false
    s.hold = it
    s.held = true
    s.moved = false
    s.sx = x
    s.sy = y
    if (it === 'tree') s.vl += 60
    return true
  }
  const burst = (x: number, y: number, n: number, v: number, c: string[]) => {
    for (let i = 0; i < n && s.bits.length < 90; i++) {
      const a = rand(-PI, 0)
      s.bits.push({ x, y, vx: cos(a) * v * rand(0.2, 1), vy: sin(a) * v * rand(0.4, 1.2), a: rand(0, 6), r: rand(2.5, 5), life: rand(0.7, 1.5), c: c[i % c.length] })
    }
  }
  const pick = (f: Fruit) => {
    f.on = false
    burst(f.x, f.y, 3, 70, [leaves])
  }

  const draw = ({ ctx, canvas, w, h, dt, t, pointer, reduced }: Frame) => {
    if (w < 180) return false // hidden or not laid out: keep everything as it is
    const moveBy = w - s.w
    // a new width: the envelopes keep their distance from the pot
    for (const e of s.env) e.x = max(SIDE + 14, e.x + moveBy)
    s.w = w
    // a fixed bush: the same pseudo-random leaves every time
    s.leaf ??= Array.from({ length: 150 }, (_, i) => {
      const a = i * 2.39996
      const r = Math.sqrt((i + 0.5) / 150)
      return [cos(a) * r * 64, sin(a) * r * 54, a * 1.7 + 0.4, 9 + ((i * 7) % 5)]
    })
    const n = clamp(Math.round(count), 0, 30)
    s.fruit.length = min(s.fruit.length, n)
    while (s.fruit.length < n) {
      const i = s.fruit.length
      const a = i * 2.39996 + 0.7
      const r = Math.sqrt((i + 0.6) / 30) * (n < 20 ? 1.18 : 1)
      const f: Fruit = { hx: cos(a) * r * 56, hy: sin(a) * r * 46 + 6, x: 0, y: 0, vx: 0, vy: 0, on: true, g: 1, wait: 0, spin: 0 }
      s.fruit.push(f)
    }
    const m = clamp(Math.round(envelopes), 0, 5)
    s.env.length = min(s.env.length, m)
    while (s.env.length < m) {
      const i = s.env.length
      // the first one is hung already, to show how
      s.env.push({ x: tx() - 104 - i * min(34, (tx() - SIDE - 118) / m), y: TOP - 38, vx: 0, vy: 0, at: i ? null : [-34, 12], a: 0, va: 0, open: 0 })
    }

    if (s.held && hypot(pointer.x - s.sx, pointer.y - s.sy) > 6) s.moved = true
    if (s.held && !pointer.down) {
      s.held = false
      const it = s.hold
      if (it === 'tree') {
        if (!s.moved) s.vl += 260
        if (reduced) for (const f of s.fruit) f.on = false
      } else if (it && 'open' in it) {
        if (!s.moved) {
          it.open = it.open ? 0 : 0.001
          if (it.open) burst(it.x, it.y, 22, 260, ['#ffd23f', '#fff0a8', envelope])
        } else if (onTree(it.x, it.y + 4)) {
          it.at = [it.x - tx() - lean(it.y), it.y - CY]
          s.vl += 50
        } else {
          it.vx = clamp(pointer.vx * 0.5, -400, 400)
          it.vy = clamp(pointer.vy * 0.5, -400, 400)
        }
      } else if (it) {
        it.vx = clamp(pointer.vx * 0.6, -600, 600)
        it.vy = clamp(pointer.vy * 0.6, -600, 600)
      }
      s.hold = null
    }

    // ---- the crown
    const px = clamp(pointer.x, 10, w - 10)
    const py = clamp(pointer.y, 12, h - 10)
    let busy = s.held || !!s.bits.length
    const was = s.vl
    if (s.held && s.hold === 'tree') {
      const goal = clamp(px - s.sx, -42, 42)
      s.vl = reduced ? 0 : (goal - s.lean) * 26
      s.lean = reduced ? goal : s.lean + s.vl * dt
    } else {
      s.vl += (-s.lean * 210 - s.vl * 5.5) * dt
      s.lean = reduced ? 0 : clamp(s.lean + s.vl * dt, -46, 46)
    }
    const jolt = abs(s.vl - was)
    if (abs(s.lean) > 0.15 || abs(s.vl) > 3) busy = true

    // ---- fruit
    for (const f of s.fruit) {
      const X = tx() + f.hx + lean(CY + f.hy)
      const Y = CY + f.hy
      if (f === s.hold) {
        if (f.on) {
          // the stalk gives a little, the tree leans after it, then it comes off
          const d = hypot(px - X, py - Y)
          const k = min(1, 22 / (d || 1))
          f.x = X + (px - X) * k
          f.y = Y + (py - Y) * k
          s.vl += (px - X) * dt * 26
          if (d > 34) {
            pick(f)
            s.vl -= sign(px - X) * 120
          }
        } else {
          const k = reduced ? 1 : min(1, dt * 32)
          f.x += (px - f.x) * k
          f.y += (min(py, TOP - 8) - f.y) * k
        }
        continue
      }
      if (f.on) {
        f.x = X
        f.y = Y
        if (f.wait > 0) [f.wait, busy] = [reduced ? 0 : f.wait - dt, true]
        else if (f.g < 1) [f.g, busy] = [reduced ? 1 : min(1, f.g + (dt / max(0.5, regrow)) * 1.6), true]
        // a good shake brings them down
        else if (!reduced && jolt > 55 && s.hold === 'tree' && rand() < min(0.4, jolt / 900)) {
          pick(f)
          f.vx = s.vl * 0.35 + rand(-60, 60)
          f.vy = rand(-160, 0)
        }
        continue
      }
      busy = true
      f.vy += 1300 * dt
      f.x = clamp(f.x + f.vx * dt, 10, w - 10)
      f.y += f.vy * dt
      f.spin += (f.vx / 9) * dt
      if (f.y > TOP - 9 && f.y < TOP + 16 && f.x > SIDE - 4 && f.x < w - SIDE + 4) {
        f.y = TOP - 9
        f.vy = f.vy > 80 ? f.vy * -0.45 : 0
        f.vx *= Math.exp(-dt * 0.35)
        // it always finds a way to roll off in the end
        if (abs(f.vx) < 46) f.vx += (f.x > tx() ? 1 : -1) * 40 * dt * (f.vx * (f.x > tx() ? 1 : -1) < 40 ? 3 : 0)
      }
      if (f.y > h + 12 || reduced) {
        f.on = true
        f.g = 0
        f.wait = regrow * rand(0.1, 0.5)
        f.vx = f.vy = 0
      }
    }
    for (let i = 0; i < s.fruit.length; i++) {
      for (let j = 0; j < i; j++) {
        const a = s.fruit[i]
        const b = s.fruit[j]
        if (a.on || b.on) continue
        const d = hypot(b.x - a.x, b.y - a.y) || 1
        if (d > 17) continue
        const ux = (b.x - a.x) / d
        const uy = (b.y - a.y) / d
        const v = (a.vx - b.vx) * ux + (a.vy - b.vy) * uy
        a.x -= (ux * (17 - d)) / 2
        b.x += (ux * (17 - d)) / 2
        if (v > 0) [a.vx, a.vy, b.vx, b.vy] = [a.vx - v * ux * 0.8, a.vy - v * uy * 0.8, b.vx + v * ux * 0.8, b.vy + v * uy * 0.8]
      }
    }

    // ---- envelopes
    for (const e of s.env) {
      const ox = e.x
      if (e === s.hold) {
        if (s.moved) {
          e.at = null
          e.x += (px - e.x) * (reduced ? 1 : min(1, dt * 30))
          e.y += (py - 6 - e.y) * (reduced ? 1 : min(1, dt * 30))
        }
      } else if (e.at) [e.x, e.y] = pin(e.at)
      else if (e.y < TOP - 38 || e.vy < 0) {
        e.vy += 700 * dt
        e.x = clamp(e.x + e.vx * dt, SIDE + 14, w - SIDE - 14)
        e.y = reduced ? TOP - 38 : min(TOP - 38, e.y + e.vy * dt)
        if (e.y === TOP - 38) e.vx = e.vy = 0
        else busy = true
      }
      e.va += (-sin(e.a) * 130 - e.va * 4 - (dt ? clamp((e.x - ox) / dt, -900, 900) * 0.2 : 0)) * dt
      e.a = reduced || (!e.at && e !== s.hold) ? 0 : clamp(e.a + e.va * dt, -1.2, 1.2)
      if (e.at && abs(e.va) + abs(e.a) > 0.02) busy = true
      if (e.open && e.open < 1) [e.open, busy] = [reduced ? 1 : min(1, e.open + dt * 3), true]
    }

    const hot = s.held || (pointer.inside && hit(pointer.x, pointer.y))
    canvas.style.pointerEvents = hot ? 'auto' : 'none'
    canvas.style.cursor = s.held ? 'grabbing' : 'grab'
    // ---- picture
    ctx.clearRect(0, 0, w, h)
    ctx.lineCap = ctx.lineJoin = 'round'
    const X = tx()
    tree(ctx, X)
    for (const f of s.fruit) if (f.on && f !== s.hold) orange(ctx, f)
    for (const e of s.env) red(ctx, e, wishes[s.env.indexOf(e) % max(1, wishes.length)] ?? '', w)
    for (const f of s.fruit) if (!f.on || f === s.hold) orange(ctx, f)
    for (const b of s.bits) {
      b.life -= dt
      b.vy = min(b.vy + 520 * dt, 160)
      b.vx *= 1 - 1.4 * dt
      b.x += b.vx * dt
      b.y += b.vy * dt
      ctx.globalAlpha = clamp(b.life * 2, 0, 1)
      ctx.fillStyle = b.c
      ctx.beginPath()
      ctx.ellipse(b.x, b.y, b.r, b.r * max(0.2, abs(cos(b.a + t * 8))), b.a, 0, TAU)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    s.bits = reduced ? [] : s.bits.filter((b) => b.life > 0)
    return !reduced && busy
  }

  const orange = (ctx: CanvasRenderingContext2D, f: Fruit) => {
    if (f.g < 0.05) return
    const r = 9.5 * f.g
    ctx.save()
    ctx.translate(f.x, f.y)
    ctx.rotate(f.spin)
    ctx.fillStyle = fruit
    ctx.beginPath()
    ctx.ellipse(0, 0, r, r * 1.08, 0, 0, TAU)
    ctx.fill()
    // green until ripe
    if (f.g < 1) {
      ctx.fillStyle = `rgba(90,170,50,${1 - f.g})`
      ctx.fill()
    }
    ctx.rotate(-f.spin)
    const g = ctx.createRadialGradient(-r * 0.35, -r * 0.4, 0, 0, 0, r * 1.15)
    g.addColorStop(0, 'rgba(255,255,230,.9)')
    g.addColorStop(0.35, 'rgba(255,255,220,.1)')
    g.addColorStop(1, 'rgba(150,40,0,.55)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.rotate(f.spin)
    ctx.fillStyle = '#3e6b22'
    ctx.beginPath()
    for (let i = 0; i < 5; i++) ctx.ellipse(cos(i * 1.257) * 1.6, -r + sin(i * 1.257), 1.8, 1, i * 1.257, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  const tree = (ctx: CanvasRenderingContext2D, X: number) => {
    // trunk
    ctx.strokeStyle = '#6d4a2c'
    for (const [dx, lw] of [[-20, 5], [18, 5], [0, 9]] as const) {
      ctx.lineWidth = lw
      ctx.beginPath()
      ctx.moveTo(X, TOP - 40)
      ctx.quadraticCurveTo(X + dx * 0.3, TOP - 70, X + dx + lean(CY + 20), CY + 20)
      ctx.stroke()
    }
    // leaves, back to front
    for (const [lx, ly, a, L] of s.leaf ?? []) {
      const light = clamp(0.5 - (ly + lx * 0.4) / 130, 0, 1)
      ctx.save()
      ctx.translate(X + lx + lean(CY + ly), CY + ly)
      ctx.rotate(a + s.vl * 0.0008)
      ctx.beginPath()
      ctx.moveTo(-L, 0)
      ctx.quadraticCurveTo(0, -L * 0.72, L, 0)
      ctx.quadraticCurveTo(0, L * 0.72, -L, 0)
      ctx.fillStyle = leaves
      ctx.fill()
      ctx.fillStyle = light > 0.5 ? `rgba(230,255,150,${(light - 0.5) * 0.7})` : `rgba(0,25,20,${(0.5 - light) * 1.1})`
      ctx.fill()
      ctx.strokeStyle = 'rgba(225,255,190,.28)'
      ctx.lineWidth = 0.8
      ctx.beginPath()
      ctx.moveTo(-L, 0)
      ctx.lineTo(L, 0)
      ctx.stroke()
      ctx.restore()
    }
    // pot
    ctx.beginPath()
    ctx.moveTo(X - 36, TOP - 40)
    ctx.bezierCurveTo(X - 40, TOP - 14, X - 26, TOP - 6, X - 24, TOP)
    ctx.lineTo(X + 24, TOP)
    ctx.bezierCurveTo(X + 26, TOP - 6, X + 40, TOP - 14, X + 36, TOP - 40)
    ctx.closePath()
    ctx.roundRect(X - 41, TOP - 48, 82, 10, 4)
    ctx.fillStyle = pot
    ctx.fill()
    const g = ctx.createLinearGradient(X - 40, 0, X + 40, 0)
    g.addColorStop(0, 'rgba(40,0,20,.5)')
    g.addColorStop(0.3, 'rgba(255,255,255,.45)')
    g.addColorStop(0.5, 'rgba(255,255,255,0)')
    g.addColorStop(1, 'rgba(40,0,20,.6)')
    ctx.fillStyle = g
    ctx.fill()
    ctx.strokeStyle = '#ffd76a'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(X, TOP - 21, 10, 0, TAU)
    ctx.stroke()
  }

  const red = (ctx: CanvasRenderingContext2D, e: Env, wish: string, w: number) => {
    ctx.save()
    ctx.translate(e.x, e.y)
    ctx.rotate(e.a)
    if (e.at || e === s.hold) {
      ctx.strokeStyle = '#ffd23f'
      ctx.lineWidth = 1.6
      ctx.beginPath()
      ctx.moveTo(0, -5)
      ctx.lineTo(0, 4)
      ctx.stroke()
    }
    if (e.open) {
      // the wish slides out of the top
      ctx.save()
      ctx.rotate(-e.a)
      ctx.font = '700 13px Georgia,serif'
      const wide = max(44, ctx.measureText(wish).width + 18)
      const up = sin((e.open * PI) / 2)
      ctx.translate(clamp(e.x, wide / 2 + 4, w - wide / 2 - 4) - e.x, -20 * up)
      ctx.fillStyle = '#fff6df'
      ctx.shadowColor = 'rgba(0,0,0,.4)'
      ctx.shadowBlur = 5
      ctx.beginPath()
      ctx.roundRect((-wide / 2) * up, -4, wide * up, 23, 4)
      ctx.fill()
      ctx.shadowBlur = 0
      ctx.fillStyle = '#b3161d'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      if (up > 0.7) ctx.fillText(wish, 0, 8.5)
      ctx.restore()
    }
    ctx.beginPath()
    ctx.roundRect(-13, 3, 26, 35, 3)
    ctx.fillStyle = envelope
    ctx.fill()
    ctx.strokeStyle = 'rgba(255,215,110,.9)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(-13, 5)
    ctx.lineTo(0, e.open ? -4 : 15)
    ctx.lineTo(13, 5)
    ctx.stroke()
    ctx.fillStyle = '#ffd23f'
    ctx.beginPath()
    ctx.arc(0, 23, 6, 0, TAU)
    ctx.fill()
    ctx.restore()
  }

  const { ref, wake } = useAnticCanvas(draw, enabled)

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
      {children}
    </AnticHost>
  )
}
