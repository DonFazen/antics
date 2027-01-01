import { useEffect, useRef, type CSSProperties, type ReactNode, type RefObject } from 'react'
import { AnticHost, clamp, rand, useAnticCanvas, useEnabled, type AnticProps, type Frame } from '../../core'
import { isCovered } from '../../core/press'

export interface IceCreamMeltBadgeProps extends AnticProps {
  /** The card the cone stands on. */
  children?: ReactNode
  /** Scoops to begin with. Default 2. */
  scoops?: number
  /** Scoops the cone can carry before one more topples them. Default 5. */
  maxScoops?: number
  /** Change this number to drop another scoop on. */
  add?: number
  /** Scoop radius in px. Default 26. */
  size?: number
  /** How fast it melts, 0 (never) to 3. Default 1. */
  melt?: number
  /** Where the cone stands along the top, 0 (left) to 1 (right). Default 0.85. */
  position?: number
  /** Ice cream colours, served in this order. */
  flavorColors?: string[]
  /** Cone colour. Default `"#dc9a4c"`. */
  cone?: string
  /** Put a cherry on top. Default true. */
  cherry?: boolean
  className?: string
  style?: CSSProperties
}

interface Scoop {
  /** Position; only simulated while it is off the cone. */
  x: number
  y: number
  vx: number
  vy: number
  /** 1 is fresh, melts down to MIN. */
  r: number
  flavor: number
  /** Sideways offset on the stack, and squash spring. */
  off: number
  sq: number
  dsq: number
}
interface Splat {
  x: number
  r: number
  flavor: number
  age: number
  seed: number
}
interface Drip {
  /** Across the cone, -1..1. */
  u: number
  y: number
  flavor: number
}

const { min, max, abs, hypot, sin, cos, sqrt, PI } = Math
const TOP = 300
const SIDE = 50
const BELOW = 50
const MIN = 0.7
const FLAVORS = ['#ff9dbb', '#a5e6c8', '#fff0c4', '#8a563b', '#9db8ff']

/**
 * An ice cream cone standing on your card. Click it to drop on another scoop;
 * the taller the stack, the more it wobbles, and one too many (or a hard swipe)
 * sends it over. Scoops can be picked up, thrown and put back. All the while
 * it melts and drips.
 */
export function IceCreamMeltBadge({
  children,
  scoops = 2,
  maxScoops = 5,
  add,
  size = 26,
  melt = 1,
  position = 0.85,
  flavorColors = FLAVORS,
  cone = '#dc9a4c',
  cherry = true,
  className,
  style,
  ...schedule
}: IceCreamMeltBadgeProps) {
  const enabled = useEnabled(schedule)
  const s = useRef({
    stack: [] as Scoop[],
    air: [] as Scoop[],
    splats: [] as Splat[],
    drips: [] as Drip[],
    held: null as Scoop | null,
    start: -1,
    next: 0,
    lean: 0,
    dlean: 0,
    was: false,
    /** Where the press began, to tell a click from a drag. */
    px: 0,
    py: 0,
    lx: 0,
    pressed: false,
    drip: 0,
    last: add,
    cx: 0,
    mouth: 0,
  }).current

  const make = (): Scoop => ({ x: 0, y: 0, vx: 0, vy: 0, r: 1, flavor: s.next++, off: 0, sq: 0, dsq: 0 })
  const tint = (f: number) => flavorColors[f % flavorColors.length] ?? FLAVORS[0]

  /** Work out where every stacked scoop sits, bottom to top. */
  const settle = () => {
    let x = s.cx
    let y = s.mouth + size * 0.12
    let prev = 0
    s.stack.forEach((c, i) => {
      const r = c.r * size
      const a = s.lean * (0.25 + i * 0.3)
      const d = i ? (prev + r) * 0.66 : r * 0.62
      x += sin(a) * d + c.off
      y -= cos(a) * d
      c.x = x
      c.y = y
      prev = r
    })
  }
  const find = (x: number, y: number) => {
    const reach = (c: Scoop) => hypot(x - c.x, y - c.y) < c.r * size + 5
    return s.air.find(reach) ?? s.stack.filter(reach).pop()
  }
  const onCone = (x: number, y: number) => abs(x - s.cx) < size && y > s.mouth - 8 && y < TOP
  const serve = () => {
    if (s.air.length > 8) return
    const c = make()
    const top = s.stack.at(-1)
    c.x = s.cx + (top ? top.x - s.cx : 0) + rand(-0.22, 0.22) * size
    c.y = max(size, (top?.y ?? s.mouth) - 150)
    c.vy = 120
    s.air.push(c)
  }
  const topple = (dir: number, keep: number) => {
    s.stack.splice(keep).forEach((c, i) => {
      c.vx = dir * (90 + i * 55) + rand(-20, 20)
      c.vy = -90 - i * 25
      c.off = 1 // tumbling: the cone cannot catch it
      s.air.push(c)
    })
    s.dlean = -dir * 2
    s.lean = 0
  }

  const draw = ({ ctx, w, h, dt, pointer: p, reduced }: Frame) => {
    if (w <= SIDE * 2) return false // not laid out yet
    s.cx = SIDE + size * 1.4 + (w - SIDE * 2 - size * 2.8) * position
    s.mouth = TOP - size * 2.15
    if (s.start !== scoops) {
      s.start = scoops
      s.stack = Array.from({ length: scoops }, make)
    }
    if (add !== s.last) {
      s.last = add
      serve()
    }
    settle()

    /* press: a click serves, a drag picks the scoop up */
    if (p.down && !s.was) {
      s.pressed = !!find(p.x, p.y) || onCone(p.x, p.y)
      s.px = p.x
      s.py = p.y
    }
    if (p.down && s.pressed && !s.held && hypot(p.x - s.px, p.y - s.py) > 7) {
      const c = find(s.px, s.py)
      s.pressed = !!c
      if (c) {
        s.stack = s.stack.filter((o) => o !== c)
        s.air = s.air.filter((o) => o !== c)
        for (const o of s.stack) o.dsq -= 2
        s.held = c
        c.off = 0
      }
    }
    if (!p.down && s.was) {
      if (s.held) {
        // set down gently it drops straight, flicked it flies
        const flick = hypot(p.vx, p.vy) > 380
        s.held.vx = flick ? clamp(p.vx, -900, 900) : 0
        s.held.vy = flick ? clamp(p.vy, -900, 700) : 0
        s.air.push(s.held)
      } else if (s.pressed) serve()
      s.held = null
      s.pressed = false
    }
    s.was = p.down

    const n = s.stack.length
    let busy = false
    if (!s.held && !p.down && n && abs(p.vx) > 250 && p.y > s.stack[n - 1].y - size && p.y < s.mouth && (s.lx - s.cx) * (p.x - s.cx) <= 0) {
      s.dlean += clamp(p.vx * 0.006, -11, 11) // a swipe across it
    }
    s.lx = p.x

    if (reduced) {
      for (const c of s.air) {
        if (s.stack.length >= maxScoops) s.stack.length = 0
        else s.stack.push(c)
      }
      s.air = []
      s.lean = 0
      if (s.held) Object.assign(s.held, { x: p.x, y: p.y })
      settle()
    } else {
      /* wobble */
      const over = n > maxScoops
      s.dlean += (s.lean * (over ? 26 : -150 / (n + 0.6)) - s.dlean * (over ? 0 : 3.6)) * dt
      if (over && abs(s.dlean) < 0.6) s.dlean = (s.stack[n - 1].x < s.cx ? -1 : 1) * 1.1
      s.lean += s.dlean * dt
      if (n > 1 && abs(s.lean) > 0.62) topple(Math.sign(s.lean), 1)
      if (abs(s.lean) + abs(s.dlean) > 0.01) busy = true
      for (const c of [...s.stack, ...s.air]) {
        c.dsq += (-c.sq * 420 - c.dsq * 13) * dt
        c.sq += c.dsq * dt
        if (abs(c.sq) + abs(c.dsq) > 0.01) busy = true
      }

      /* melting */
      if (melt > 0 && n) {
        for (const c of s.stack) {
          if (c.r <= MIN) continue
          c.r -= dt * melt * 0.006
          busy = true
        }
        if (s.stack[0].r > MIN && (s.drip -= dt * melt) < 0 && s.drips.length < 10) {
          s.drip = rand(0.7, 1.8)
          s.drips.push({ u: rand(-0.85, 0.85), y: s.mouth, flavor: s.stack[0].flavor })
        }
      }
      s.drips = s.drips.filter((d) => {
        d.y += (14 + ((d.u * 40) & 7) * 2) * dt
        if (d.y < TOP - size * 0.8) return true
        const pool = s.splats.find((o) => abs(o.x - s.cx) < 6 && o.r < size * 0.8)
        if (pool) {
          pool.age = min(pool.age, 0.6)
          pool.r = min(size * 0.75, pool.r + 1)
        } else s.splats.push({ x: s.cx, r: size * 0.5, flavor: d.flavor, age: 0, seed: d.u })
        return false
      })
      if (s.drips.length) busy = true

      if (s.held) {
        s.held.x = clamp(p.x, size, w - size)
        s.held.y = clamp(p.y, size, TOP - size)
        busy = true
      }

      /* scoops in the air */
      s.air = s.air.filter((c) => {
        busy = true
        c.vy += 1500 * dt
        const y0 = c.y
        c.x += c.vx * dt
        c.y += c.vy * dt
        const r = c.r * size
        if (c.x < r || c.x > w - r) {
          c.x = clamp(c.x, r, w - r)
          c.vx *= -0.4
        }
        const top = s.stack.at(-1)
        const sx = top ? top.x : s.cx
        const sy = top ? top.y - (top.r * size + r) * 0.62 : s.mouth - r * 0.5
        const dx = c.x - sx
        if (!c.off && c.vy > 0 && y0 <= sy + 4 && c.y >= sy && abs(dx) < size * 1.6) {
          if (abs(dx) < size * 1.1) {
            // plop
            c.off = clamp(dx, -size * 0.55, size * 0.55) * 0.6
            c.sq = 0
            c.dsq = min(9, c.vy * 0.011)
            if (top) top.dsq += 4
            s.dlean += dx * 0.05 + rand(-0.4, 0.4)
            s.stack.push(c)
            return false
          }
          c.vx = Math.sign(dx) * 130 // clipped the side
          c.vy = -120
        }
        if (c.y > TOP - r * 0.4 && y0 <= TOP && c.x > SIDE && c.x < w - SIDE) {
          s.splats.push({ x: clamp(c.x, SIDE + r * 1.9, w - SIDE - r * 1.9), r: r * 1.25, flavor: c.flavor, age: 0, seed: c.x })
          if (s.splats.length > 12) s.splats.shift()
          return false
        }
        return c.y < h + r
      })
      s.splats = s.splats.filter((o) => (o.age += dt) < 4.5)
      if (s.splats.length) busy = true
      settle()
    }

    /* ---- drawing ---- */
    ctx.clearRect(0, 0, w, h)
    for (const o of s.splats) splat(ctx, o, tint(o.flavor))
    waffle(ctx, s.cx, s.mouth, size, cone)
    for (const d of s.drips) {
      const u = (d.y - s.mouth) / (size * 2.5)
      const x = s.cx + d.u * size * 0.82 * (1 - u)
      ctx.strokeStyle = tint(d.flavor)
      ctx.lineCap = 'round'
      ctx.lineWidth = 5.5
      ctx.beginPath()
      ctx.moveTo(x + d.u * 4, max(s.mouth, d.y - 13))
      ctx.lineTo(x, d.y)
      ctx.stroke()
      ctx.fillStyle = 'rgba(255,255,255,.6)'
      ctx.fillRect(x - 1.5, d.y - 2, 1.6, 2.6)
    }
    s.stack.forEach((c) => scoop(ctx, c, size, tint(c.flavor)))
    const top = s.stack.at(-1)
    if (cherry && top) fruit(ctx, top.x, top.y - top.r * size * (0.92 - top.sq), size * 0.27)
    for (const c of s.air) scoop(ctx, c, size, tint(c.flavor))
    if (s.held) scoop(ctx, s.held, size * 1.04, tint(s.held.flavor))
    return !reduced && busy
  }

  const { ref } = useAnticCanvas(draw, enabled)
  useGrab(ref, enabled, (x, y) => (s.held ? 'grabbing' : (find(x, y) || onCone(x, y)) && 'pointer'))

  return (
    <AnticHost canvasRef={ref} bleed={[TOP, SIDE, BELOW, SIDE]} className={className} style={style}>
      {children}
    </AnticHost>
  )
}

function scoop(ctx: CanvasRenderingContext2D, c: Scoop, size: number, color: string) {
  const r = c.r * size
  const soft = 1 - (c.r - MIN) / (1 - MIN) // how melted it looks
  ctx.save()
  ctx.translate(c.x, c.y)
  ctx.scale(1 + c.sq * 0.7, 1 - c.sq)
  ctx.beginPath()
  ctx.arc(0, 0, r, PI * 0.96, PI * 2.04)
  // the frilly skirt, longer where it has melted
  const n = 6
  for (let i = 0; i < n; i++) {
    const x1 = r * 1.1 * (1 - (2 * (i + 1)) / n)
    const x0 = r * 1.1 * (1 - (2 * i) / n)
    const deep = r * (0.34 + 0.12 * sin(i * 2.3 + c.flavor) + soft * 0.24 * (i % 2)) + r * 0.22 * sqrt(max(0, 1 - ((x0 + x1) / 2 / (r * 1.1)) ** 2))
    ctx.bezierCurveTo(x0, deep * 1.25, x1, deep * 1.25, x1, r * 0.16)
  }
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  const g = ctx.createRadialGradient(-r * 0.4, -r * 0.5, r * 0.1, 0, 0, r * 1.25)
  g.addColorStop(0, 'rgba(255,255,255,.55)')
  g.addColorStop(0.4, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(70,20,50,.36)')
  ctx.fillStyle = g
  ctx.fill()
  // scraped texture and a wet shine
  ctx.strokeStyle = 'rgba(80,30,40,.13)'
  ctx.lineWidth = r * 0.06
  ctx.lineCap = 'round'
  ctx.beginPath()
  for (let i = 0; i < 5; i++) {
    const a = -2.6 + i * 0.5
    const d = r * (0.45 + (i % 3) * 0.17)
    ctx.moveTo(cos(a) * d, sin(a) * d)
    ctx.lineTo(cos(a + 0.28) * d, sin(a + 0.28) * d)
  }
  ctx.stroke()
  ctx.fillStyle = 'rgba(255,255,255,.7)'
  ctx.beginPath()
  ctx.ellipse(-r * 0.42, -r * 0.5, r * 0.2, r * 0.1, -0.7, 0, PI * 2)
  ctx.fill()
  ctx.restore()
}

function waffle(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, color: string) {
  const a = size * 0.92
  const high = size * 2.5
  ctx.save()
  ctx.beginPath()
  ctx.rect(x - size * 2, y - 9, size * 4, TOP - y + 9)
  ctx.clip()
  ctx.beginPath()
  ctx.moveTo(x - a, y)
  ctx.lineTo(x, y + high)
  ctx.lineTo(x + a, y)
  ctx.closePath()
  ctx.fillStyle = color
  ctx.fill()
  ctx.save()
  ctx.clip()
  ctx.lineWidth = 1.6
  for (const [dy, c] of [[0, 'rgba(110,55,10,.55)'], [1.5, 'rgba(255,240,200,.35)']] as const) {
    ctx.strokeStyle = c
    ctx.beginPath()
    for (let i = -6; i < 9; i++) {
      const k = i * size * 0.42
      ctx.moveTo(x - a, y + k + dy)
      ctx.lineTo(x + a, y + k + a + dy)
      ctx.moveTo(x + a, y + k + dy)
      ctx.lineTo(x - a, y + k + a + dy)
    }
    ctx.stroke()
  }
  const g = ctx.createLinearGradient(x - a, 0, x + a, 0)
  g.addColorStop(0, 'rgba(255,240,200,.35)')
  g.addColorStop(0.45, 'rgba(255,255,255,0)')
  g.addColorStop(1, 'rgba(90,40,0,.5)')
  ctx.fillStyle = g
  ctx.fillRect(x - a, y, a * 2, high)
  ctx.restore()
  // rim
  ctx.beginPath()
  ctx.roundRect(x - a - 3, y - 5, a * 2 + 6, 10, 5)
  ctx.fillStyle = color
  ctx.fill()
  ctx.fillStyle = 'rgba(255,240,200,.3)'
  ctx.fill()
  // the paper stand it is planted in
  ctx.beginPath()
  ctx.moveTo(x - size * 0.72, TOP - size * 0.62)
  ctx.lineTo(x + size * 0.72, TOP - size * 0.62)
  ctx.lineTo(x + size * 0.9, TOP)
  ctx.lineTo(x - size * 0.9, TOP)
  ctx.closePath()
  ctx.fillStyle = '#f7f3ea'
  ctx.fill()
  ctx.fillStyle = 'rgba(230,70,100,.85)'
  for (let i = -2; i < 3; i++) ctx.fillRect(x + i * size * 0.32 - size * 0.06, TOP - size * 0.62, size * 0.13, size)
  ctx.restore()
}

function fruit(ctx: CanvasRenderingContext2D, x: number, y: number, r: number) {
  ctx.strokeStyle = '#4f7a35'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(x, y - r)
  ctx.quadraticCurveTo(x + r * 0.4, y - r * 2.6, x + r * 1.7, y - r * 2.8)
  ctx.stroke()
  const g = ctx.createRadialGradient(x - r * 0.4, y - r * 0.4, 0, x, y, r * 1.1)
  g.addColorStop(0, '#ff8d9a')
  g.addColorStop(0.35, '#e21d3d')
  g.addColorStop(1, '#8d0a24')
  ctx.fillStyle = g
  ctx.beginPath()
  ctx.arc(x, y, r, 0, 7)
  ctx.fill()
}

/** A puddle on the ledge with a few runs down over the edge. */
function splat(ctx: CanvasRenderingContext2D, o: Splat, color: string) {
  const u = min(1, o.age * 9)
  const r = o.r * (0.7 + 0.5 * u)
  ctx.globalAlpha = clamp((4.5 - o.age) / 1.2, 0, 1)
  ctx.beginPath()
  ctx.moveTo(o.x - r * 1.25, TOP + 1)
  ctx.bezierCurveTo(o.x - r * 1.2, TOP - r * 0.3, o.x - r * 0.7, TOP - r * 0.7 * (1.6 - u), o.x, TOP - r * 0.5 * (1.6 - u))
  ctx.bezierCurveTo(o.x + r * 0.7, TOP - r * 0.7 * (1.6 - u), o.x + r * 1.2, TOP - r * 0.3, o.x + r * 1.25, TOP + 1)
  const n = 5
  for (let i = 0; i < n; i++) {
    const x0 = o.x + r * 1.25 * (1 - (2 * i) / n)
    const x1 = o.x + r * 1.25 * (1 - (2 * (i + 1)) / n)
    const run = 5 + (i % 2) * min(24, o.age * 13) * (0.6 + 0.4 * sin(o.seed * 9 + i))
    ctx.bezierCurveTo(x0, TOP + run * 1.3, x1, TOP + run * 1.3, x1, TOP + 1)
  }
  ctx.fillStyle = color
  ctx.fill()
  ctx.fillStyle = 'rgba(255,255,255,.45)'
  ctx.beginPath()
  ctx.ellipse(o.x - r * 0.45, TOP - r * 0.28, r * 0.3, r * 0.07, -0.15, 0, 7)
  ctx.fill()
  ctx.globalAlpha = 1
}

/** Cursor and touch manners: a press on the toy must not select text or scroll the page. */
function useGrab(
  ref: RefObject<HTMLCanvasElement | null>,
  on: boolean,
  hit: (x: number, y: number) => string | false | undefined,
) {
  const latest = useRef(hit)
  latest.current = hit
  useEffect(() => {
    if (!on) return
    const root = document.documentElement.style
    let shown = ''
    const at = (p: MouseEvent | Touch) => {
      const r = ref.current!.getBoundingClientRect()
      return latest.current(p.clientX - r.left, p.clientY - r.top) || ''
    }
    const press = (e: MouseEvent | TouchEvent) => {
      if (isCovered(e, ref.current)) return
      if (at('touches' in e ? e.touches[0] : e)) e.preventDefault()
    }
    const move = (e: PointerEvent) => {
      const c = at(e)
      if (c !== shown) root.cursor = shown = c
    }
    addEventListener('mousedown', press)
    addEventListener('touchstart', press, { passive: false })
    addEventListener('pointermove', move)
    return () => {
      removeEventListener('mousedown', press)
      removeEventListener('touchstart', press)
      removeEventListener('pointermove', move)
      if (shown) root.cursor = ''
    }
  }, [on])
}
